const { createClient } = require('@libsql/client');

const db = createClient({
  url: process.env.TURSO_URL,
  authToken: process.env.TURSO_TOKEN
});

const initDB = async () => {
  try {
    await db.execute(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'student',
      language TEXT DEFAULT 'en',
      created_at TEXT DEFAULT (datetime('now'))
    )`);

    await db.execute(`CREATE TABLE IF NOT EXISTS progress (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      total_sessions INTEGER DEFAULT 0,
      study_streak INTEGER DEFAULT 0,
      exam_readiness INTEGER DEFAULT 0,
      last_active TEXT DEFAULT (datetime('now'))
    )`);

    await db.execute(`CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      subject TEXT NOT NULL,
      score INTEGER DEFAULT 0,
      attempts INTEGER DEFAULT 0,
      last_studied TEXT DEFAULT (datetime('now')),
      next_review TEXT
    )`);

    console.log('✅ Turso DB connected and tables ready!');
  } catch (err) {
    console.error('❌ Turso DB init failed:', err.message);
    process.exit(1);
  }
};

module.exports = { db, initDB };