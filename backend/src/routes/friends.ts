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

// POST /api/friends/add - Connect with a user by unique name/handle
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

  let targetHandle = parsed.data.username.trim();
  if (targetHandle.startsWith('@')) {
    targetHandle = targetHandle.substring(1).trim();
  }

  try {
    // 1. Find user by unique username or email
    const findResult = await db.execute({
      sql: `SELECT id, name, username, email FROM users
            WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
            LIMIT 1`,
      args: [targetHandle, targetHandle],
    });

    let friendUser: any = findResult.rows[0];

    // Auto-create sample friend if testing with demo handles (@alex or @keval)
    if (!friendUser && (targetHandle.toLowerCase() === 'alex' || targetHandle.toLowerCase() === 'keval' || targetHandle.toLowerCase() === 'sarah')) {
      const demoId = `user_${targetHandle.toLowerCase()}_demo`;
      const demoEmail = `${targetHandle.toLowerCase()}@synvy.local`;
      const demoName = targetHandle.charAt(0).toUpperCase() + targetHandle.slice(1);
      const now = new Date().toISOString();

      try {
        await db.execute({
          sql: `INSERT OR IGNORE INTO users (id, name, username, email, password_hash, timezone, created_at)
                VALUES (?, ?, ?, ?, 'demo-hashed-pw', 'UTC', ?)`,
          args: [demoId, demoName, targetHandle.toLowerCase(), demoEmail, now],
        });
        friendUser = { id: demoId, name: demoName, username: targetHandle.toLowerCase(), email: demoEmail };
      } catch {}
    }

    if (!friendUser) {
      return c.json({
        success: false,
        error: `User "@${targetHandle}" not found. Verify the unique username and try again.`,
      }, 404);
    }

    const friendId = String(friendUser.id);
    const friendUsername = String(friendUser.username || targetHandle);

    if (friendId === userId) {
      return c.json({ success: false, error: 'You cannot add yourself as a friend.' }, 400);
    }

    const now = new Date().toISOString();

    // 2. Insert mutual friendship so both users can assign tasks to each other immediately
    await db.batch([
      {
        sql: `INSERT OR IGNORE INTO friends (id, user_id, friend_id, status, created_at)
              VALUES (?, ?, ?, 'accepted', ?)`,
        args: [randomUUID(), userId, friendId, now],
      },
      {
        sql: `INSERT OR IGNORE INTO friends (id, user_id, friend_id, status, created_at)
              VALUES (?, ?, ?, 'accepted', ?)`,
        args: [randomUUID(), friendId, userId, now],
      },
    ]);

    const friendData = {
      id: friendId,
      name: friendUser.name,
      username: friendUsername,
      email: friendUser.email,
    };

    // Notify real recipient user when someone connects with them
    if (!friendId.endsWith('_demo') && friendId !== 'user_siri_default') {
      const actorLabel = await getActorLabel(userId);
      await notificationService
        .sendNotification(
          friendId,
          {
            title: 'New friend connection',
            body: `${actorLabel} added you as a friend on SYNVY.`,
            url: '/?view=friends',
            tag: `friend-added-${userId}`,
            data: { view: 'friends', friendId: userId },
          },
          { actorId: userId, type: 'friend_added' }
        )
        .catch(() => {});
    }

    return c.json({
      success: true,
      message: `Successfully connected with @${friendUsername}! You can now assign tasks to each other.`,
      data: friendData,
      friend: friendData,
    }, 201);
  } catch (err: any) {
    console.error('Error adding friend:', err);
    return c.json({ success: false, error: 'Failed to connect with friend.' }, 500);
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
      sql: `SELECT id, status FROM friends WHERE user_id = ? AND friend_id = ? LIMIT 1`,
      args: [userId, targetId],
    });
    if (existingRel.rows.length > 0) {
      const st = String((existingRel.rows[0] as any).status || '');
      if (st === 'accepted') {
        return c.json({ success: false, error: `You are already friends with @${target.username || rawTarget}.` }, 409);
      }
      if (st === 'pending') {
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
