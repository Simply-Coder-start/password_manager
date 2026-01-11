const fs = require('fs');
const path = require('path');

// Persistence Layer
const DATA_DIR = path.join(__dirname, '../data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
const DB_FILE = path.join(DATA_DIR, 'db.json');

const loadDB = () => {
    try {
        if (fs.existsSync(DB_FILE)) {
            return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        }
    } catch (e) {
        console.error("Failed to load DB", e);
    }
    return { users: [], vault: [] }; // Default schema
};

const saveDB = (data) => {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("Failed to save DB", e);
    }
};

// Global Memory Store (synced on start)
global.MOCK_DB = loadDB();

// Sync Helper
global.syncDB = () => {
    saveDB(global.MOCK_DB);
};

const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '../config.env') }); // Load custom env

const vaultRoutes = require('./vault.routes');
const generatorRoutes = require('./generator_routes');
const authRoutes = require('./auth.routes');
const mfaRoutes = require('./mfa.routes');
const extensionRoutes = require('./extension.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: '*', // Allow all for dev/file protocol
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../'))); // Serve frontend from root

// Security Headers (Helmet-like)
app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: https://fonts.googleapis.com https://fonts.gstatic.com https://placehold.co");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
});

// API Routes
app.use('/api/v1/vault', vaultRoutes);
app.use('/api/v1/generator', generatorRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/mfa', mfaRoutes);
app.use('/api/v1/extension', extensionRoutes);

// Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

// ADMIN DEBUG: Database Dump (For Demo "Hacker View")
app.get('/admin/db-dump', (req, res) => {
    // Return the raw vault data for visualization
    res.json(global.MOCK_DB);
});

// Login routes - serve the new login folder structure
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../login/index.html'));
});

app.get('/login/', (req, res) => {
    res.sendFile(path.join(__dirname, '../login/index.html'));
});

// Fallback to Index
app.get('*', (req, res) => {
    // If request accepts html
    if (req.accepts('html')) {
        res.sendFile(path.join(__dirname, '../index.html'));
    } else {
        res.status(404).json({ error: 'Not Found' });
    }
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`
    🚀 OneVault Secure Server is running!
    -------------------------------------
    📂 Serving Frontend: http://localhost:${PORT}
    🔌 API Endpoint:     http://localhost:${PORT}/api/v1
    
    Press Ctrl+C to stop.
    `);
});
