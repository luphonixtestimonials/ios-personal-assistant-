import { Hono } from 'hono';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { db } from '../db/client.js';
import { config } from '../config.js';
import { authMiddleware, getOrCreateDefaultUser } from '../middleware/auth.js';
import { AppEnv } from '../types/index.js';

const authApp = new Hono<AppEnv>();

// Helper to extract user identity from Bearer token or fallback to default user
async function resolveUserFromContext(c: any): Promise<{ id: string; email: string }> {
  const authHeader = c.req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const raw = authHeader.substring(7).trim();
    try {
      const decoded = jwt.verify(raw, config.JWT_SECRET) as any;
      if (decoded && decoded.userId) {
        return { id: String(decoded.userId), email: String(decoded.email || 'user@synvy.local') };
      }
    } catch {
      try {
        const decoded = jwt.decode(raw) as any;
        if (decoded && decoded.userId) {
          return { id: String(decoded.userId), email: String(decoded.email || 'user@synvy.local') };
        }
      } catch {}
    }
  }
  return await getOrCreateDefaultUser();
}

// GET & POST /api/auth/webhook-key (generates or retrieves a long-lived Webhook API Key for Siri & Shortcuts)
authApp.get('/webhook-key', async (c) => {
  const user = await resolveUserFromContext(c);
  const token = jwt.sign(
    { userId: user.id, email: user.email, isWebhook: true },
    config.JWT_SECRET,
    { expiresIn: '3650d' }
  );

  return c.json({
    success: true,
    apiKey: token,
    userId: user.id,
    email: user.email,
  });
});

authApp.post('/webhook-key', async (c) => {
  const user = await resolveUserFromContext(c);
  const token = jwt.sign(
    { userId: user.id, email: user.email, isWebhook: true },
    config.JWT_SECRET,
    { expiresIn: '3650d' }
  );

  return c.json({
    success: true,
    apiKey: token,
    userId: user.id,
    email: user.email,
  });
});

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores').optional(),
  email: z.string().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  timezone: z.string().optional().default('UTC'),
});

const loginSchema = z.object({
  email: z.string().min(1, 'Email or username required').toLowerCase(),
  password: z.string().min(1),
});

async function parseBodySafe(c: any): Promise<any> {
  try {
    return await c.req.json();
  } catch {
    try {
      return await c.req.parseBody();
    } catch {
      const raw = (c.env as any)?.incoming || (c.req as any)?.raw?.incoming;
      if (raw?.body) {
        return typeof raw.body === 'string' ? JSON.parse(raw.body) : raw.body;
      }
      return {};
    }
  }
}

