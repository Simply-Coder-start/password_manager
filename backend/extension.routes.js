const express = require('express');
const router = express.Router();
const crypto = require('crypto');

// Mock Database for demo purposes (In production, use real DB)
// Re-using the USERS array from auth.routes if accessible, or mocking locally
const EXTENSION_SESSIONS = new Map(); // token -> { userId, encryptionKey (wrapped) }

// Middleware to verify extension token
const verifyExtensionToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    if (!EXTENSION_SESSIONS.has(token)) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.extensionSession = EXTENSION_SESSIONS.get(token);
    next();
};

/**
 * POST /api/v1/extension/handshake
 * Exchanges a valid web session cookie/token for a long-lived Extension API Token.
 * Body: { webSessionToken: string }
 */
router.post('/handshake', (req, res) => {
    const { webSessionToken } = req.body;

    // Validate webSessionToken (Mock validation)
    // In real app: verify JWT, check DB
    if (!webSessionToken || webSessionToken.length < 10) {
        return res.status(401).json({ error: 'Invalid web session' });
    }

    // Generate Extension Token
    const extensionToken = crypto.randomBytes(32).toString('hex');

    // Store session (Mocking user ID 1)
    EXTENSION_SESSIONS.set(extensionToken, {
        userId: 'u_123',
        createdAt: Date.now()
    });

    res.json({
        success: true,
        extensionToken,
        userEmail: 'user@example.com'
    });
});

/**
 * GET /api/v1/extension/vault/query
 * Returns encrypted credentials matching the domain.
 * Query: ?domain=example.com
 */
router.get('/vault/query', verifyExtensionToken, (req, res) => {
    const { domain } = req.query;
    if (!domain) return res.status(400).json({ error: 'Domain required' });

    // Mock Vault Data - mimicking encrypted blobs
    // In real app: Query DB for items where domain matches, return encrypted blobs
    const mockVault = [
        {
            id: 'v_1',
            domain: 'google.com',
            username_enc: 'U2FsdGVkX1+...', // Mock encrypted string
            password_enc: 'U2FsdGVkX1+...',
            iv: '...',
            auth_tag: '...'
        },
        {
            id: 'v_2',
            domain: 'github.com',
            username_enc: 'U2FsdGVkX1+...',
            password_enc: 'U2FsdGVkX1+...',
            iv: '...',
            auth_tag: '...'
        }
    ];

    const matches = mockVault.filter(item => domain.includes(item.domain) || item.domain.includes(domain));

    res.json({ success: true, items: matches });
});

/**
 * POST /api/v1/extension/vault/item
 * Saves a new item from the extension.
 */
router.post('/vault/item', verifyExtensionToken, (req, res) => {
    const { domain, encrypted_username, encrypted_password, iv, auth_tag } = req.body;

    if (!domain || !encrypted_password) {
        return res.status(400).json({ error: 'Invalid payload' });
    }

    // Mock Save
    console.log(`[Extension] Saved item for ${domain}`);

    res.json({ success: true, itemId: `v_${Date.now()}` });
});

/**
 * POST /api/v1/extension/sync
 * Syncs settings.
 */
router.post('/sync', verifyExtensionToken, (req, res) => {
    const { settings } = req.body;
    // Update user settings in DB
    console.log('[Extension] Settings synced', settings);
    res.json({ success: true });
});

module.exports = router;
