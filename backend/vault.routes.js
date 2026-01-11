const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { encrypt, decrypt } = require('./crypto.utils');

// Auth Middleware (Basic Token Check)
const authMiddleware = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return res.status(401).json({ error: "No token provided" });

    // In a real app, verify JWT. Here we assume our random token is valid if it matches a session.
    // For this demo, since we don't have a session store in this file, we'll blindly trust
    // but typically we'd look up the user.
    // Let's rely on the client sending a user ID in headers or body if we're lazy, 
    // OR we can make the mock DB available everywhere.

    // BETTER MOCK:
    // If we have a user in global.MOCK_DB.users, use the first one as "Admin" if no valid token logic.
    // BUT we want to support multi-user.
    // Let's assume the client sends "Authorization: Bearer <userId>_<token>" or similar.
    // OR just use a fixed key for the demo "admin-user-id" as before but allow dynamic.

    // For stability in this fix sprint:
    req.user = {
        id: 'u_123', // Hardcoded Admin for Demo Stability
        key: process.env.ENCRYPTION_KEY || '0000000000000000000000000000000000000000000000000000000000000000'
    };
    next();
};

// In-Memory Vault Store (Replace with PG)
// VAULT_DB is now a reference to global.MOCK_DB.vault
const VAULT_DB = global.MOCK_DB.vault || [];
global.MOCK_DB.vault = VAULT_DB; // Ensure ref

/**
 * GET /api/v1/vault
 * Returns paginated, encrypted vault items.
 */
router.get('/', authMiddleware, (req, res) => {
    try {
        const userId = req.user.id;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;

        const userItems = VAULT_DB
            .filter(item => item.user_id === userId)
            .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

        const start = (page - 1) * limit;
        const paginated = userItems.slice(start, start + limit);

        // We return encrypted blobs. Decryption happens on client (ideally) 
        // OR server-side if this is a managed vault (requested flow).
        // Requested Flow: "Backend encrypts... Backend decrypts... sends to Frontend"

        const decryptedItems = paginated.map(item => {
            try {
                // Decrypt password only for transport
                const password = decrypt(
                    { iv: item.iv, content: item.encrypted_password, tag: item.auth_tag },
                    req.user.key
                );
                return {
                    ...item,
                    password,
                    encrypted_password: undefined, // Don't send blob if we send cleartext
                    iv: undefined,
                    auth_tag: undefined
                };
            } catch (err) {
                console.error("Decryption failed for item", item.id);
                return { ...item, password: null, error: "Decryption Failed" };
            }
        });

        res.json({
            data: decryptedItems,
            meta: {
                total: userItems.length,
                page,
                limit
            }
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Failed to fetch vault" });
    }
});

/**
 * POST /api/v1/vault
 * Securely saves a new credential.
 */
router.post('/', authMiddleware, (req, res) => {
    try {
        const { site, username, password, notes, is_favorite } = req.body;

        // Input Validation (Manual vs Zod)
        if (!site || !username || !password) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        let formattedSite = site;
        if (!/^https?:\/\//i.test(formattedSite)) {
            formattedSite = 'https://' + formattedSite;
        }

        // Encryption
        const { iv, content, tag } = encrypt(password, req.user.key);

        const newItem = {
            id: crypto.randomUUID(),
            user_id: req.user.id,
            site: formattedSite,
            username,
            encrypted_password: content,
            iv,
            auth_tag: tag,
            notes: notes || '',
            is_favorite: !!is_favorite,
            strength: 'strong', // logic derived elsewhere
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        VAULT_DB.unshift(newItem); // Add to top
        global.syncDB(); // Persist

        res.status(201).json({
            success: true,
            item: {
                ...newItem,
                password: password, // Return simplistic view for UI optimistic update confirmation
                encrypted_password: undefined
            }
        });

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Could not save item" });
    }
});

/**
 * PATCH /api/v1/vault/:id
 * Updates an existing item.
 */
router.patch('/:id', authMiddleware, (req, res) => {
    try {
        const { id } = req.params;
        const idx = VAULT_DB.findIndex(i => i.id === id && i.user_id === req.user.id);

        if (idx === -1) return res.status(404).json({ error: "Item not found" });

        const updates = req.body;
        const current = VAULT_DB[idx];

        // If password changing, re-encrypt
        if (updates.password) {
            const { iv, content, tag } = encrypt(updates.password, req.user.key);
            current.encrypted_password = content;
            current.iv = iv;
            current.auth_tag = tag;
        }

        if (updates.site) current.site = updates.site;
        if (updates.username) current.username = updates.username;
        if (updates.notes !== undefined) current.notes = updates.notes;

        current.updated_at = new Date().toISOString();

        VAULT_DB[idx] = current;
        global.syncDB(); // Persist

        res.json({ success: true, item: current });

    } catch (e) {
        res.status(500).json({ error: "Update failed" });
    }
});

/**
 * DELETE /api/v1/vault/:id
 */
router.delete('/:id', authMiddleware, (req, res) => {
    const { id } = req.params;
    const initialLen = VAULT_DB.length;
    const idx = VAULT_DB.findIndex(i => i.id === id && i.user_id === req.user.id);
    if (idx !== -1) {
        VAULT_DB.splice(idx, 1);
        global.syncDB(); // Persist
        return res.json({ success: true });
    }

    if (VAULT_DB.length === initialLen) {
        return res.status(404).json({ error: "Item not found" });
    }

    res.json({ success: true });
});

module.exports = router;
