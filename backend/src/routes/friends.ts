import { Hono } from 'hono';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db } from '../db/client.js';
import { authMiddleware } from '../middleware/auth.js';
import { notificationService } from '../services/notificationService.js';
import { AppEnv } from '../types/index.js';

async function getActorLabel(userId: string): Promise<string> {
  try {
    const res = await db.execute({
      sql: 'SELECT name, username, email FROM users WHERE id = ? LIMIT 1',
      args: [userId],
    });
    const row = res.rows[0] as any;
    if (!row) return 'Someone';
    if (row.username) return `@${row.username}`;
    if (row.name) return String(row.name);
    if (row.email) return `@${String(row.email).split('@')[0]}`;
  } catch {}
  return 'Someone';
}

const friendsApp = new Hono<AppEnv>();
friendsApp.use('*', authMiddleware);

const addFriendSchema = z.object({
  username: z.string().min(1, 'Username or unique name is required'),
});

// GET /api/friends - List all connected friends
friendsApp.get('/', async (c) => {
  const userId = c.get('userId');

  try {
    const result = await db.execute({
      sql: `SELECT f.id AS friendship_id, f.created_at AS connected_at,
                   u.id AS friend_id, u.name, u.username, u.email
            FROM friends f
            JOIN users u ON f.friend_id = u.id
            WHERE f.user_id = ? AND f.status = 'accepted'
            ORDER BY u.name ASC`,
      args: [userId],
    });

    const friends = result.rows.map((row) => ({
      friendship_id: row.friendship_id,
      id: row.friend_id,
      name: row.name,
      username: row.username || String(row.email).split('@')[0],
      email: row.email,
      connected_at: row.connected_at,
    }));

    return c.json({
      success: true,
      count: friends.length,
      data: friends,
      friends,
    });
  } catch (err: any) {
    console.error('Error fetching friends:', err);
    return c.json({ success: false, error: 'Failed to fetch friends' }, 500);
  }
});

// POST /api/friends/add - Direct friend adding is disabled; always sends a pending request requiring approval
friendsApp.post('/add', async (c) => {
  const userId = c.get('userId');
  let body: any = {};
  try {
    body = await c.req.json();
  } catch {
    try {
      body = await c.req.parseBody();
    } catch {
      body = {};
    }
  }

  const parsed = addFriendSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Please provide a valid unique username' }, 400);
  }

  const targetHandle = parsed.data.username.trim().replace(/^@/, '');

  try {
    const findResult = await db.execute({
      sql: `SELECT id, name, username, email FROM users
            WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
            LIMIT 1`,
      args: [targetHandle, targetHandle],
    });

    if (findResult.rows.length === 0) {
      return c.json({
        success: false,
        error: `User "@${targetHandle}" not found. Verify the unique username and try again.`,
      }, 404);
    }

    const target = findResult.rows[0];
    const targetId = String(target.id);
    const targetUsername = String(target.username || targetHandle);

    if (targetId === userId) {
      return c.json({ success: false, error: 'You cannot send a friend request to yourself.' }, 400);
    }

    const existingRel = await db.execute({
      sql: `SELECT id, user_id, friend_id, status FROM friends
            WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)
            LIMIT 1`,
      args: [userId, targetId, targetId, userId],
    });
    if (existingRel.rows.length > 0) {
      const rel = existingRel.rows[0] as any;
      const st = String(rel.status || '');
      if (st === 'accepted') {
        return c.json({ success: false, error: `You are already friends with @${targetUsername}.` }, 409);
      }
      if (st === 'pending') {
        if (String(rel.user_id) === targetId) {
          return c.json({
            success: false,
            error: `@${targetUsername} already sent you a friend request. Approve it in Requests.`,
          }, 409);
        }
        return c.json({ success: false, error: `Friend request already pending for @${targetUsername}.` }, 409);
      }
    }

    const requestId = randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: `INSERT OR IGNORE INTO friends (id, user_id, friend_id, status, created_at)
            VALUES (?, ?, ?, 'pending', ?)`,
      args: [requestId, userId, targetId, now],
    });

    if (targetId !== 'user_siri_default') {
      const actorLabel = await getActorLabel(userId);
      await notificationService
        .sendNotification(
          targetId,
          {
            title: 'Friend request',
            body: `${actorLabel} sent you a friend request. Open Requests to approve or decline.`,
            url: '/?view=friends&tab=requests',
            tag: `friend-req-${requestId}`,
            data: { view: 'friends', tab: 'requests', requestId },
          },
          { actorId: userId, type: 'friend_request' }
        )
        .catch(() => {});
    }

    return c.json({
      success: true,
      pending: true,
      message: `Friend request sent to @${targetUsername}. They must approve it before you become friends.`,
      data: { request_id: requestId, id: targetId, name: target.name, username: targetUsername, email: target.email, status: 'pending' },
    }, 201);
  } catch (err: any) {
    console.error('Error sending friend request:', err);
    return c.json({ success: false, error: 'Failed to send friend request.' }, 500);
  }
});

