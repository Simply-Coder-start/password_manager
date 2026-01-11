/**
 * App.js - Frontend Application Logic
 * Handles State, Auth Guards, Auto-Lock, Theme, and global UI.
 */

const App = {
    state: {
        user: null,
        token: localStorage.getItem('ov_token'),
        settings: {}
    },

    async init() {
        this.checkAuth();
        if (this.state.token) {
            try {
                this.state.settings = await OneVaultAPI.getUserSettings(this.state.token);
                this.applyTheme();
                this.initSecurity();
                this.updateComponents();
            } catch (e) {
                console.error("Session invalid", e);
                this.logout();
            }
        }
    },

    checkAuth() {
        const path = window.location.pathname;
        const isPublic = path.includes('login.html') || path.includes('register.html'); // simplified check

        if (!this.state.token && !isPublic) {
            window.location.href = 'login.html';
        } else if (this.state.token && isPublic) {
            window.location.href = 'index.html';
        }
    },

    async login(email, password) {
        try {
            const res = await OneVaultAPI.login(email, password);
            if (res.require_2fa) {
                return { require_2fa: true, user_id: res.user_id };
            }
            this.setSession(res);
            return { success: true };
        } catch (e) {
            return { error: e.message };
        }
    },

    async verify2FA(userId, code) {
        try {
            const res = await OneVaultAPI.verify2FA(userId, code);
            this.setSession(res);
            return { success: true };
        } catch (e) {
            return { error: e.message };
        }
    },

    setSession(res) {
        localStorage.setItem('ov_token', res.token);
        this.state.token = res.token;
        this.state.user = res.user;
        window.location.href = 'index.html';
    },

    logout() {
        if (this.state.token) OneVaultAPI.logout(this.state.token);
        localStorage.removeItem('ov_token');
        // Clear clipboard simulation
        this.clearClipboard();
        window.location.href = 'login.html';
    },

    // --- Features ---

    applyTheme() {
        if (this.state.settings.theme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    },

    // --- Security Features ---

    // Idle Tracker (Auto-Lock & Session Timeout)
    idleTimer: null,
    sessionTimer: null,

    initSecurity() {
        this.resetTimers();

        // Activity Listeners
        const reset = () => this.resetTimers();
        ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(evt =>
            document.addEventListener(evt, reset, { passive: true })
        );
    },

    resetTimers() {
        // Clear existing
        if (this.idleTimer) clearTimeout(this.idleTimer);
        if (this.sessionTimer) clearTimeout(this.sessionTimer);

        const s = this.state.settings;
        if (!s) return;

        // Auto Lock (Client Side)
        if (s.auto_lock_enabled && s.auto_lock_duration) {
            this.idleTimer = setTimeout(() => this.lockVault(), s.auto_lock_duration * 1000);
        }

        // Session Timeout (Server/Token Kill)
        if (s.session_timeout_duration) {
            this.sessionTimer = setTimeout(() => this.sessionTimeout(), s.session_timeout_duration * 1000);
        }
    },

    lockVault() {
        // Overlay UI - logic would be in UI component, but we modify state here
        console.log("⚠️ Auto-Lock Triggered");
        // In a real React app, we'd set isLocked = true. 
        // Here we can redirect to a "locked.html" or show a modal. 
        // For compliance with "Overlay entire app", we will use a global modal if present, 
        // or redirect to a lock screen page that preserves state (mocked by login for now or specific lock page).
        // Since we can't easily overlay "connected" state without React, we'll alert and logout/lock.
        // User Requirement: "App remains mounted... UI obscured".
        // We will trigger a custom event that the Layout can listen to.
        document.dispatchEvent(new CustomEvent('onevault:lock'));
    },

    sessionTimeout() {
        console.log("⚠️ Session Timed Out");
        this.logout(); // Destroys token
    },

    // Clipboard (Secure Wipe)
    clipboardTimer: null,

    async copyToClipboard(text) {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Copied to clipboard!', 'success');

            const s = this.state.settings;
            if (s && s.clipboard_clear_enabled) {
                // Cancel previous clear to avoid race conditions
                if (this.clipboardTimer) clearTimeout(this.clipboardTimer);

                // Secure Wipe Timer
                const duration = (s.clipboard_clear_duration || 30) * 1000;
                this.clipboardTimer = setTimeout(() => {
                    // Check if clipboard still holds our data? (Hard in web, assumes ownership)
                    // Secure overwrite
                    navigator.clipboard.writeText('00000000').then(() => {
                        navigator.clipboard.writeText(''); // Clear
                        console.log("🔒 Clipboard Securely Wiped");
                    }).catch(e => console.warn("Clipboard wipe failed", e));
                }, duration);
            }
        } catch (e) {
            this.showToast('Failed to copy', 'error');
        }
    },

    // UI Utilities
    showToast(msg, type = 'info') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = msg;
        container.appendChild(toast);

        setTimeout(() => toast.remove(), 3000);
    },

    updateComponents() {
        // Update user avatar/name in sidebar if present
        const nameEl = document.querySelector('.profile-name');
        if (nameEl && this.state.user) nameEl.textContent = this.state.user.profile.first_name || 'User';
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
window.OneVaultApp = App;
