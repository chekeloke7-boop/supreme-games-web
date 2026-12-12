require('dotenv').config();

const express = require('express');
const session = require('express-session');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const bcrypt = require('bcryptjs');
const path = require('path');
const axios = require('axios');
const db = require('./db');
const { sendNotification } = require('./mailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuración base
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ==========================================
// SESIÓN Y PASSPORT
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
    callbackURL: process.env.CALLBACK_URL || "http://localhost:3000/auth/callback",
    scope: ['identify', 'guilds']
}, (accessToken, refreshToken, profile, cb) => {
    return cb(null, profile);
}));

// Middleware de usuario global
app.use((req, res, next) => {
    res.locals.user = req.user || null;
    next();
});

// ==========================================
// RUTAS DE LA WEB
// ==========================================
app.get('/', (req, res) => res.render('index'));
app.get('/games', (req, res) => res.render('games'));
app.get('/contact', (req, res) => res.render('contact'));
app.get('/support', (req, res) => res.render('support'));
app.get('/collaborations', (req, res) => res.render('collaborations'));
app.get('/acquisitions', (req, res) => res.render('acquisitions'));
app.get('/staff', (req, res) => res.render('staff'));

// Rutas Legales
app.get('/terms', (req, res) => res.render('terms'));
app.get('/privacy', (req, res) => res.render('privacy'));
app.get('/cookies', (req, res) => res.render('cookies'));

// ==========================================
// RUTAS DE AUTENTICACIÓN (DISCORD)
// ==========================================
app.get('/auth/discord', passport.authenticate('discord'));

// Acepta tanto /auth/discord/callback como /auth/callback
app.get(['/auth/discord/callback', '/auth/callback'], 
    passport.authenticate('discord', { failureRedirect: '/' }), 
    (req, res) => res.redirect('/dashboard') // Redirige al dashboard tras loguearse
);

app.get('/auth/logout', (req, res) => { 
    req.logout(() => res.redirect('/')); 
});

// ==========================================
// RUTAS DEL DASHBOARD
// ==========================================
app.get('/dashboard', (req, res) => {
    if (!req.user) return res.redirect('/auth/discord');
    const adminGuilds = req.user.guilds.filter(g => (g.permissions & 0x8) === 0x8 || (g.permissions & 0x20) === 0x20);
    res.render('dashboard', { user: req.user, guilds: adminGuilds });
});

app.get('/dashboard/stats', async (req, res) => {
    if (!req.user) return res.redirect('/');
    
    const guild = req.user.guilds.find(g => (g.permissions & 0x8) === 0x8);
    if (!guild) return res.redirect('/dashboard');

    let stats = { memberCount: 0, openTickets: 0, autoresponders: 0 };

    try {
        const response = await axios.get(`https://discord.com/api/v10/guilds/${guild.id}?with_counts=true`, {
            headers: {
                Authorization: `Bot ${process.env.DISCORD_TOKEN}`
            }
        });
        
        stats.memberCount = response.data.approximate_member_count || guild.memberCount || 0;
        stats.openTickets = 0; 
        stats.autoresponders = 0;
    } catch (error) {
        console.error("Error al consultar la API de Discord:", error.message);
        stats.memberCount = guild.memberCount || 0; 
    }

    res.render('dashboard-stats', { user: req.user, guild, stats });
});

app.get('/dashboard/settings', (req, res) => {
    if (!req.user) return res.redirect('/');
    const guild = req.user.guilds.find(g => (g.permissions & 0x8) === 0x8);
    if (!guild) return res.redirect('/dashboard');
    res.render('dashboard-settings', { user: req.user, guild, managerRoles: [] });
});

// ==========================================
// RUTAS POST (FORMULARIOS)
// ==========================================
app.post('/api/support', async (req, res) => {
    const { name, email, subject, category, description } = req.body;
    try {
        db.prepare('INSERT INTO support (name, email, subject, category, description) VALUES (?, ?, ?, ?, ?)').run(name, email, subject, category, description);
        if (sendNotification) await sendNotification('Support Request', { Name: name, Email: email, Subject: subject, Category: category, Description: description });
        res.status(200).json({ success: true, message: 'Support request sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving request.' });
    }
});