// DELETE /api/friends/:friendId - Remove friendship
friendsApp.delete('/:friendId', async (c) => {
  const userId = c.get('userId');
  const friendId = c.req.param('friendId');

  try {
    await db.execute({
      sql: `DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`,
      args: [userId, friendId, friendId, userId],
    });

    return c.json({ success: true, message: 'Friend removed successfully.' });
  } catch (err: any) {
    console.error('Error removing friend:', err);
    return c.json({ success: false, error: 'Failed to remove friend.' }, 500);
  }
});

// GET /api/friends/requests - List pending incoming and sent friend requests
friendsApp.get('/requests', async (c) => {
  const userId = c.get('userId');
  try {
    const [incomingRes, sentRes] = await Promise.all([
      db.execute({
        sql: `SELECT f.id AS request_id, f.created_at, u.id AS user_id, u.name, u.username, u.email
              FROM friends f
              JOIN users u ON f.user_id = u.id
              WHERE f.friend_id = ? AND f.status = 'pending'
              ORDER BY f.created_at DESC`,
        args: [userId],
      }),
      db.execute({
        sql: `SELECT f.id AS request_id, f.created_at, u.id AS user_id, u.name, u.username, u.email
              FROM friends f
              JOIN users u ON f.friend_id = u.id
              WHERE f.user_id = ? AND f.status = 'pending'
              ORDER BY f.created_at DESC`,
        args: [userId],
      }),
    ]);

    const formatRow = (r: any) => ({
      request_id: r.request_id,
      id: r.user_id,
      name: r.name,
      username: r.username || String(r.email).split('@')[0],
      email: r.email,
      created_at: r.created_at,
    });

    return c.json({
      success: true,
      incoming: incomingRes.rows.map(formatRow),
      sent: sentRes.rows.map(formatRow),
    });
  } catch (err: any) {
    console.error('Error fetching friend requests:', err);
    return c.json({ success: false, error: 'Failed to load friend requests' }, 500);
  }
});

// POST /api/friends/requests - Send a pending friend request
friendsApp.post('/requests', async (c) => {
  const userId = c.get('userId');
  const body = await c.req.json().catch(() => ({}));
  const rawTarget = String(body.username || body.email || '').trim().replace(/^@/, '');
  if (!rawTarget) {
    return c.json({ success: false, error: 'Username or email is required' }, 400);
  }

  try {
    const findResult = await db.execute({
      sql: `SELECT id, name, username, email FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1`,
      args: [rawTarget, rawTarget],
    });
    if (findResult.rows.length === 0) {
      return c.json({ success: false, error: `User "@${rawTarget}" not found.` }, 404);
    }
    const target = findResult.rows[0];
    const targetId = String(target.id);
    if (targetId === userId) {
      return c.json({ success: false, error: 'Cannot send a request to yourself.' }, 400);
    }

    const existingRel = await db.execute({
      sql: `SELECT id, user_id, friend_id, status FROM friends
            WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)
            LIMIT 1`,
      args: [userId, targetId, targetId, userId],
    });
    if (existingRel.rows.length > 0) {
      const rel = existingRel.rows[0] as any;
      const st = String(rel.status || '');
      if (st === 'accepted') {
        return c.json({ success: false, error: `You are already friends with @${target.username || rawTarget}.` }, 409);
      }
      if (st === 'pending') {
        if (String(rel.user_id) === targetId) {
          return c.json({
            success: false,
            error: `@${target.username || rawTarget} already sent you a friend request. Approve it in Requests.`,
          }, 409);
        }
        return c.json({ success: false, error: `Friend request already pending for @${target.username || rawTarget}.` }, 409);
      }
    }

    const requestId = randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: `INSERT OR IGNORE INTO friends (id, user_id, friend_id, status, created_at) VALUES (?, ?, ?, 'pending', ?)`,
      args: [requestId, userId, targetId, now],
    });

    if (!targetId.endsWith('_demo') && targetId !== 'user_siri_default') {
      const actorLabel = await getActorLabel(userId);
      await notificationService
        .sendNotification(
          targetId,
          {
            title: 'Friend request',
            body: `${actorLabel} sent you a friend request.`,
            url: '/?view=friends&tab=requests',
            tag: `friend-req-${requestId}`,
            data: { view: 'friends', tab: 'requests', requestId },
          },
          { actorId: userId, type: 'friend_request' }
        )
        .catch(() => {});
    }

    return c.json({
      success: true,
      message: `Friend request sent to @${target.username || rawTarget}`,
      data: { request_id: requestId, id: targetId, name: target.name, username: target.username, email: target.email },
    }, 201);
  } catch (err) {
    return c.json({ success: false, error: 'Failed to send friend request' }, 500);
  }
});

