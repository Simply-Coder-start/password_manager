/**
 * MfaLogic.js
 * The "traffic controller" for Multi-Modal Authentication.
 * Handles the state machine: IDLE -> MFA_REQUIRED -> METHOD_SELECTION -> VERIFYING -> SUCCESS
 */

class MfaController {
    constructor() {
        this.ctx = {
            userId: null,
            tempToken: null,
            status: window.MfaTypes.STATUS_IDLE,
            availableMethods: [],
            selectedMethod: null,
            challengeId: null
        };

        this.ui = null; // Reference to UI Modal Controller
    }

    init(uiController) {
        this.ui = uiController;
        console.log("MFA Controller Initialized");
    }

    /**
     * Triggered by the LoginController when the backend returns { requires2FA: true }
     */
    async startFlow(userId, tempToken) {
        this.ctx.userId = userId;
        this.ctx.tempToken = tempToken;
        this.ctx.status = window.MfaTypes.STATUS_MFA_REQUIRED;

        // Fetch User's MFA Config
        try {
            // We use a specific endpoint or just infer from the 'requires2FA' response in a real app
            // For this architecture, we fetch the status using the temp token
            // NOTE: In our mock backend, we'll assume we get the methods list here or just default to TOTP
            // for the existing "u_123" user.

            // Simulating a fetch to /api/v1/mfa/status (requires auth usually, but we are in mid-flight auth)
            // In a real OAuth flow, we'd have a partial session. 
            // For this demo, we mock the available methods.
            const methods = [
                { type: 'totp', identifier: 'Authenticator App' },
                { type: 'email', identifier: 'a***@onevault.com' },
                // { type: 'sms', identifier: '+1 *** *** 99' } 
            ];

            this.ctx.availableMethods = methods;

            if (methods.length === 1) {
                // Auto-select if only one
                this.selectMethod(methods[0]);
            } else {
                // Show Selection UI
                this.ui.showMethodSelection(methods);
            }

        } catch (e) {
            console.error("MFA Start Error", e);
            alert("Security Error: Unable to load MFA configuration.");
        }
    }