app.post('/api/collaboration', async (req, res) => {
    const { name, roblox_user, email, specialty, experience, portfolio, message } = req.body;
    try {
        db.prepare('INSERT INTO collaborations (name, roblox_user, email, specialty, experience, portfolio, message) VALUES (?, ?, ?, ?, ?, ?, ?)').run(name, roblox_user, email, specialty, experience, portfolio, message);
        if (sendNotification) await sendNotification('Collaboration Request', { Name: name, Roblox: roblox_user, Email: email, Specialty: specialty, Experience: experience, Portfolio: portfolio, Message: message });
        res.status(200).json({ success: true, message: 'Collaboration request sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving request.' });
    }
});

app.post('/api/acquisition', async (req, res) => {
    const { game_name, game_link, roblox_user, description, price, reason, email } = req.body;
    try {
        db.prepare('INSERT INTO acquisitions (game_name, game_link, roblox_user, description, price, reason, email) VALUES (?, ?, ?, ?, ?, ?, ?)').run(game_name, game_link, roblox_user, description, price, reason, email);
        if (sendNotification) await sendNotification('Game Acquisition Proposal', { Game: game_name, Link: game_link, Roblox: roblox_user, Price: price, Reason: reason, Email: email });
        res.status(200).json({ success: true, message: 'Proposal sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error saving proposal.' });
    }
});

app.post('/api/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;
    try {
        db.prepare('INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)').run(name, email, subject, message);
        if (sendNotification) await sendNotification('Contact Message', { Name: name, Email: email, Subject: subject, Message: message });
        res.status(200).json({ success: true, message: 'Message sent.' });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Error sending message.' });
    }
});

// ==========================================
// AUTENTICACIÓN DE ADMIN
// ==========================================
const ADMIN_PASSWORD_HASH = bcrypt.hashSync("adminpanelsupreme1609", 10);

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

// Middleware para proteger /admin
app.use('/admin', (req, res, next) => {
    if (req.path === '/login' || req.path === '/logout') return next();
    if (req.session.isAdmin) return next();
    res.redirect('/admin/login');
});

app.get('/admin/games', (req, res) => {
    if (!req.session.isAdmin) return res.redirect('/admin/login');
    const games = db.prepare('SELECT * FROM games ORDER BY created_at DESC').all();
    res.render('admin/games', { games });
});

app.get('/admin', (req, res) => {
    const support = db.prepare('SELECT * FROM support ORDER BY created_at DESC').all();
    const collabs = db.prepare('SELECT * FROM collaborations ORDER BY created_at DESC').all();
    const acquisitions = db.prepare('SELECT * FROM acquisitions ORDER BY created_at DESC').all();
    const contacts = db.prepare('SELECT * FROM contacts ORDER BY created_at DESC').all();
    res.render('admin/dashboard', { support, collabs, acquisitions, contacts });
});

// API para obtener juegos
app.get('/api/games', (req, res) => {
    try {
        const games = db.prepare('SELECT * FROM games ORDER BY created_at DESC').all();
        res.json(games);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Database error' });
    }
});


// ==========================================
// LOGIN DE ADMIN (Añadido para Vantor)
// ==========================================
const bcrypt = require('bcryptjs');
// La contraseña se lee de ADMIN_PASSWORD, si no existe usa esta por defecto
const ADMIN_PASSWORD_HASH = bcrypt.hashSync("adminpanelsupreme1609", 10);

app.get('/dashboard/admin/login', (req, res) => {
    if (req.session.isAdmin) return res.redirect('/dashboard/admin');
    res.render('admin/login', { error: null });
});

app.post('/dashboard/admin/login', (req, res) => {
    const { password } = req.body;
    if (bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
        req.session.isAdmin = true;
        res.redirect('/dashboard/admin');
    } else {
        res.render('admin/login', { error: 'Invalid password' });
    }
});

app.get('/dashboard/admin/logout', (req, res) => {
    req.session.isAdmin = false;
    res.redirect('/');
});

// Ruta de admin básica (para que no de error al entrar)
app.get('/dashboard/admin', (req, res) => {
    if (!req.session.isAdmin) return res.redirect('/dashboard/admin/login');
    res.send('Panel de Admin de Vantor (En construcción)');
});

app.listen(PORT, () => {
    console.log(`🚀 Supreme Games Web running on http://localhost:${PORT}`);
});

