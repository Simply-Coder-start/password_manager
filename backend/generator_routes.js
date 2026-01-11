const express = require('express');
const router = express.Router();
const crypto = require('crypto');

// Mock Middleware (Replace with actual auth)
const authMiddleware = (req, res, next) => {
    // In real app, req.user is set by JWT
    if (!req.user) req.user = { id: 'admin' };
    next();
};

// Encryption Configuration
// In production, ENCRYPTION_KEY must be 32 bytes and stored in ENV
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY ? Buffer.from(process.env.ENCRYPTION_KEY, 'hex') : crypto.randomBytes(32);
const ALGORITHM = 'aes-256-cbc';

function encrypt(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return { iv: iv.toString('hex'), encryptedData: encrypted.toString('hex') };
}

function decrypt(text, iv) {
    const ivBuffer = Buffer.from(iv, 'hex');
    const encryptedText = Buffer.from(text, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, ivBuffer);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
}

// In-Memory Mock DB for demonstration (Replace with PG Pool)
const MOCK_DB = [];

// POST /api/v1/generator/save
router.post('/save', authMiddleware, (req, res) => {
    try {
        const { value, type, strength } = req.body;
        if (!value || !type) return res.status(400).json({ error: 'Missing fields' });

        const { iv, encryptedData } = encrypt(value);

        const record = {
            id: crypto.randomUUID(),
            user_id: req.user.id,
            item_type: type, // PASSWORD | USERNAME
            encrypted_value: encryptedData,
            encryption_iv: iv,
            strength_label: strength,
            created_at: new Date()
        };

        // DB Insert Simulation
        MOCK_DB.push(record);

        // Limit to last 20 per user
        const userRecords = MOCK_DB.filter(r => r.user_id === req.user.id);
        if (userRecords.length > 20) {
            // Remove oldest
            userRecords.sort((a, b) => a.created_at - b.created_at);
            const toRemove = userRecords[0];
            const idx = MOCK_DB.indexOf(toRemove);
            if (idx > -1) MOCK_DB.splice(idx, 1);
        }

        res.json({ success: true, id: record.id });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Encryption failed' });
    }
});

// GET /api/v1/generator/history
router.get('/history', authMiddleware, (req, res) => {
    const userRecords = MOCK_DB.filter(r => r.user_id === req.user.id)
        .sort((a, b) => b.created_at - a.created_at);

    const decrypted = userRecords.map(r => ({
        id: r.id,
        type: r.item_type,
        value: decrypt(r.encrypted_value, r.encryption_iv),
        strength: r.strength_label,
        timestamp: r.created_at
    }));

    res.json({ history: decrypted });
});

module.exports = router;
