const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'analytics.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Lỗi khi kết nối database:', err.message);
  } else {
    console.log('✅ Đã kết nối với SQLite database tại', dbPath);
  }
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    url TEXT NOT NULL,
    domain TEXT,
    title TEXT,
    timestamp TEXT NOT NULL,
    session_id TEXT NOT NULL,
    data TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT UNIQUE NOT NULL,
    url TEXT NOT NULL,
    domain TEXT,
    title TEXT,
    start_time TEXT,
    end_time TEXT,
    total_active_time_ms INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE NOT NULL,
    domain TEXT,
    title TEXT,
    content TEXT,
    summary TEXT,
    category TEXT,
    confidence REAL,
    word_count INTEGER DEFAULT 0
  )`);
});

module.exports = db;