    async selectMethod(method) {
        this.ctx.selectedMethod = method;
        this.ui.showLoading();

        try {
            // Request Challenge from Backend
            const baseUrl = (window.location.protocol === 'file:' ? 'http://localhost:3000' : window.location.origin) + '/api/v1/mfa';
            const res = await fetch(`${baseUrl}/challenge`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: this.ctx.userId,
                    method: method.type
                })
            });
            const data = await res.json();

            if (data.success) {
                this.ctx.challengeId = data.challengeId;
                this.ctx.status = window.MfaTypes.STATUS_VERIFYING;
                this.ui.showVerificationInput(method);
            } else {
                throw new Error(data.error);
            }
        } catch (e) {
            alert(e.message);
            this.ui.showMethodSelection(this.ctx.availableMethods); // Go back
        }
    }

    async verifyCode(code) {
        if (!code || code.length < 6) return;

        try {
            const baseUrl = (window.location.protocol === 'file:' ? 'http://localhost:3000' : window.location.origin) + '/api/v1/mfa';
            const res = await fetch(`${baseUrl}/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: this.ctx.userId,
                    challengeId: this.ctx.challengeId,
                    code: code
                })
            });
            const data = await res.json();

            if (data.success) {
                // Success!
                this.ctx.status = window.MfaTypes.STATUS_SUCCESS;
                this.onSuccess(data.token);
            } else {
                throw new Error(data.error);
            }
        } catch (e) {
            this.ui.showError(e.message);
        }
    }

    onSuccess(finalToken) {
        this.ui.close();
        // Callback to LoginController
        if (window.LoginController) {
            window.LoginController.completeLogin(finalToken);
        }
    }
}

// UI Controller (The "MfaModals.tsx" equivalent)
class MfaUI {
    constructor(logic) {
        this.logic = logic;
        this.modal = null;
        this.renderBase();
    }

    renderBase() {
        // Create the Modal DOM structure if not exists
        if (document.getElementById('mfa-modal-container')) return;

        const div = document.createElement('div');
        div.id = 'mfa-modal-container';
        div.className = 'modal-overlay';
        div.innerHTML = `
            <div class="modal-content" style="background:white; padding:32px; border-radius:24px; width:400px; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.15);">
                <div id="mfa-content"></div>
            </div>
        `;
        document.body.appendChild(div);
        this.modal = div;

        // CSS for our new specific elements
        const style = document.createElement('style');
        style.textContent = `
            .mfa-method-btn {
                display: flex; align-items: center; justify-content: space-between;
                width: 100%; padding: 16px; margin: 8px 0;
                border: 1px solid #E2E8F0; border-radius: 12px;
                background: white; cursor: pointer; transition: 0.2s;
                text-align: left;
            }
            .mfa-method-btn:hover { border-color: #5932EA; background: #F5F3FF; }
            .mfa-input-group { display: flex; gap: 8px; justify-content: center; margin: 24px 0; }
            .mfa-digit { 
                width: 48px; height: 56px; border: 2px solid #E2E8F0; border-radius: 8px;
                font-size: 24px; text-align: center; font-family: monospace;
            }
            .mfa-digit:focus { border-color: #5932EA; outline: none; }
        `;
        document.head.appendChild(style);
    }

    showMethodSelection(methods) {
        const content = document.getElementById('mfa-content');
        content.innerHTML = `
            <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">Two-Factor Authentication</h2>
            <p style="color:#64748B; font-size:14px; margin-bottom:24px;">Select a verification method</p>
            <div id="mfa-list"></div>
        `;

        const list = document.getElementById('mfa-list');
        methods.forEach(m => {
            const btn = document.createElement('button');
            btn.className = 'mfa-method-btn';

            let iconBody = '';
            if (m.type === 'totp') iconBody = '<onevault-icon name="shield-check" size="24" color="#5932EA"></onevault-icon>';
            if (m.type === 'email') iconBody = '<onevault-icon name="bell" size="24" color="#5932EA"></onevault-icon>';

            btn.innerHTML = `
                <div style="display:flex; align-items:center; gap:12px;">
                    ${iconBody}
                    <div>
                        <div style="font-weight:500; color:#1E293B; text-transform:uppercase; font-size:12px;">${m.type}</div>
                        <div style="font-size:14px; color:#475569;">${m.identifier}</div>
                    </div>
                </div>
            `;
            btn.onclick = () => this.logic.selectMethod(m);
            list.appendChild(btn);
        });

        this.open();
    }

    showVerificationInput(method) {
        const content = document.getElementById('mfa-content');
        content.innerHTML = `
            <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">Verify Identity</h2>
            <p style="color:#64748B; font-size:14px; margin-bottom:24px;">Enter the code sent to ${method.type === 'totp' ? 'your app' : method.identifier}</p>
            
            <input type="text" id="mfa-code-input" maxlength="6" 
                style="font-size: 32px; letter-spacing: 8px; text-align: center; width: 200px; border:none; border-bottom: 2px solid #E2E8F0; margin-bottom: 24px; font-family: monospace; outline: none;" 
                placeholder="000000" autofocus
            />
            
            <button id="mfa-verify-btn" class="btn-primary" style="width:100%;">Verify</button>
            <div id="mfa-error" style="color:#ef4444; font-size:13px; margin-top:12px; min-height:20px;"></div>
            
            <div style="margin-top:24px;">
                <button id="mfa-back" style="background:none; border:none; color:#64748B; cursor:pointer; font-size:13px;">Try another method</button>
            </div>
        `;

        const input = document.getElementById('mfa-code-input');
        const btn = document.getElementById('mfa-verify-btn');

        // Auto-submit
        input.onkeyup = (e) => {
            if (e.key === 'Enter' || input.value.length === 6) {
                this.logic.verifyCode(input.value);
            }
        };

        btn.onclick = () => this.logic.verifyCode(input.value);

        document.getElementById('mfa-back').onclick = () => {
            this.showMethodSelection(this.logic.ctx.availableMethods);
        };
    }

    showError(msg) {
        const el = document.getElementById('mfa-error');
        if (el) el.textContent = msg;
        // Shake animation
        const input = document.getElementById('mfa-code-input');
        if (input) {
            input.style.borderColor = '#ef4444';
            setTimeout(() => input.style.borderColor = '#E2E8F0', 500);
        }
    }

    showLoading() {
        // Simple loading state
    }

    open() {
        this.modal.style.display = 'flex';
    }

    close() {
        this.modal.style.display = 'none';
    }
}

// Instantiate and Export
window.MfaController = new MfaController();
window.MfaUI = new MfaUI(window.MfaController);
window.MfaController.init(window.MfaUI);