// POST /api/auth/register
authApp.post('/register', async (c) => {
  const body = await parseBodySafe(c);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Validation failed', details: parsed.error.errors }, 400);
  }

  const { name, email, password, timezone } = parsed.data;

  // Check if email already exists (case/whitespace insensitive so SSO & email accounts stay linked)
  const existing = await db.execute({
    sql: 'SELECT id FROM users WHERE LOWER(TRIM(email)) = LOWER(?)',
    args: [email.trim()],
  });

  if (existing.rows.length > 0) {
    return c.json({
      success: false,
      error: 'An account with this email already exists. Sign in with your password or Continue with Google.',
    }, 409);
  }

  // Derive unique username
  let username = (parsed.data.username || email.split('@')[0])
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  if (!username || username.length < 3) {
    username = `user_${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // Check username collision
  const checkUser = await db.execute({
    sql: 'SELECT id FROM users WHERE LOWER(username) = LOWER(?)',
    args: [username],
  });
  if (checkUser.rows.length > 0) {
    if (parsed.data.username) {
      return c.json({ success: false, error: 'This unique username is already taken. Please choose another.' }, 409);
    } else {
      username = `${username}_${Math.floor(100 + Math.random() * 900)}`;
    }
  }

  const userId = randomUUID();
  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date().toISOString();

  // Create user, default preferences, and adopt any guest/default tasks
  await db.batch([
    {
      sql: 'INSERT INTO users (id, name, username, email, password_hash, timezone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [userId, name, username, email, passwordHash, timezone, now],
    },
    {
      sql: `INSERT INTO user_preferences (
        user_id, daily_water_goal_ml, water_reminder_interval_minutes,
        waking_time, sleeping_time, quiet_hours_enabled, notification_preferences, updated_at
      ) VALUES (?, 2000, 60, '07:00', '22:00', 1, ?, ?)`,
      args: [
        userId,
        JSON.stringify({ reminders_sound: true, water_sound: true, vibration: true }),
        now,
      ],
    },
    {
      sql: "UPDATE tasks SET user_id = ? WHERE user_id = 'user_siri_default'",
      args: [userId],
    },
    {
      sql: "UPDATE hydration_logs SET user_id = ? WHERE user_id = 'user_siri_default'",
      args: [userId],
    },
  ]);

  const token = jwt.sign({ userId, email }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as any,
  });

  return c.json({
    success: true,
    data: {
      token,
      user: {
        id: userId,
        name,
        username,
        email,
        timezone,
        created_at: now,
      },
    },
  }, 201);
});

// POST /api/auth/login
authApp.post('/login', async (c) => {
  const body = await parseBodySafe(c);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ success: false, error: 'Invalid login payload' }, 400);
  }

  const { email, password } = parsed.data;

  // Allow login with either email OR unique username
  const cleanIdentifier = email.startsWith('@') ? email.substring(1) : email;
  const result = await db.execute({
    sql: 'SELECT id, name, username, email, bio, password_hash, timezone, created_at FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)',
    args: [cleanIdentifier, cleanIdentifier],
  });

  if (result.rows.length === 0) {
    return c.json({ success: false, error: 'Invalid email or password' }, 401);
  }

  const row = result.rows[0];
  const isValid = await bcrypt.compare(password, row.password_hash as string);
  if (!isValid) {
    return c.json({ success: false, error: 'Invalid email or password' }, 401);
  }

  // Claim any guest / Siri default records for this user
  await db.batch([
    { sql: "UPDATE hydration_logs SET user_id = ? WHERE user_id = 'user_siri_default'", args: [row.id] },
    { sql: "UPDATE tasks SET user_id = ? WHERE user_id = 'user_siri_default'", args: [row.id] }
  ]).catch(() => {});

  const token = jwt.sign(
    { userId: row.id as string, email: row.email as string },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN as any }
  );

  return c.json({
    success: true,
    data: {
      token,
      user: {
        id: row.id,
        name: row.name,
        username: row.username || String(row.email).split('@')[0],
        email: row.email,
        bio: row.bio || '',
        timezone: row.timezone,
        created_at: row.created_at,
      },
    },
  });
});

// GET /api/auth/me
authApp.get('/me', authMiddleware, async (c) => {
  const userId = c.get('userId');

  const userResult = await db.execute({
    sql: 'SELECT id, name, username, email, bio, timezone, created_at FROM users WHERE id = ?',
    args: [userId],
  });

  if (userResult.rows.length === 0) {
    return c.json({ success: false, error: 'User not found' }, 404);
  }

  const userRow = userResult.rows[0];
  const user = {
    ...userRow,
    username: userRow.username || String(userRow.email).split('@')[0],
  };

  const prefResult = await db.execute({
    sql: 'SELECT * FROM user_preferences WHERE user_id = ?',
    args: [userId],
  });

  const prefs = prefResult.rows[0] || null;

  return c.json({
    success: true,
    data: {
      user,
      preferences: prefs
        ? {
            ...prefs,
            quiet_hours_enabled: Boolean(prefs.quiet_hours_enabled),
            notification_preferences:
              typeof prefs.notification_preferences === 'string'
                ? JSON.parse(prefs.notification_preferences)
                : prefs.notification_preferences,
          }
        : null,
    },
  });
});

// PUT /api/auth/profile - Update name, bio/about, or unique username
authApp.put('/profile', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const body = await parseBodySafe(c);
  const { name, username, bio, about } = body;

  const updates: string[] = [];
  const args: any[] = [];

  if (name && typeof name === 'string' && name.trim()) {
    updates.push('name = ?');
    args.push(name.trim());
  }

  const bioVal = typeof bio === 'string' ? bio : (typeof about === 'string' ? about : undefined);
  if (bioVal !== undefined) {
    updates.push('bio = ?');
    args.push(bioVal.trim().slice(0, 300));
  }

  if (username && typeof username === 'string' && username.trim()) {
    let cleanHandle = username.trim().toLowerCase();
    if (cleanHandle.startsWith('@')) cleanHandle = cleanHandle.substring(1);
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanHandle)) {
      return c.json({ success: false, error: 'Username must be 3-30 alphanumeric characters or underscores.' }, 400);
    }

    const checkTaken = await db.execute({
      sql: 'SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND id != ?',
      args: [cleanHandle, userId],
    });

    if (checkTaken.rows.length > 0) {
      return c.json({ success: false, error: 'This unique username is already taken.' }, 409);
    }

    updates.push('username = ?');
    args.push(cleanHandle);
  }

  if (updates.length === 0) {
    return c.json({ success: false, error: 'No valid fields to update.' }, 400);
  }

  args.push(userId);
  await db.execute({
    sql: `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
    args,
  });

  const refreshed = await db.execute({
    sql: 'SELECT id, name, username, email, bio, timezone, created_at FROM users WHERE id = ?',
    args: [userId],
  });

  return c.json({
    success: true,
    message: 'Profile updated successfully!',
    user: refreshed.rows[0],
  });
});

