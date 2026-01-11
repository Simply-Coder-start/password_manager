/**
 * GeneratorLogic.js
 * "The Brain" of the Generator Page.
 * Connects UI (generator.html) -> Engine (generator-engine.js) -> History (generator-history.js)
 */

class GeneratorController {
    constructor() {
        this.config = {
            length: 16,
            useUpper: true,
            useLower: true,
            useNumbers: true,
            useSymbols: true,
            capitalize: true,
            avoidAmbiguous: false,
            type: 'PASSWORD',
            userStyle: 'CASUAL'
        };

        this.showAllHistory = false; // State for expanded history
        this.ui = {};
    }

    init() {
        this.cacheUI();
        this.bindEvents();
        this.setTab('PASSWORD'); // Default tab
        // hide history initially
        if (this.ui.historyContainer) this.ui.historyContainer.style.display = 'none';
    }

    cacheUI() {
        this.ui = {
            display: document.getElementById('password-display'),
            lengthSlider: document.getElementById('length-range'),
            lengthVal: document.getElementById('length-val'),
            btnGen: document.getElementById('btn-gen'),
            btnCopy: document.getElementById('copy-btn'),

            // Containers
            passwordControls: document.getElementById('password-controls'),
            usernameControls: document.getElementById('username-controls'),

            // Headers
            tabPassword: document.getElementById('tab-password'),
            tabUsername: document.getElementById('tab-username'),

            // Password Toggles
            swUpper: document.getElementById('sw-upper'),
            swLower: document.getElementById('sw-lower'),
            swNum: document.getElementById('sw-number'),
            swSym: document.getElementById('sw-symbols'),

            // Username Controls
            userStyle: document.getElementById('user-style'),
            swUserNum: document.getElementById('sw-user-numbers'),
            swUserSym: document.getElementById('sw-user-symbols'),
            swUserCap: document.getElementById('sw-user-capitalize'),

            // History
            historyToggle: document.getElementById('btn-history-toggle'),
            historyContainer: document.getElementById('history-container')
        };
    }

