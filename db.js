const { createClient } = require('@libsql/client');
require('dotenv').config();

const db = createClient({ 
  url: process.env.TURSO_URL, 
  authToken: process.env.TURSO_TOKEN 
});

// Crear tablas si no existen
async function initDB() {
  try {
    await db.batch([
      `CREATE TABLE IF NOT EXISTS support (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, subject TEXT, category TEXT, description TEXT, status TEXT DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`,
      `CREATE TABLE IF NOT EXISTS collaborations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, roblox_user TEXT, email TEXT, specialty TEXT, experience TEXT, portfolio TEXT, message TEXT, status TEXT DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`,
      `CREATE TABLE IF NOT EXISTS acquisitions (id INTEGER PRIMARY KEY AUTOINCREMENT, game_name TEXT, game_link TEXT, roblox_user TEXT, description TEXT, price TEXT, reason TEXT, email TEXT, status TEXT DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`,
      `CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, subject TEXT, message TEXT, status TEXT DEFAULT 'pending', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`,
      `CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, creator TEXT, image_url TEXT, game_link TEXT, status TEXT DEFAULT 'Active', created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`,
      `CREATE TABLE IF NOT EXISTS staff (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, username TEXT, role TEXT, avatar_url TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP);`
    ], "write");
    console.log("✅ Base de datos Turso conectada y tablas creadas.");
  } catch (error) {
    console.error("❌ Error al conectar con Turso:", error);
  }
}
initDB();

module.exports = db;