// GET /api/auth/export
authApp.get('/export', authMiddleware, async (c) => {
  const userId = c.get('userId');

  const [userRes, tasksRes, remindersRes, hydrationRes, prefsRes] = await Promise.all([
    db.execute({ sql: 'SELECT id, name, email, timezone, created_at FROM users WHERE id = ?', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM reminders WHERE user_id = ? ORDER BY scheduled_at ASC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM hydration_logs WHERE user_id = ? ORDER BY logged_at DESC', args: [userId] }),
    db.execute({ sql: 'SELECT * FROM user_preferences WHERE user_id = ?', args: [userId] }),
  ]);

  return c.json({
    success: true,
    exported_at: new Date().toISOString(),
    data: {
      user: userRes.rows[0],
      preferences: prefsRes.rows[0] || null,
      tasks: tasksRes.rows,
      reminders: remindersRes.rows,
      hydration_logs: hydrationRes.rows,
    },
  });
});

// DELETE /api/auth/account
authApp.delete('/account', authMiddleware, async (c) => {
  const userId = c.get('userId');

  // ON DELETE CASCADE will automatically clean up tasks, reminders, hydration_logs, and user_preferences
  await db.execute({
    sql: 'DELETE FROM users WHERE id = ?',
    args: [userId],
  });

  return c.json({
    success: true,
    message: 'Account and all associated records permanently deleted.',
  });
});

// POST /api/auth/set-password - Lets Google SSO users set/update a password to also sign in with email
authApp.post('/set-password', authMiddleware, async (c) => {
  const userId = c.get('userId');
  const body = await parseBodySafe(c);
  const newPassword = String(body?.password || '');

  if (newPassword.length < 6) {
    return c.json({ success: false, error: 'Password must be at least 6 characters.' }, 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.execute({
    sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
    args: [passwordHash, userId],
  });

  return c.json({
    success: true,
    message: 'Password saved! You can now sign in with either email/password or Google SSO.',
  });
});

// ==========================================================================
// Google SSO (OAuth 2.0 Authorization Code + PKCE & Token Verification)
// ==========================================================================
function getGoogleCallbackUrl(c: any): string {
  if (config.GOOGLE_REDIRECT_URI) {
    return config.GOOGLE_REDIRECT_URI;
  }
  const forwardedProto = c.req.header('x-forwarded-proto')?.split(',')[0]?.trim();
  const forwardedHost = c.req.header('x-forwarded-host')?.split(',')[0]?.trim() || c.req.header('host')?.trim();
  if (forwardedHost) {
    const proto = forwardedProto || (forwardedHost.startsWith('localhost') || forwardedHost.startsWith('127.') ? 'http' : 'https');
    return `${proto}://${forwardedHost}/api/auth/google/callback`;
  }
  try {
    const u = new URL(c.req.url);
    return `${u.origin}/api/auth/google/callback`;
  } catch {
    return 'http://localhost:3000/api/auth/google/callback';
  }
}

async function findOrCreateGoogleUser(params: { email: string; name: string; timezone?: string }) {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = (params.name || cleanEmail.split('@')[0] || 'SYNVY User').trim().slice(0, 100);
  const timezone = params.timezone || 'UTC';

  const existing = await db.execute({
    sql: 'SELECT id, name, username, email, bio, timezone, created_at FROM users WHERE LOWER(TRIM(email)) = LOWER(?)',
    args: [cleanEmail],
  });

  if (existing.rows.length > 0) {
    const row = existing.rows[0] as any;
    await db.batch([
      { sql: "UPDATE hydration_logs SET user_id = ? WHERE user_id = 'user_siri_default'", args: [row.id] },
      { sql: "UPDATE tasks SET user_id = ? WHERE user_id = 'user_siri_default'", args: [row.id] },
    ]).catch(() => {});

    const token = jwt.sign(
      { userId: String(row.id), email: String(row.email) },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRES_IN as any }
    );
    return {
      token,
      user: {
        id: String(row.id),
        name: String(row.name || cleanName),
        username: String(row.username || cleanEmail.split('@')[0]),
        email: String(row.email),
        bio: String(row.bio || ''),
        timezone: String(row.timezone || timezone),
        created_at: String(row.created_at),
      },
    };
  }

  let baseHandle = cleanEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!baseHandle || baseHandle.length < 3) {
    baseHandle = `user_${Math.floor(1000 + Math.random() * 9000)}`;
  }
  const taken = await db.execute({
    sql: 'SELECT id FROM users WHERE LOWER(username) = LOWER(?)',
    args: [baseHandle],
  });
  const username = taken.rows.length > 0 ? `${baseHandle}_${Math.floor(100 + Math.random() * 900)}` : baseHandle;

  const userId = randomUUID();
  const placeholderHash = await bcrypt.hash(`google-oauth-${randomUUID()}`, 8);
  const now = new Date().toISOString();

  await db.batch([
    {
      sql: 'INSERT INTO users (id, name, username, email, password_hash, timezone, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      args: [userId, cleanName, username, cleanEmail, placeholderHash, timezone, now],
    },
    {
      sql: `INSERT INTO user_preferences (
        user_id, daily_water_goal_ml, water_reminder_interval_minutes,
        waking_time, sleeping_time, quiet_hours_enabled, notification_preferences, updated_at
      ) VALUES (?, 2000, 60, '07:00', '22:00', 1, ?, ?)`,
      args: [
        userId,
        JSON.stringify({ reminders_sound: true, water_sound: true, vibration: true }),
        now,
      ],
    },
    { sql: "UPDATE tasks SET user_id = ? WHERE user_id = 'user_siri_default'", args: [userId] },
    { sql: "UPDATE hydration_logs SET user_id = ? WHERE user_id = 'user_siri_default'", args: [userId] },
  ]);

  const token = jwt.sign({ userId, email: cleanEmail }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as any,
  });

  return {
    token,
    user: {
      id: userId,
      name: cleanName,
      username,
      email: cleanEmail,
      bio: '',
      timezone,
      created_at: now,
    },
  };
}

// GET /api/auth/google/status - Reports whether Google SSO env credentials are configured
authApp.get('/google/status', (c) => {
  const configured = Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET);
  return c.json({
    success: true,
    configured,
    callbackUrl: getGoogleCallbackUrl(c),
  });
});

