require('dotenv').config();

const express = require('express');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');
const { sendNotification } = require('./mailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
// CONFIGURACIÓN BASE
// ==========================================
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ==========================================
// SESIÓN Y AUTENTICACIÓN (DISCORD)
// ==========================================
app.use(session({
    secret: process.env.SESSION_SECRET || 'supersecretkey',
    resave: false,
    saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new DiscordStrategy({
    clientID: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    callbackURL: process.env.CALLBACK_URL || "http://localhost:3000/auth/discord/callback",
    scope: ['identify']
}, (accessToken, refreshToken, profile, cb) => {
    return cb(null, profile);
}));

app.use((req, res, next) => {
    res.locals.user = req.user || null;
    next();
});

// ==========================================
// CREACIÓN DE TABLAS EN LA BASE DE DATOS
// ==========================================
db.exec(`
  CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    creator TEXT,
    image_url TEXT,
    game_link TEXT,
    status TEXT DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// ==========================================
// RUTAS PÚBLICAS
// ==========================================
app.get('/', (req, res) => res.render('index'));
app.get('/contact', (req, res) => res.render('contact'));
app.get('/support', (req, res) => res.render('support'));
app.get('/collaborations', (req, res) => res.render('collaborations'));
app.get('/acquisitions', (req, res) => res.render('acquisitions'));
app.get('/staff', (req, res) => res.render('staff'));
app.get('/games', (req, res) => res.render('games'));

// Rutas Legales
app.get('/terms', (req, res) => res.render('terms'));
app.get('/privacy', (req, res) => res.render('privacy'));
app.get('/cookies', (req, res) => res.render('cookies'));

// ==========================================
// RUTAS DE AUTENTICACIÓN
// ==========================================
app.get('/auth/discord', passport.authenticate('discord'));
app.get('/auth/discord/callback', passport.authenticate('discord', { failureRedirect: '/' }), (req, res) => res.redirect('/'));
app.get('/auth/logout', (req, res) => { req.logout(() => res.redirect('/')); });

// ==========================================
// API DE JUEGOS (Para la web pública)
// ==========================================
app.get('/api/games', (req, res) => {
    try {
        const games = db.prepare("SELECT * FROM games ORDER BY created_at DESC").all().then(r => r.rows);
        res.json(games);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Database error' });
    }
});

// ==========================================
// FORMULARIOS (POST)
// ==========================================
app.post('/api/support', async (req, res) => {
    const { name, email, subject, category, description } = req.body;
    try {
        db.prepare("INSERT INTO support (name, email, subject, category, description) VALUES (?, ?, ?, ?, ?)").run(name, email, subject, category, description);
        await sendNotification('Support Request', { Name: name, Email: email, Subject: subject, Category: category, Description: description });
        res.status(200).json({ success: true, message: 'Support request sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving request.' });
    }
});

app.post('/api/collaboration', async (req, res) => {
    const { name, roblox_user, email, specialty, experience, portfolio, message } = req.body;
    try {
        db.prepare("INSERT INTO collaborations (name, roblox_user, email, specialty, experience, portfolio, message) VALUES (?, ?, ?, ?, ?, ?, ?)").run(name, roblox_user, email, specialty, experience, portfolio, message);
        await sendNotification('Collaboration Request', { Name: name, Roblox: roblox_user, Email: email, Specialty: specialty, Experience: experience, Portfolio: portfolio, Message: message });
        res.status(200).json({ success: true, message: 'Collaboration request sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving request.' });
    }
});

app.post('/api/acquisition', async (req, res) => {
    const { game_name, game_link, roblox_user, description, price, reason, email } = req.body;
    try {
        db.prepare("INSERT INTO acquisitions (game_name, game_link, roblox_user, description, price, reason, email) VALUES (?, ?, ?, ?, ?, ?, ?)").run(game_name, game_link, roblox_user, description, price, reason, email);
        await sendNotification('Game Acquisition Proposal', { Game: game_name, Link: game_link, Roblox: roblox_user, Price: price, Reason: reason, Email: email });
        res.status(200).json({ success: true, message: 'Proposal sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving proposal.' });
    }
});

app.post('/api/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    try {
        db.prepare("INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)").run(name, email, subject, message);
        await sendNotification('Contact Message', { Name: name, Email: email, Subject: subject, Message: message });
        res.status(200).json({ success: true, message: 'Message sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error sending message.' });
    }
});

// ==========================================
// ADMIN: LOGIN Y PROTECCIÓN
// ==========================================
const ADMIN_PASSWORD_HASH = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 10);

app.get('/admin/login', (req, res) => {
    if (req.session.isAdmin) return res.redirect('/admin');
    res.render('admin/login', { error: null });
});

app.post('/admin/login', (req, res) => {
    const { password } = req.body;
    if (bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
        req.session.isAdmin = true;
        res.redirect('/admin');
    } else {
        res.render('admin/login', { error: 'Invalid password' });
    }
});

app.get('/admin/logout', (req, res) => {
    req.session.isAdmin = false;
    res.redirect('/');
});

app.use('/admin', (req, res, next) => {
    if (req.path === '/login' || req.path === '/logout') return next();
    if (req.session.isAdmin) return next();
    res.redirect('/admin/login');
});

// ==========================================
// ADMIN: DASHBOARD Y GESTIÓN DE JUEGOS
// ==========================================
app.get('/admin', (req, res) => {
    const support = db.prepare("SELECT * FROM support ORDER BY created_at DESC").all().then(r => r.rows);
    const collabs = db.prepare("SELECT * FROM collaborations ORDER BY created_at DESC").all().then(r => r.rows);
    const acquisitions = db.prepare("SELECT * FROM acquisitions ORDER BY created_at DESC").all().then(r => r.rows);
    const contacts = db.prepare("SELECT * FROM contacts ORDER BY created_at DESC").all().then(r => r.rows);
    res.render('admin/dashboard', { support, collabs, acquisitions, contacts });
});

app.get('/admin/games', (req, res) => {
    res.render('admin/games');
});

app.get('/admin/api/games', (req, res) => {
    try {
        const games = db.prepare("SELECT * FROM games ORDER BY created_at DESC").all().then(r => r.rows);
        res.json(games);
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/admin/api/games/add', (req, res) => {
    const { title, creator, image_url, game_link, status } = req.body;
    try {
        db.prepare("INSERT INTO games (title, creator, image_url, game_link, status) VALUES (?, ?, ?, ?, ?)").run(title, creator, image_url, game_link, status);
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/admin/api/games/delete/:id', (req, res) => {
    try {
        db.prepare("DELETE FROM games WHERE id = ?").run(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

// ==========================================
// INICIO DEL SERVIDOR
// ==========================================

// ==========================================
// SISTEMA DE STAFF
// ==========================================
app.get('/api/staff', (req, res) => {
    try {
        const staff = db.prepare("SELECT * FROM staff ORDER BY id ASC").all().then(r => r.rows);
        res.json(staff);
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/admin/staff', (req, res) => {
    res.render('admin/staff');
});

app.get('/admin/api/staff', (req, res) => {
    if (!req.session.isAdmin) return res.status(401).json({ error: 'No auth' });
    try {
        const staff = db.prepare("SELECT * FROM staff ORDER BY id ASC").all().then(r => r.rows);
        res.json(staff);
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/admin/api/staff/add', (req, res) => {
    if (!req.session.isAdmin) return res.status(401).json({ error: 'No auth' });
    const { name, username, role, avatar_url } = req.body;
    try {
        db.prepare("INSERT INTO staff (name, username, role, avatar_url) VALUES (?, ?, ?, ?)").run(name, username, role, avatar_url);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/admin/api/staff/delete/:id', (req, res) => {
    if (!req.session.isAdmin) return res.status(401).json({ error: 'No auth' });
    try {
        db.prepare("DELETE FROM staff WHERE id = ?").run(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/admin/api/staff/update-role/:id', (req, res) => {
    if (!req.session.isAdmin) return res.status(401).json({ error: 'No auth' });
    const { role } = req.body;
    try {
        db.prepare("UPDATE staff SET role = ? WHERE id = ?").run(role, req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: 'Database error' });
    }
});


// --- CAPTURADOR DE ERRORES (Para depurar en Render) ---
app.use((err, req, res, next) => {
    console.error("🚨 ERROR REAL:", err.stack);
    res.status(500).send(`
        <div style="background-color: #000; color: #fff; padding: 20px; font-family: monospace;">
            <h1 style="color: #ff0000;">Error en el servidor</h1>
            <p><strong>Mensaje:</strong> ${err.message}</p>
            <pre style="background: #111; padding: 10px; overflow-x: auto;">${err.stack}</pre>
        </div>
    `);
});

app.listen(PORT, () => {
    console.log(`🚀 Supreme Games Web running on http://localhost:${PORT}`);
});




