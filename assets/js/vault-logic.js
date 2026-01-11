/**
 * VaultController (VaultLogic)
 * Acts as the logic core (Context) for the Vault Page.
 * Handles CRUD, Encryption/Decryption bridges, Zero-Trust Memory, and Locking.
 */

class VaultController {
    constructor() {
        // Centralized State
        this.state = {
            items: [], // The Vault
            filtered: [], // Search results
            loading: false,
            error: null,
            searchQuery: '',
            isLocked: false
        };

        // UI References (Cached on init)
        this.ui = {};

        // Timer references for memory hygiene
        this.timers = new Map(); // itemId -> timeoutId
    }

    init() {
        this.cacheUI();
        this.bindEvents();
        this.setupSecurity();

        // Initial Load
        this.fetchVault();
    }

    cacheUI() {
        this.ui = {
            list: document.getElementById('vault-list'),
            search: document.getElementById('vault-search'),
            btnAdd: document.getElementById('btn-add'),

            // Modal
            modal: document.getElementById('crud-modal'),
            modalTitle: document.getElementById('modal-title'),
            inpId: document.getElementById('entry-id'),
            inpSite: document.getElementById('site-inp'),
            inpUser: document.getElementById('user-inp'),
            inpPass: document.getElementById('pass-inp'),
            inpStrength: document.getElementById('strength-inp'),
            btnGen: document.getElementById('modal-gen'),
            btnSave: document.getElementById('btn-save'),
            btnCancel: document.getElementById('btn-cancel')
        };
    }

    bindEvents() {
        // Search
        this.ui.search?.addEventListener('keyup', (e) => {
            if (this.state.isLocked) return;
            this.handleSearch(e.target.value);
        });

        // CRUD Triggers
        this.ui.btnAdd?.addEventListener('click', () => this.openModal());
        this.ui.btnSave?.addEventListener('click', () => this.saveEntry());
        this.ui.btnCancel?.addEventListener('click', () => this.closeModal());

        // Generator in Modal
        this.ui.btnGen?.addEventListener('click', () => {
            const random = Array(16).fill(0).map(x => Math.random().toString(36).charAt(2)).join('');
            this.ui.inpPass.value = random + '!@#';
        });
    }

    setupSecurity() {
        // Listen for Global Lock
        document.addEventListener('onevault:lock', () => this.lock());

        // Determine initial lock state based on App
        if (!window.OneVaultApp?.state.token) {
            this.lock();
        }
    }

    // --- State Management ---

    async fetchVault() {
        if (this.state.isLocked) return;

        this.setLoading(true);
        try {
            const token = window.OneVaultApp.state.token;
            // API Call (GET /api/v1/vault)
            const items = await window.OneVaultAPI.getVaultItems(token);

            this.state.items = items;
            this.state.filtered = items; // Default view
            this.render();
        } catch (e) {
            console.error("Vault Fetch Error", e);
            this.ui.list.innerHTML = `<div class="error-state">Failed to load vault.</div>`;
        } finally {
            this.setLoading(false);
        }
    }

    setLoading(bool) {
        this.state.loading = bool;
        if (bool) {
            this.ui.list.innerHTML = `<div class="loading-state" style="padding:20px;text-align:center;">Loading secure vault...</div>`;
        }
    }

    // --- Search Logic ---

    handleSearch(query) {
        // Debounce 300ms
        if (this.searchTimer) clearTimeout(this.searchTimer);

        this.searchTimer = setTimeout(() => {
            this.state.searchQuery = query.toLowerCase();

            if (!this.state.searchQuery) {
                this.state.filtered = this.state.items;
            } else {
                // Fuzzy search
                this.state.filtered = this.state.items.filter(item =>
                    (item.site && item.site.toLowerCase().includes(this.state.searchQuery)) ||
                    (item.username && item.username.toLowerCase().includes(this.state.searchQuery))
                );
            }
            this.render();
        }, 300);
    }

    // --- Security / Locking ---

    lock() {
        console.warn("🔒 VaultController: Locking Down. Memory Wiped.");
        this.state.isLocked = true;

        // Zero-Trust Memory Wipe
        this.state.items = [];
        this.state.filtered = [];

        // Clear DOM
        if (this.ui.list) {
            this.ui.list.innerHTML = `
                <div style="padding:40px; text-align:center; color:#64748B;">
                    <onevault-icon name="lock" size="48" style="opacity:0.5; margin-bottom:16px; display:block; margin:0 auto;"></onevault-icon>
                    <h3>Vault Locked</h3>
                    <p>Please unlock to view your credentials.</p>
                </div>
            `;
        }
    }

    unlock() {
        // Triggered by App after re-auth
        this.state.isLocked = false;
        this.fetchVault();
    }

    // --- CRUD Operations ---

    openModal(item = null) {
        if (item) {
            this.ui.modalTitle.textContent = 'Edit Credential';
            this.ui.inpId.value = item.id;
            this.ui.inpSite.value = item.site;
            this.ui.inpUser.value = item.username;
            this.ui.inpPass.value = item.password; // In real zero-knowledge, we might fetch detail
            this.ui.inpStrength.value = item.strength || 'strong';
        } else {
            this.ui.modalTitle.textContent = 'Add Credential';
            this.ui.inpId.value = '';
            this.ui.inpSite.value = '';
            this.ui.inpUser.value = '';
            this.ui.inpPass.value = '';
            this.ui.inpStrength.value = 'strong';
        }
        this.ui.modal.classList.add('open');
    }

    closeModal() {
        this.ui.modal.classList.remove('open');
    }