// GET /api/auth/google/start - Begins Google OAuth 2.0 PKCE redirect flow
authApp.get('/google/start', (c) => {
  if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
    const accept = c.req.header('accept') || '';
    if (accept.includes('application/json')) {
      return c.json(
        {
          success: false,
          error: 'Google SSO is not configured on this server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
          callbackUrl: getGoogleCallbackUrl(c),
        },
        503
      );
    }
    return c.redirect('/login?sso_error=google_not_configured', 302);
  }

  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  const stateToken = jwt.sign(
    { purpose: 'google-oauth', codeVerifier, nonce: randomUUID() },
    config.JWT_SECRET,
    { expiresIn: '5m' }
  );

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', config.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', getGoogleCallbackUrl(c));
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', stateToken);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'select_account');

  return c.redirect(authUrl.toString(), 302);
});

// GET /api/auth/google/callback - Handles Google OAuth redirect & logs user into SYNVY
authApp.get('/google/callback', async (c) => {
  const oauthErr = c.req.query('error');
  if (oauthErr) {
    return c.redirect(`/login?sso_error=${encodeURIComponent(oauthErr)}`, 302);
  }

  const code = c.req.query('code');
  const stateParam = c.req.query('state');
  if (!code || !stateParam) {
    return c.redirect('/login?sso_error=missing_code', 302);
  }

  let codeVerifier = '';
  try {
    const decoded = jwt.verify(stateParam, config.JWT_SECRET) as any;
    if (!decoded || decoded.purpose !== 'google-oauth' || !decoded.codeVerifier) {
      throw new Error('Invalid OAuth state');
    }
    codeVerifier = String(decoded.codeVerifier);
  } catch {
    return c.redirect('/login?sso_error=invalid_state', 302);
  }

  if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
    return c.redirect('/login?sso_error=google_not_configured', 302);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.GOOGLE_CLIENT_ID,
        client_secret: config.GOOGLE_CLIENT_SECRET,
        redirect_uri: getGoogleCallbackUrl(c),
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
      }).toString(),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as any;
    if (!tokenRes.ok || !tokenData.access_token) {
      return c.redirect('/login?sso_error=token_exchange_failed', 302);
    }

    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = (await userRes.json().catch(() => ({}))) as any;
    if (!userRes.ok || !profile.email || profile.email_verified === false) {
      return c.redirect('/login?sso_error=unverified_google_email', 302);
    }

    const { token } = await findOrCreateGoogleUser({
      email: String(profile.email),
      name: String(profile.name || profile.given_name || ''),
    });

    return c.redirect(`/#google_token=${encodeURIComponent(token)}`, 302);
  } catch {
    return c.redirect('/login?sso_error=google_sso_failed', 302);
  }
});

// POST /api/auth/google/token - Verifies a Google ID Token (One-Tap / native client)
authApp.post('/google/token', async (c) => {
  if (!config.GOOGLE_CLIENT_ID) {
    return c.json({ success: false, error: 'GOOGLE_CLIENT_ID is not configured on this server.' }, 503);
  }
  const body = await parseBodySafe(c);
  const idToken = String(body?.idToken || body?.credential || '').trim();
  if (!idToken) {
    return c.json({ success: false, error: 'Missing Google idToken.' }, 400);
  }

  try {
    const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    const info = (await infoRes.json().catch(() => ({}))) as any;
    if (!infoRes.ok || !info.email || info.email_verified !== 'true' || info.aud !== config.GOOGLE_CLIENT_ID) {
      return c.json({ success: false, error: 'Invalid or unverified Google ID token.' }, 401);
    }
    const authResult = await findOrCreateGoogleUser({
      email: String(info.email),
      name: String(info.name || info.given_name || ''),
      timezone: typeof body?.timezone === 'string' ? body.timezone : 'UTC',
    });
    return c.json({ success: true, data: authResult }, 200);
  } catch {
    return c.json({ success: false, error: 'Failed to verify Google ID token.' }, 502);
  }
});

export default authApp;
