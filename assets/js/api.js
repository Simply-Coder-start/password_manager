/**
 * API.js - Client Bridge to OneVault Backend
 * Replaces LocalStorage mock with real HTTP fetch calls.
 */

// Base URL (Relative path for same-origin serving)
const ONEVAULT_API_BASE = '/api/v1';

const OneVaultAPI = {

    async request(endpoint, method = 'GET', body = null, token = null) {
        const headers = {
            'Content-Type': 'application/json'
        };
        if (token) headers['Authorization'] = token;

        const options = {
            method,
            headers,
        };
        if (body) options.body = JSON.stringify(body);

        try {
            const res = await fetch(`${ONEVAULT_API_BASE}${endpoint}`, options);
            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'API Request Failed');
            return data;
        } catch (e) {
            console.error(`API Error [${endpoint}]`, e);
            throw e;
        }
    },

    // --- Authentication ---

    async login(email, password) {
        const res = await this.request('/auth/login', 'POST', { email, password });
        return res; // Returns { success, token, user, OR requires2FA... }
    },

    async register(email, password, firstName, lastName) {
        // Just standard auth register
        return this.request('/auth/register', 'POST', { email, password });
    },

    async verify2FA(userId, code) {
        const res = await this.request('/auth/2fa/verify', 'POST', { userId, code });
        return res; // { success, token }
    },

    logout(token) {
        // Client-side cleanup mainly, server stateless mostly or token invalidation
        // No endpoint needed unless using sessions
    },

    // --- Vault Operations ---

    async getVaultItems(token) {
        const res = await this.request('/vault', 'GET', null, token);
        return res.data; // Array of items
    },

    async saveVaultItem(token, item) {
        if (item.id) {
            // Update
            return this.request(`/vault/${item.id}`, 'PATCH', item, token);
        } else {
            // Create
            return this.request('/vault', 'POST', item, token);
        }
    },

    async deleteVaultItem(token, itemId) {
        return this.request(`/vault/${itemId}`, 'DELETE', null, token);
    },

    // --- User Settings ---

    async getUserSettings(token) {
        // Return default structure if backend doesn't implement settings yet
        // Simulating the structure expected by App.js
        return {
            preferences: { theme: 'light', accent_color: '#5932EA', notifications_enabled: true },
            security: { auto_lock_enabled: false, two_factor_enabled: false },
            clipboard: { enabled: true, duration: 30 }
        };
    }
};

window.OneVaultAPI = OneVaultAPI;
