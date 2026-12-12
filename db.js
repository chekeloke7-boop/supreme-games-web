const Database = require('better-sqlite3');
const path = require('path');

// Ruta del archivo SQLite (en la misma carpeta que server.js)
const dbPath = path.join(__dirname, 'supreme.db');
const db = new Database(dbPath);

// Tablas necesarias (si no existen)
db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    image TEXT,
    link TEXT,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT,
    avatar TEXT,
    roblox TEXT,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS support (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    subject TEXT,
    category TEXT,
    description TEXT,
    created_at INTEGER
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
    created_at INTEGER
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
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    subject TEXT,
    message TEXT,
    created_at INTEGER
  );
`);

module.exports = db;