// POST /api/friends/requests/:requestId/accept - Accept incoming request
friendsApp.post('/requests/:requestId/accept', async (c) => {
  const userId = c.get('userId');
  const requestId = c.req.param('requestId');
  try {
    const reqRes = await db.execute({
      sql: `SELECT * FROM friends WHERE id = ? AND friend_id = ? AND status = 'pending' LIMIT 1`,
      args: [requestId, userId],
    });
    if (reqRes.rows.length === 0) {
      return c.json({ success: false, error: 'Request not found' }, 404);
    }
    const fromUserId = String(reqRes.rows[0].user_id);
    const now = new Date().toISOString();
    await db.batch([
      { sql: `UPDATE friends SET status = 'accepted' WHERE id = ?`, args: [requestId] },
      { sql: `INSERT OR REPLACE INTO friends (id, user_id, friend_id, status, created_at) VALUES (?, ?, ?, 'accepted', ?)`, args: [randomUUID(), userId, fromUserId, now] },
    ]);

    if (!fromUserId.endsWith('_demo') && fromUserId !== 'user_siri_default') {
      const actorLabel = await getActorLabel(userId);
      await notificationService
        .sendNotification(
          fromUserId,
          {
            title: 'Friend request accepted',
            body: `${actorLabel} accepted your friend request.`,
            url: '/?view=friends',
            tag: `friend-accept-${userId}`,
            data: { view: 'friends', friendId: userId },
          },
          { actorId: userId, type: 'friend_accepted' }
        )
        .catch(() => {});
    }

    return c.json({ success: true, message: 'Friend request accepted' });
  } catch {
    return c.json({ success: false, error: 'Failed to accept request' }, 500);
  }
});

// POST /api/friends/requests/:requestId/decline - Decline or cancel request
friendsApp.post('/requests/:requestId/decline', async (c) => {
  const userId = c.get('userId');
  const requestId = c.req.param('requestId');
  try {
    await db.execute({
      sql: `DELETE FROM friends WHERE id = ? AND (friend_id = ? OR user_id = ?) AND status = 'pending'`,
      args: [requestId, userId, userId],
    });
    return c.json({ success: true, message: 'Friend request removed' });
  } catch {
    return c.json({ success: false, error: 'Failed to remove request' }, 500);
  }
});

// GET /api/friends/search?q=... - Search registered users by handle, name or email
friendsApp.get('/search', async (c) => {
  const userId = c.get('userId');
  const query = c.req.query('q')?.trim() || '';
  const cleanQuery = query.startsWith('@') ? query.substring(1) : query;

  try {
    let result;
    if (!cleanQuery) {
      result = await db.execute({
        sql: `SELECT id, name, username, email FROM users WHERE id != ? ORDER BY created_at DESC LIMIT 8`,
        args: [userId],
      });
    } else {
      const term = `%${cleanQuery.toLowerCase()}%`;
      result = await db.execute({
        sql: `SELECT id, name, username, email FROM users
              WHERE id != ? AND (LOWER(username) LIKE ? OR LOWER(name) LIKE ? OR LOWER(email) LIKE ?)
              LIMIT 10`,
        args: [userId, term, term, term],
      });
    }

    const users = result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      username: r.username || String(r.email).split('@')[0],
      email: r.email,
    }));

    return c.json({ success: true, users });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to search users.' }, 500);
  }
});

export default friendsApp;