    async saveEntry() {
        const id = this.ui.inpId.value;
        const entry = {
            id: id || null,
            site: this.ui.inpSite.value,
            username: this.ui.inpUser.value,
            password: this.ui.inpPass.value,
            strength: this.ui.inpStrength.value
        };

        // Smart Validation
        if (!entry.site || !entry.password) {
            alert("Site and Password are required.");
            return;
        }

        if (!/^https?:\/\//i.test(entry.site)) {
            entry.site = 'https://' + entry.site;
        }

        // Optimistic Update
        const tempId = id || 'temp_' + Date.now();
        const optimisticItem = { ...entry, id: tempId, updated: new Date().toISOString() };

        // Update State
        if (id) {
            const idx = this.state.items.findIndex(i => i.id === id);
            if (idx !== -1) this.state.items[idx] = optimisticItem;
        } else {
            this.state.items.unshift(optimisticItem);
        }

        // Re-filter and Render immediately
        this.handleSearch(this.ui.search.value || '');

        this.closeModal();

        try {
            await window.OneVaultAPI.saveVaultItem(window.OneVaultApp.state.token, entry);
            // In real app, we'd replace tempId with real ID from server response
            await this.fetchVault(); // Sync
        } catch (e) {
            console.error("Save failed", e);
            alert("Failed to save item.");
            // Rollback (simplified)
            this.fetchVault();
        }
    }

    async deleteEntry(id) {
        if (!confirm("Are you sure? This action is irreversible.")) return;

        // Optimistic Delete
        this.state.items = this.state.items.filter(i => i.id !== id);
        this.handleSearch(this.ui.search.value || '');

        try {
            await window.OneVaultAPI.deleteVaultItem(window.OneVaultApp.state.token, id);
        } catch (e) {
            alert("Failed to delete item.");
            this.fetchVault();
        }
    }

    // --- Rendering ---

    render() {
        if (this.state.filtered.length === 0) {
            this.ui.list.innerHTML = `<div style="padding:20px;text-align:center;color:#999">No items found for "${this.state.searchQuery}"</div>`;
            return;
        }

        this.ui.list.innerHTML = '';
        this.state.filtered.forEach(item => {
            const row = document.createElement('div');
            row.className = 'row';

            // Generate First Letter Icon
            const letter = (item.site || '?').replace(/https?:\/\//, '').charAt(0).toUpperCase();

            row.innerHTML = `
                <div class="site">
                    <div class="site-icon">${letter}</div>
                    <div style="display:flex; flex-direction:column; line-height:1.2;">
                         <span style="color:#1e293b; font-weight:600;">${item.website_name || item.site.replace(/https?:\/\//, '')}</span>
                         <span style="font-size:12px; color:#94a3b8;">${item.site}</span>
                    </div>
                </div>
                <div style="color:#334155">${item.username}</div>
                <div style="font-size:13px; color:#64748b">${new Date(item.updated || Date.now()).toLocaleDateString()}</div>
                <div><span class="badge ${item.strength || 'medium'}" style="font-size:12px; padding:2px 8px; border-radius:12px; background:#f1f5f9; color:#475569; font-weight:600;">${(item.strength || 'medium').toUpperCase()}</span></div>
                <div class="password-cell">
                    <span class="masked" id="mask-${item.id}" style="font-family:'Roboto Mono', monospace; letter-spacing:2px; color:#334155;">••••••</span>
                    <span class="reveal-btn action-icon" data-id="${item.id}"><onevault-icon name="eye" size="18"></onevault-icon></span>
                    <span class="copy-btn action-icon" data-id="${item.id}" title="Copy"><onevault-icon name="copy" size="18"></onevault-icon></span>
                </div>
                <div class="actions">
                    <div class="action-icon edit-btn" data-id="${item.id}" title="Edit"><onevault-icon name="edit" size="18"></onevault-icon></div>
                    <div class="action-icon del-btn" data-id="${item.id}" style="color:#ef4444" title="Delete"><onevault-icon name="logout" size="18"></onevault-icon></div>
                </div>
            `;

            // Attach Event Listeners
            row.querySelector('.reveal-btn').addEventListener('click', () => this.toggleVisibility(item.id, item.password));
            row.querySelector('.copy-btn').addEventListener('click', () => this.handleCopy(item.password));
            row.querySelector('.edit-btn').addEventListener('click', () => this.openModal(item));
            row.querySelector('.del-btn').addEventListener('click', () => this.deleteEntry(item.id));

            this.ui.list.appendChild(row);
        });
    }

    // --- Visibility Logic (MemGuard) ---

    toggleVisibility(id, password) {
        const maskEl = document.getElementById(`mask-${id}`);
        if (!maskEl) return;

        const isHidden = maskEl.textContent.includes('•');

        if (isHidden) {
            // Reveal
            maskEl.textContent = password;
            maskEl.style.color = '#0d9488'; // Teal highlight

            // Ephemeral Timer (30s)
            if (this.timers.has(id)) clearTimeout(this.timers.get(id));

            const timer = setTimeout(() => {
                this.forceMask(id);
            }, 30000);

            this.timers.set(id, timer);

        } else {
            // Hide
            this.forceMask(id);
        }
    }

    forceMask(id) {
        const maskEl = document.getElementById(`mask-${id}`);
        if (maskEl) {
            maskEl.textContent = '••••••';
            maskEl.style.color = '#334155';
        }
        if (this.timers.has(id)) {
            clearTimeout(this.timers.get(id));
            this.timers.delete(id);
        }
    }

    async handleCopy(text) {
        if (!window.UseClipboard) return;
        const success = await window.UseClipboard.copy(text);
        if (success) {
            window.OneVaultApp.showToast('Password copied securely', 'success');
        }
    }
}

// Global Instance
window.VaultController = VaultController;
window.vaultCtrl = new VaultController();

document.addEventListener('DOMContentLoaded', () => {
    window.vaultCtrl.init();
});
