const db = require('./db');
console.log("✅ Base de datos inicializada correctamente.");
console.log("Tablas disponibles:", db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all());
