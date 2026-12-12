const Database = require('better-sqlite3');
const path = require('path');

// La base de datos se guardará en la carpeta del proyecto
const db = new Database(path.join(__dirname, 'supreme.db'));

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS support (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    subject TEXT,
    category TEXT,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS collaborations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    roblox_user TEXT,
    email TEXT,
    specialty TEXT,
    experience TEXT,
    portfolio TEXT,
    message TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS acquisitions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_name TEXT,
    game_link TEXT,
    roblox_user TEXT,
    description TEXT,
    price TEXT,
    reason TEXT,
    email TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    subject TEXT,
    message TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log("✅ Base de datos SQLite conectada y tablas creadas.");

module.exports = db;
