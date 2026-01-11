/**
 * useTwoFactor.js - Logic Hook for 2FA Settings
 * 
 * Handles the Finite State Machine (IDLE -> SETUP -> VERIFY -> SUCCESS)
 * manages API calls, and cleanups.
 */

// Since we are in a vanilla JS environment (as per previous context), 
// we implement this as a Factory/Class rather than a React Hook, 
// but structured to be easily ported or used as a logic controller.

class TwoFactorController {
    constructor(updateUI) {
        this.updateUI = updateUI; // Callback to re-render UI
        this.state = {
            isEnabled: false, // Sync with backend initially
            mode: 'IDLE',
            secret: null,
            qrCodeUrl: null,
            recoveryCodes: null,
            error: null,
            isLoading: false
        };
    }

    setState(updates) {
        this.state = { ...this.state, ...updates };
        this.updateUI(this.state);
    }

    init(currentStatus) {
        this.setState({ isEnabled: currentStatus });
    }

    // --- Handlers ---

    async handleToggle() {
        if (this.state.isEnabled) {
            // User wants to DISABLE
            this.setState({ mode: 'DISABLE_CONFIRM' });
        } else {
            // User wants to ENABLE - Show Method Selection
            this.setState({ mode: 'SELECT_METHOD', error: null });
        }
    }

    selectMethod(type) {
        if (type === 'totp') {
            this.startSetup('totp');
        } else if (type === 'email') {
            this.startSetup('email');
        } else if (type === 'sms') {
            this.startSetup('sms');
        }
    }

    resetToSelection() {
        this.setState({ mode: 'SELECT_METHOD', error: null, isLoading: false });
    }

    async startSetup(type) {
        // Set mode based on type
        const nextMode = type === 'totp' ? 'SETUP_QR' : type === 'email' ? 'SETUP_EMAIL' : 'SETUP_SMS';
        const methodLabel = type === 'totp' ? 'Authenticator App' : type === 'email' ? 'Email' : 'SMS';

        this.setState({ mode: 'LOADING', error: null, isLoading: true });
        try {
            // API: POST /api/v1/2fa/init
            // Using global OneVaultAPI mock for consistency with env
            // In real app: const res = await axios.post('/api/2fa/setup', { type });

            // Simulating API latency
            await new Promise(r => setTimeout(r, 600));

            const res = await this._mockApiSetup(type); // Call backend

            this.setState({
                mode: nextMode,
                isLoading: false,
                secret: res.secret,
                qrCodeUrl: res.qr_code_url
            });
            // Store selected method type for success screen
            this.selectedMethodLabel = methodLabel;

        } catch (err) {
            this.setState({ mode: 'SELECT_METHOD', isLoading: false, error: "Setup failed. Try again." });
            console.error(err);
        }
    }

    async verifyOtp(token) {
        if (!token || token.length !== 6) return;

        const currentMode = this.state.mode;
        this.setState({ mode: 'SETUP_VERIFY', isLoading: true, error: null });
        try {
            // API: POST /api/v1/2fa/verify
            await new Promise(r => setTimeout(r, 800));
            const res = await this._mockApiVerify(token);

            if (res.success) {
                this.setState({
                    mode: 'SETUP_SUCCESS',
                    isLoading: false,
                    recoveryCodes: res.recovery_codes,
                    isEnabled: true,
                    enabledMethod: this.selectedMethodLabel
                });
            } else {
                throw new Error("Invalid Code");
            }
        } catch (err) {
            this.setState({
                mode: currentMode, // Return to input screen (QR, Email, or SMS)
                isLoading: false,
                error: "Invalid Code. Please try again."
            });
        }
    }

    async confirmDisable() {
        this.setState({ mode: 'LOADING', isLoading: true });
        try {
            // API: DELETE /api/v1/2fa/disable
            await new Promise(r => setTimeout(r, 500));
            await this._mockApiDisable();

            this.setState({
                mode: 'IDLE',
                isLoading: false,
                isEnabled: false,
                secret: null,
                qrCodeUrl: null,
                recoveryCodes: null
            });
        } catch (err) {
            this.setState({ mode: 'IDLE', isLoading: false, error: "Failed to disable 2FA" });
        }
    }

    closeModal() {
        // Secure Cleanup
        this.setState({ mode: 'IDLE', secret: null, qrCodeUrl: null, recoveryCodes: null });
    }

    // --- Mock Backend Calls (Replace with fetch in Prod) ---
    async _mockApiSetup(type) {
        // Simulated response from POST /api/2fa/setup
        if (type === 'totp') {
            return { secret: 'JBSWY3DPEHPK3PXP', qr_code_url: 'otpauth://totp/OneVault:user@test.com?secret=JBSWY3DPEHPK3PXP' };
        }
        // Email/SMS don't return a secret to display, just success in sending
        return { secret: null, qr_code_url: null };
    }

    async _mockApiVerify(token) {
        if (token === '123456') return { success: true, recovery_codes: ['1111-2222', '3333-4444', '5555-6666'] };
        throw new Error("Invalid Token");
    }

    async _mockApiDisable() {
        return { success: true };
    }
}

// Export for usage in vanilla JS environment (globally available)
window.TwoFactorController = TwoFactorController;
