/**
 * REWRITTEN LOGIN LOGIC
 * Production-ready Auth Controller
 */

const API_BASE = 'http://localhost:3000/api/v1/auth';
const GOOGLE_CLIENT_ID = "127896702862-5qvl4fncapocd9mdjqamcleb31k3qksc.apps.googleusercontent.com";

// --- API CLIENT ---
const api = {
    async post(endpoint, body) {
        try {
            const res = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Request failed');
            return data;
        } catch (e) {
            throw e;
        }
    }
};

// --- OTP MODAL COMPONENT ---
class OtpModal {
    static show(title, subtitle, onVerify, onResend, devCode = null) {
        const id = 'onevault-otp-modal';
        if (document.getElementById(id)) document.getElementById(id).remove();

        const el = document.createElement('div');
        el.id = id;
        el.style.cssText = `
            position: fixed; inset: 0; background: rgba(0,0,0,0.5); 
            backdrop-filter: blur(5px); z-index: 9999; 
            display: flex; justify-content: center; align-items: center;
        `;

        // If devCode is provided, show it prominently in dev mode
        const devCodeDisplay = devCode ? `<div class="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
            <p class="text-green-700 font-bold text-lg">🔑 Dev Mode Code: ${devCode}</p>
            <p class="text-green-600 text-xs">Copy this code (visible only in development)</p>
        </div>` : '';

        el.innerHTML = `
            <div class="bg-white rounded-2xl p-8 w-[400px] shadow-2xl text-center relative animate-[fadeIn_0.3s_ease]">
                <h2 class="text-xl font-bold text-slate-800 mb-2">${title}</h2>
                <p class="text-slate-500 text-sm mb-6">${subtitle}</p>
                
                ${devCodeDisplay}
                
                <input type="text" id="otp-input" maxlength="6" 
                    class="w-full text-center text-3xl tracking-[0.5em] font-medium border-b-2 border-slate-200 focus:border-indigo-600 outline-none py-2 mb-6 text-slate-800"
                    placeholder="••••••" />
                
                <button id="otp-verify-btn" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/30">
                    Verify
                </button>

                <div class="mt-4 text-sm text-slate-400">
                    ${onResend ? `<button id="otp-resend-btn" class="text-indigo-600 hover:underline">Resend Code</button>` : ''}
                    <span class="mx-2">•</span>
                    <button id="otp-cancel-btn" class="hover:text-slate-600">Cancel</button>
                </div>
                <div id="otp-error" class="text-red-500 text-xs mt-3 h-4"></div>
            </div>
        `;

        document.body.appendChild(el);
        const input = el.querySelector('#otp-input');
        const btn = el.querySelector('#otp-verify-btn');
        const err = el.querySelector('#otp-error');

        input.focus();

        const submit = async () => {
            const code = input.value.trim();
            if (code.length < 6) {
                err.textContent = "Enter full 6-digit code";
                return;
            }
            btn.textContent = "Verifying...";
            btn.disabled = true;
            try {
                await onVerify(code);
                el.remove();
            } catch (e) {
                err.textContent = e.message;
                btn.textContent = "Verify";
                btn.disabled = false;
            }
        };

        btn.onclick = submit;
        input.onkeydown = (e) => e.key === 'Enter' && submit();

        el.querySelector('#otp-cancel-btn').onclick = () => el.remove();

        if (onResend) {
            el.querySelector('#otp-resend-btn').onclick = async (e) => {
                e.target.textContent = "Sending...";
                try {
                    await onResend();
                    e.target.textContent = "Code Sent!";
                    setTimeout(() => e.target.textContent = "Resend Code", 5000);
                } catch (err) {
                    e.target.textContent = "Failed";
                }
            };
        }
    }
}

