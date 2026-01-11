const express = require('express');
const router = express.Router();
const mfaService = require('./mfa.service');

// Middleware to mock authentication check (since we don't have full session mw here yet)
const requireAuth = (req, res, next) => {
    // In real app: if (!req.session.user) return res.status(401)...
    // For this demo, we assume the client sends userId in headers or body for mfa setup context
    // OR we use the mock user 'u_123'
    req.user = { id: 'u_123' };
    next();
};

// 1. Get MFA Status
router.get('/status', requireAuth, async (req, res) => {
    try {
        const status = await mfaService.getStatus(req.user.id);
        res.json(status);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// 2. Initiate Challenge (During Login)
router.post('/challenge', async (req, res) => {
    const { userId, method } = req.body;
    if (!userId || !method) return res.status(400).json({ error: "Missing parameters" });

    try {
        // In login flow, we don't have req.user yet, rely on passed userId from the password-check stage
        const result = await mfaService.generateChallenge(userId, method, req.ip);
        res.json({
            success: true,
            challengeId: result.challengeId,
            method: result.methodType,
            expiresAt: result.expiresAt
        });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
});

// 3. Verify Challenge
router.post('/verify', async (req, res) => {
    const { userId, challengeId, code } = req.body;

    try {
        await mfaService.verifyChallenge(userId, challengeId, code);
        // If successful, we return a session token (mock)
        const token = require('crypto').randomBytes(32).toString('hex');
        res.json({ success: true, token });
    } catch (e) {
        res.status(401).json({ error: e.message });
    }
});

module.exports = router;
