require('dotenv').config();
const { createClient } = require('@libsql/client');
const Database = require('better-sqlite3');
const path = require('path');

let db;

// Si hay variables de Turso, usamos Turso. Si no, usamos SQLite local.
if (process.env.TURSO_URL && process.env.TURSO_TOKEN) {
    const client = createClient({
        url: process.env.TURSO_URL,
        authToken: process.env.TURSO_TOKEN
    });
    
    // Creamos una capa de compatibilidad para que el código que usa db.execute siga funcionando
    db = {
        execute: async (query) => {
            if (typeof query === 'string') return await client.execute(query);
            return await client.execute(query);
        },
        prepare: (sql) => ({
            run: async (...args) => await client.execute({ sql, args }),
            get: async (...args) => (await client.execute({ sql, args })).rows[0],
            all: async (...args) => (await client.execute({ sql, args })).rows
        })
    };
    console.log("✅ Conectado a Turso (Nube)");
} else {
    const dbPath = path.join(__dirname, 'supreme.db');
    const sqlite = new Database(dbPath);
    
    // Creamos la capa de compatibilidad para better-sqlite3
    db = {
        execute: async (query) => {
            if (typeof query === 'string') return sqlite.prepare(query).all();
            return sqlite.prepare(query.sql).run(...(query.args || []));
        },
        prepare: (sql) => sqlite.prepare(sql),
        _sqlite: sqlite // Para acceso directo si se necesita
    };
    console.log("✅ Conectado a SQLite local");
    
    // Crear tablas si no existen (solo para SQLite local)
    sqlite.exec(`
        CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, image TEXT, link TEXT, created_at INTEGER);
        CREATE TABLE IF NOT EXISTS staff (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, role TEXT, avatar TEXT, roblox TEXT, created_at INTEGER);
        CREATE TABLE IF NOT EXISTS support (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, subject TEXT, category TEXT, description TEXT, created_at INTEGER);
        CREATE TABLE IF NOT EXISTS collaborations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, roblox_user TEXT, email TEXT, specialty TEXT, experience TEXT, portfolio TEXT, message TEXT, created_at INTEGER);
        CREATE TABLE IF NOT EXISTS acquisitions (id INTEGER PRIMARY KEY AUTOINCREMENT, game_name TEXT, game_link TEXT, roblox_user TEXT, description TEXT, price TEXT, reason TEXT, email TEXT, created_at INTEGER);
        CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, subject TEXT, message TEXT, created_at INTEGER);
    `);
}

module.exports = db;
