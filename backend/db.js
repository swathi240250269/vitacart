const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'vegetable',
    effectiveness INTEGER DEFAULT 85,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const countRow = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (countRow.count === 0) {
  const insert = db.prepare(
    'INSERT INTO items (title, category, effectiveness) VALUES (?, ?, ?)'
  );
  insert.run('Spinach', 'vegetable', 96);
  insert.run('Blueberries', 'fruit', 94);
}

module.exports = db;