// --- MAIN CONTROLLER ---
class AuthController {
    constructor() {
        this.mode = 'LOGIN'; // LOGIN, SIGNUP, RESET
        this.isLoading = false;

        this.els = {
            email: document.getElementById('email-input'),
            pass: document.getElementById('password-input'),
            btn: document.getElementById('auth-btn'),
            btnText: document.getElementById('auth-btn-text'),

            toggleText: document.getElementById('auth-mode-text'),
            toggleAction: document.getElementById('auth-mode-action'),
            forgot: document.getElementById('forgot-link'),
            google: document.getElementById('google-btn'),

            title: document.getElementById('auth-title'),
            subtitle: document.getElementById('auth-subtitle'),
            container: document.getElementById('main-auth-container')
        };

        this.init();
    }

    init() {
        // Event Listeners
        if (this.els.btn) this.els.btn.onclick = (e) => { e.preventDefault(); this.handleSubmit(); };
        if (this.els.toggleAction) this.els.toggleAction.onclick = (e) => { e.preventDefault(); this.toggleMode(); };
        if (this.els.forgot) this.els.forgot.onclick = (e) => { e.preventDefault(); this.handleForgot(); };
        if (this.els.google) this.els.google.onclick = (e) => { e.preventDefault(); this.handleGoogle(); };

        // Input Cleanup
        [this.els.email, this.els.pass].forEach(el => {
            if (el) {
                el.oninput = () => {
                    el.style.borderColor = '';
                    this.hideError();
                };
                el.onkeydown = (e) => e.key === 'Enter' && this.handleSubmit();
            }
        });

        // Check URL for Reset Token
        const token = new URLSearchParams(window.location.search).get('token');
        if (token) this.enterResetMode(token);
    }

    toggleMode() {
        this.hideError();
        if (this.mode === 'LOGIN') {
            this.mode = 'SIGNUP';
            this.updateUI("Create Account", "Sign Up", "Already have an account?", "Log in");
            this.els.forgot.style.visibility = 'hidden';
            this.els.subtitle.textContent = "Join Onevault today.";
        } else {
            this.mode = 'LOGIN';
            this.updateUI("Master login", "Authenticate", "New here?", "Create an account");
            this.els.forgot.style.visibility = 'visible';
            this.els.subtitle.textContent = "Access your secure password vault.";
        }
    }

    enterResetMode(token) {
        this.mode = 'RESET';
        this.resetToken = token;
        this.updateUI("Set Password", "Update Password", "", "");
        this.els.subtitle.textContent = "Enter your new secure password.";
        this.els.toggleAction.parentElement.style.display = 'none';
        this.els.forgot.style.display = 'none';
        this.els.email.parentElement.style.display = 'none'; // Hide email input
        this.els.pass.focus();
    }

    updateUI(title, btn, toggleTx, toggleAc) {
        this.els.title.textContent = title;
        this.els.btnText.textContent = btn;
        this.els.toggleText.textContent = toggleTx;
        this.els.toggleAction.textContent = toggleAc;
    }

    async handleSubmit() {
        if (this.isLoading) return;
        this.hideError();

        const email = this.els.email.value.trim();
        const pass = this.els.pass.value.trim();

        // VALIDATION
        if (this.mode !== 'RESET' && !this.validateEmail(email)) {
            return this.showError("Invalid email address", this.els.email);
        }
        if (pass.length < 6) {
            return this.showError("Password must be 6+ chars", this.els.pass);
        }

        this.setLoading(true);

        try {
            if (this.mode === 'LOGIN') {
                await this.doLogin(email, pass);
            } else if (this.mode === 'SIGNUP') {
                await this.doSignup(email, pass);
            } else if (this.mode === 'RESET') {
                await this.doReset(pass);
            }
        } catch (e) {
            this.showError(e.message);
        } finally {
            this.setLoading(false);
        }
    }

    // --- ACTIONS ---

    async doSignup(email, password) {
        const res = await api.post('/signup', { email, password });
        if (res.requiresEmailVerification) {
            this.promptEmailVerify(email, res.devCode);
        }
    }

