import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { getDb } from './client.js';

const TABLES_IN_DELETE_ORDER = [
  'notes',
  'device_tokens',
  'push_subscriptions',
  'notifications',
  'friends',
  'user_preferences',
  'hydration_logs',
  'reminders',
  'tasks',
  'users',
];

async function clearClientTables(client: any, label: string) {
  await client.execute('PRAGMA foreign_keys = OFF;').catch(() => {});
  const res = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
  );
  const existing = new Set<string>((res.rows || []).map((r: any) => String(r.name)));
  const ordered: string[] = [
    ...TABLES_IN_DELETE_ORDER.filter((t) => existing.has(t)),
    ...[...existing].filter((t) => !TABLES_IN_DELETE_ORDER.includes(t)),
  ];

  for (const table of ordered) {
    await client.execute(`DELETE FROM "${table}"`);
  }
  await client.execute('PRAGMA foreign_keys = ON;').catch(() => {});

  const summary: Record<string, number> = {};
  for (const table of ordered) {
    const countRes = await client.execute(`SELECT COUNT(*) AS cnt FROM "${table}"`);
    summary[table] = Number((countRes.rows[0] as any)?.cnt || 0);
  }
  console.log(`✅ Flushed ${label}:`, JSON.stringify(summary));
}

export async function flushDatabase() {
  // 1. Flush the active configured database (Turso remote or local file:)
  const primaryDb = getDb();
  await clearClientTables(primaryDb, 'primary configured database');

  // 2. Flush any leftover local SQLite dev.db files if present
  const localCandidates = [
    path.resolve(process.cwd(), 'dev.db'),
    path.resolve(process.cwd(), 'backend/dev.db'),
    path.resolve(process.cwd(), '../dev.db'),
  ];
  const seen = new Set<string>();
  for (const dbPath of localCandidates) {
    if (seen.has(dbPath)) continue;
    seen.add(dbPath);
    if (fs.existsSync(dbPath)) {
      const localClient = createClient({ url: `file:${dbPath}` });
      await clearClientTables(localClient, dbPath);
      localClient.close();
    }
  }
}

if (process.argv[1] && (process.argv[1].endsWith('flush.ts') || process.argv[1].endsWith('flush.js'))) {
  flushDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Database flush failed:', err);
      process.exit(1);
    });
}