    bindEvents() {
        const updateConfig = (key, val) => {
            this.config[key] = val;
            this.generate();
        };

        // Slider
        this.ui.lengthSlider?.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            this.ui.lengthVal.innerText = val;
            updateConfig('length', val);
        });

        // Helper for Toggles
        const bindToggle = (el, key) => {
            if (!el) return;
            el.addEventListener('click', (e) => {
                const target = el.closest('.switch');
                if (target) {
                    const isActive = !target.classList.contains('active');
                    if (isActive) target.classList.add('active');
                    else target.classList.remove('active');

                    // Update config
                    updateConfig(key, isActive);
                }
            });
        };

        // Password Toggles
        bindToggle(this.ui.swUpper, 'useUpper');
        bindToggle(this.ui.swLower, 'useLower');
        bindToggle(this.ui.swNum, 'useNumbers');
        bindToggle(this.ui.swSym, 'useSymbols');

        // Username Toggles
        bindToggle(this.ui.swUserNum, 'useNumbers');
        bindToggle(this.ui.swUserSym, 'useSymbols');
        bindToggle(this.ui.swUserCap, 'capitalize');

        // Username Dropdown
        this.ui.userStyle?.addEventListener('change', (e) => {
            updateConfig('userStyle', e.target.value);
        });

        this.ui.btnGen?.addEventListener('click', () => this.generate());
        this.ui.btnCopy?.addEventListener('click', () => this.copyToClipboard());

        // Tabs
        this.ui.tabPassword?.addEventListener('click', () => this.setTab('PASSWORD'));
        this.ui.tabUsername?.addEventListener('click', () => this.setTab('USERNAME'));

        // History
        this.ui.historyToggle?.addEventListener('click', () => {
            const isHidden = this.ui.historyContainer.style.display === 'none';
            this.ui.historyContainer.style.display = isHidden ? 'block' : 'none';
            if (isHidden) this.renderHistory();
        });
    }

    setTab(type) {
        this.config.type = type;

        // Visual Layout
        if (type === 'PASSWORD') {
            this.ui.tabPassword.classList.add('active');
            this.ui.tabUsername.classList.remove('active');

            this.ui.passwordControls.style.display = 'block';
            this.ui.usernameControls.style.display = 'none';

            // Sync Config with UI
            this.config.useNumbers = this.ui.swNum.classList.contains('active');
            this.config.useSymbols = this.ui.swSym.classList.contains('active');

        } else {
            this.ui.tabUsername.classList.add('active');
            this.ui.tabPassword.classList.remove('active');

            this.ui.passwordControls.style.display = 'none';
            this.ui.usernameControls.style.display = 'block';

            // Sync Config with UI
            this.config.useNumbers = this.ui.swUserNum.classList.contains('active');
            this.config.useSymbols = this.ui.swUserSym.classList.contains('active');
            this.config.capitalize = this.ui.swUserCap.classList.contains('active');
        }

        this.generate();
    }

    generate() {
        const res = window.GeneratorEngine.generate(this.config);
        this.currentResult = res;

        if (this.ui.display) {
            this.ui.display.innerHTML = this.formatPassword(res.value);
        }
    }

    formatPassword(pwd) {
        // Highlighting: Numbers Red, Symbols Teal
        return pwd.split('').map(char => {
            if (/[0-9]/.test(char)) return `<span class="text-red-500">${char}</span>`;
            if (/[^A-Za-z0-9]/.test(char)) return `<span class="text-teal-600">${char}</span>`;
            return `<span class="text-slate-800">${char}</span>`;
        }).join('');
    }

    async copyToClipboard() {
        if (!this.currentResult || !this.currentResult.value) return;

        try {
            await navigator.clipboard.writeText(this.currentResult.value);

            // Temporary Success State
            const originalIcon = this.ui.btnCopy.innerHTML;
            this.ui.btnCopy.innerHTML = `<span style="color:#0d9488; font-weight:bold;">✔</span>`;
            setTimeout(() => this.ui.btnCopy.innerHTML = originalIcon, 1200);

            // Save History
            await window.GeneratorHistory.save({
                value: this.currentResult.value,
                type: this.config.type,
                strength: this.currentResult.label
            });

            // Update if visible
            if (this.ui.historyContainer.style.display !== 'none') {
                this.renderHistory();
            }

        } catch (err) {
            console.error("Copy failed", err);
        }
    }

    async renderHistory() {
        let history = await window.GeneratorHistory.fetch();
        if (!this.ui.historyContainer) return;

        const total = history.length;
        const showing = this.showAllHistory ? history : history.slice(0, 2);

        let html = showing.map(item => this.renderHistoryItem(item)).join('');

        // Action Bar (Clear / Show More)
        if (total > 0) {
            html += `<div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; padding:0 4px;">`;

            // Toggle Button
            if (total > 2) {
                html += `
                    <button class="text-sm font-medium text-blue-600 hover:text-blue-800 transition" onclick="GeneratorController.toggleHistoryView()">
                        ${this.showAllHistory ? 'Show Less' : `Show All (${total})`}
                    </button>
                `;
            } else {
                html += `<div></div>`; // Spacer
            }

            // Clear Button
            html += `
                <button class="text-sm font-medium text-red-500 hover:text-red-700 transition flex items-center gap-1" onclick="GeneratorController.clearHistory()">
                    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path></svg>
                    Clear History
                </button>
            `;
            html += `</div>`;
        }

        this.ui.historyContainer.innerHTML = html || `<div class="text-center text-gray-400 text-sm py-4">No history yet</div>`;
    }

    renderHistoryItem(item) {
        const isPassword = item.type !== 'USERNAME';
        const displayValue = isPassword ? '••••••••••••' : item.value;
        const realValue = item.value;

        return `
            <div class="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition mb-2">
                <div class="flex-1 font-mono text-sm text-gray-500 overflow-hidden text-ellipsis whitespace-nowrap mr-4">
                    <span class="masked-value select-none" data-value="${realValue}" data-type="${item.type}">
                        ${displayValue}
                    </span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-xs font-bold px-2 py-1 rounded bg-gray-100 ${this.getTextColorForStrength(item.strength)}">${item.strength}</span>
                    
                    ${isPassword ? `
                    <button class="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600" onclick="GeneratorController.toggleMask(this)">
                        <span class="eye-icon">👁️</span> 
                    </button>` : ''}
                    
                    <button class="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-blue-600" onclick="GeneratorController.copyHistory('${realValue}')">
                        📋
                    </button>
                </div>
            </div>
        `;
    }

    getTextColorForStrength(label) {
        if (label === 'STRONG') return 'text-teal-600';
        if (label === 'MEDIUM') return 'text-yellow-600';
        return 'text-red-500';
    }

    // Static helpers
    static toggleHistoryView() {
        window.genCtrl.showAllHistory = !window.genCtrl.showAllHistory;
        window.genCtrl.renderHistory();
    }

    static async clearHistory() {
        if (confirm("Are you sure you want to clear your generation history? This cannot be undone.")) {
            await window.GeneratorHistory.clear();
            window.genCtrl.renderHistory();
        }
    }

    static toggleMask(btn) {
        const span = btn.parentNode.parentNode.querySelector('.masked-value');
        const icon = btn.querySelector('.eye-icon') || btn;
        const realVal = span.dataset.value;

        if (span.innerText.includes('•')) {
            span.innerText = realVal;
            icon.innerText = '🙈';
        } else {
            span.innerText = '••••••••••••';
            icon.innerText = '👁️';
        }
    }

    static copyHistory(val) {
        navigator.clipboard.writeText(val);
    }
}

// Global Instance
window.GeneratorController = GeneratorController;
window.genCtrl = new GeneratorController();

document.addEventListener('DOMContentLoaded', () => {
    window.genCtrl.init();
});