    async doLogin(email, password) {
        // We use the same endpoint for check.
        // If 2FA or Unverified, backend tells us.
        const res = await api.post('/login', { email, password });

        if (res.requiresEmailVerification) {
            this.promptEmailVerify(email, res.devCode);
            return;
        }

        if (res.requires2FA) {
            this.prompt2FA(res.tempToken);
            return;
        }

        if (res.token) {
            this.onSuccess(res.token);
        }
    }

    async doReset(newPassword) {
        await api.post('/reset-password', { token: this.resetToken, newPassword });
        alert("Password updated! Redirecting...");
        window.location.href = '/login';
    }

    async handleForgot() {
        const email = this.els.email.value.trim();
        if (!this.validateEmail(email)) return this.showError("Enter email first", this.els.email);

        this.setLoading(true);
        try {
            await api.post('/forgot-password', { email });
            alert("Reset link sent to console (Dev Mode)");
        } catch (e) {
            this.showError(e.message);
        } finally {
            this.setLoading(false);
        }
    }

    async handleGoogle() {
        if (typeof google === 'undefined') return this.showError("Google not loaded");

        this.setLoading(true);
        try {
            const client = google.accounts.oauth2.initTokenClient({
                client_id: GOOGLE_CLIENT_ID,
                scope: 'email profile openid',
                callback: async (resp) => {
                    if (resp.access_token) {
                        try {
                            const res = await api.post('/google', { token: resp.access_token });
                            if (res.token) this.onSuccess(res.token);
                            else if (res.requires2FA) this.prompt2FA(res.tempToken);
                        } catch (e) {
                            this.showError(e.message);
                        }
                    }
                    this.setLoading(false);
                },
            });
            client.requestAccessToken();
        } catch (e) {
            this.showError("Popup failed");
            this.setLoading(false);
        }
    }

    // --- PROMPTS ---

    promptEmailVerify(email, devCode = null) {
        OtpModal.show(
            "Verify Email",
            `Code sent to ${email}`,
            async (code) => {
                const res = await api.post('/verify-email', { email, code });
                if (res.token) this.onSuccess(res.token);
            },
            async () => await api.post('/resend-email-otp', { email }),
            devCode // Pass the dev code to show in modal
        );
    }

    prompt2FA(tempToken) {
        OtpModal.show(
            "Security Check",
            "Enter 2FA Code (Demo: 123456)",
            async (code) => {
                const res = await api.post('/2fa/verify', { tempToken, code });
                if (res.token) this.onSuccess(res.token);
            },
            null // No resend for TOTP usually
        );
    }

    onSuccess(token) {
        localStorage.setItem('ov_token', token); // Match app.js token key
        window.location.href = '/';
    }

    // --- HELPERS ---

    validateEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

    setLoading(b) {
        this.isLoading = b;
        if (this.els.btn) {
            this.els.btn.style.opacity = b ? 0.7 : 1;
        }
        if (this.els.btnText) {
            this.els.btnText.textContent = b ? 'Processing...' : (this.mode === 'LOGIN' ? 'Authenticate' : 'Sign Up');
        }
    }

    showError(msg, el) {
        // Create popup if not exists
        let popup = document.getElementById('auth-error-popup');
        if (!popup) {
            popup = document.createElement('div');
            popup.id = 'auth-error-popup';
            popup.className = 'absolute bg-white border border-red-500 text-red-600 px-4 py-2 rounded shadow-lg text-sm font-medium z-50 transition-opacity';
            // Position near button
            popup.style.left = '837px';
            popup.style.top = '535px'; // Above button
            popup.style.width = '260px'; // Button width
            popup.style.textAlign = 'center';
            if (this.els.container) this.els.container.appendChild(popup);
        }
        popup.textContent = msg;
        popup.style.opacity = 1;

        if (el) el.style.borderColor = '#ef4444';

        setTimeout(() => popup.style.opacity = 0, 4000);
    }

    hideError() {
        const popup = document.getElementById('auth-error-popup');
        if (popup) popup.style.opacity = 0;
    }
}

// Start
document.addEventListener('DOMContentLoaded', () => new AuthController());
