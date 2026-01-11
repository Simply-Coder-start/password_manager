/**
 * Settings2FA.js - Component Logic
 * Binds the UI (SettingsPage Element) to the TwoFactorController logic.
 */

const Settings2FA = {
    controller: null,

    // UI Refs
    toggle: null,
    modal: null,
    modalContent: null,

    init() {
        // Init Controller
        this.controller = new TwoFactorController((state) => this.render(state));

        // Bind DOM
        this.toggle = document.getElementById('toggle-2fa');
        this.modal = document.getElementById('modal-2fa');
        this.modalContent = document.getElementById('wizard-content');

        // Initial State from global settings
        const isEnabled = OneVaultApp.state.settings?.two_factor_enabled || false;
        this.controller.init(isEnabled);

        // Event Listener - Hijack the toggle click
        // Note: We remove old listeners first if we can, or just replace the element
        const newToggle = this.toggle.cloneNode(true);
        this.toggle.parentNode.replaceChild(newToggle, this.toggle);
        this.toggle = newToggle;

        this.toggle.addEventListener('click', (e) => {
            e.preventDefault(); // Stop instant toggle
            e.stopPropagation();
            this.controller.handleToggle();
        });

        // Initial Render
        this.render(this.controller.state);
    },

    render(state) {
        // 1. Toggle Switch UI
        if (state.isEnabled) {
            this.toggle.classList.add('active');
        } else {
            this.toggle.classList.remove('active');
        }

        // 2. Modal UI
        if (state.mode === 'IDLE') {
            this.modal.classList.remove('open');
            this.modal.style.display = 'none';
        } else {
            this.modal.classList.add('open');
            this.modal.style.display = 'flex';
            this.renderModalContent(state);
        }
    },

    renderModalContent(state) {
        let html = '';

        if (state.mode === 'LOADING') {
            html = `<div class="spinner"></div><p>Please wait...</p>`;
        }
        else if (state.mode === 'SELECT_METHOD') {
            html = `
                <h3>Select 2FA Method</h3>
                <p class="text-gray" style="margin-bottom:20px">Choose how you want to verify your identity.</p>
                
                <div style="display:flex; flex-direction:column; gap:12px; width:100%">
                    <button class="mfa-method-btn" onclick="Settings2FA.handleMethodSelect('totp')">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <onevault-icon name="shield-check" size="24" color="#5932EA"></onevault-icon>
                            <div style="text-align:left">
                                <div style="font-weight:600; color:#1E293B">Authenticator App</div>
                                <div style="font-size:12px; color:#64748B">Google Auth, Authy, etc.</div>
                            </div>
                        </div>
                        <onevault-icon name="chevron-right" size="20" color="#CBD5E1"></onevault-icon>
                    </button>

                    <button class="mfa-method-btn" onclick="Settings2FA.handleMethodSelect('email')">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <onevault-icon name="mail" size="24" color="#5932EA"></onevault-icon>
                            <div style="text-align:left">
                                <div style="font-weight:600; color:#1E293B">Email Authentication</div>
                                <div style="font-size:12px; color:#64748B">Receive codes via email</div>
                            </div>
                        </div>
                        <onevault-icon name="chevron-right" size="20" color="#CBD5E1"></onevault-icon>
                    </button>

                    <button class="mfa-method-btn" onclick="Settings2FA.handleMethodSelect('sms')">
                         <div style="display:flex; align-items:center; gap:12px;">
                            <onevault-icon name="smartphone" size="24" color="#5932EA"></onevault-icon>
                            <div style="text-align:left">
                                <div style="font-weight:600; color:#1E293B">SMS Authentication</div>
                                <div style="font-size:12px; color:#64748B">Receive codes via text</div>
                            </div>
                        </div>
                        <onevault-icon name="chevron-right" size="20" color="#CBD5E1"></onevault-icon>
                    </button>
                </div>
                
                <button class="btn-secondary" style="width:100%; margin-top:20px" onclick="Settings2FA.handleCancel()">Cancel</button>
            `;
        }
        else if (state.mode === 'SETUP_QR') { // Context: TOTP Setup
            html = `
                <h3>Setup Authenticator</h3>
                <p class="text-gray">Scan QR code using your app.</p>
                <div style="background:#fff;padding:10px;margin:15px 0;">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(state.qrCodeUrl)}" />
                </div>
                <p class="text-sm font-mono" style="background:#f3f4f6;padding:4px 8px;border-radius:4px;margin-bottom:15px;user-select:all">${state.secret}</p>
                
                <div class="form-group" style="width:100%">
                   <input type="text" id="otp-input-wiz" class="modal-input" placeholder="000 000" maxlength="6" style="text-align:center;font-size:18px;letter-spacing:4px;">
                </div>
                
                ${state.error ? `<p style="color:red;font-size:12px">${state.error}</p>` : ''}
                
                <div style="display:flex;gap:10px;width:100%;margin-top:10px;">
                    <button class="btn-secondary" style="flex:1" onclick="Settings2FA.goBack()">Back</button>
                </div>
            `;
        }
        else if (state.mode === 'SETUP_EMAIL' || state.mode === 'SETUP_SMS') {
            const typeLabel = state.mode === 'SETUP_EMAIL' ? 'Email' : 'SMS';
            const identifier = state.mode === 'SETUP_EMAIL' ? 'user@example.com' : '+1 *** *** 99'; // Mock

            html = `
                <h3>Setup ${typeLabel} 2FA</h3>
                <p class="text-gray">Code sent to <b>${identifier}</b></p>
                
                <div class="form-group" style="width:100%; margin-top:24px">
                   <input type="text" id="otp-input-wiz" class="modal-input" placeholder="000 000" maxlength="6" style="text-align:center;font-size:18px;letter-spacing:4px;" autofocus>
                </div>

                ${state.error ? `<p style="color:red;font-size:12px">${state.error}</p>` : ''}

                <div style="display:flex;gap:10px;width:100%;margin-top:24px;">
                   <button class="btn-secondary" style="flex:1" onclick="Settings2FA.goBack()">Back</button>
                   <button class="btn-primary" style="flex:1" onclick="document.getElementById('otp-input-wiz').focus()">Verify</button>
                </div>
            `;
        }
        else if (state.mode === 'SETUP_VERIFY') {
            html = `<div class="spinner"></div><p>Verifying Code...</p>`;
        }
        else if (state.mode === 'SETUP_SUCCESS') {
            html = `
                <h3 style="color:#10B981">Setup Complete!</h3>
                <p>Your ${state.enabledMethod || '2FA'} method is active.</p>
                <p style="font-size:13px; color:#666; margin-top:8px">Recovery Codes:</p>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#F9FAFB;padding:15px;border-radius:8px;margin:15px 0;font-family:monospace;font-size:12px;">
                    ${state.recoveryCodes.map(c => `<span>${c}</span>`).join('')}
                </div>
                <button class="btn-primary" style="width:100%" onclick="Settings2FA.handleClose()">Done</button>
            `;
        }
        else if (state.mode === 'DISABLE_CONFIRM') {
            html = `
                <h3 style="color:#EF4444">Disable 2FA?</h3>
                <p>Your account will be significantly less secure.</p>
                <div style="display:flex;gap:10px;width:100%;margin-top:20px;">
                    <button class="btn-secondary" style="flex:1" onclick="Settings2FA.handleCancel()">Cancel</button>
                    <button class="btn-primary" style="flex:1;background:#EF4444" onclick="Settings2FA.handleDisable()">Confirm Disable</button>
                </div>
            `;
        }

        this.modalContent.innerHTML = html;

        // Post-Render Bindings
        if (state.mode === 'SETUP_QR' || state.mode === 'SETUP_EMAIL' || state.mode === 'SETUP_SMS') {
            const inp = document.getElementById('otp-input-wiz');
            if (inp) {
                inp.focus();
                inp.addEventListener('input', (e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    e.target.value = val;
                    if (val.length === 6) {
                        this.controller.verifyOtp(val);
                    }
                });
            }
        }
    },

    // Global Handlers (called by inline onclicks)
    handleCancel() { this.controller.closeModal(); },
    handleClose() { this.controller.closeModal(); },
    handleDisable() { this.controller.confirmDisable(); },

    // New Handlers
    handleMethodSelect(type) { this.controller.selectMethod(type); },
    goBack() { this.controller.resetToSelection(); }

};

// Initialize after DOM
document.addEventListener('DOMContentLoaded', () => {
    // Wait for App to load settings first?
    // We'll set a small timeout or wait for App.init event if exists
    setTimeout(() => Settings2FA.init(), 100);
});

window.Settings2FA = Settings2FA;
