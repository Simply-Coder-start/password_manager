/**
 * use-clipboard.js - Secure Clipboard Logic
 * Provides secure copy, feedback loop, and auto-clearing.
 */

class UseClipboard {
    constructor() {
        this.timer = null;
        this.lastCopied = null;
    }

    /**
     * Copies text to clipboard with secure hygiene.
     * @param {string} text - Text to copy
     * @param {number} clearAfterMs - Time in ms to auto-clear (default 30000)
     * @returns {Promise<boolean>} Success status
     */
    async copy(text, clearAfterMs = 30000) {
        if (!text) return false;

        try {
            await navigator.clipboard.writeText(text);
            this.lastCopied = text;

            // Clear existing timer if user copies again quickly
            if (this.timer) clearTimeout(this.timer);

            // Handle Page Visibility Hygiene (Clear if tab backgrounded)
            this.bindVisibilityListener();

            // Auto-Clear Timer
            this.timer = setTimeout(() => this.secureClear(), clearAfterMs);

            return true;
        } catch (e) {
            console.error("Clipboard Write Failed", e);
            return false;
        }
    }

    secureClear() {
        // Only clear if the current clipboard content is what WE put there.
        // Reading clipboard permission is strict, so we blindly clear if logic allows,
        // or just write '' to be safe as per standard password manager behavior to avoid leaking.

        // Note: In modern browsers, reading clipboard without user gesture is limited.
        // We will optimistically overwrite with empty string.
        navigator.clipboard.writeText('').then(() => {
            console.log("🧹 Clipboard cleared by Fortress MemoryGuard");
            this.lastCopied = null;
        }).catch(e => {
            // Silently fail if document is not focused, etc.
            console.warn("Could not auto-clear clipboard", e);
        });
    }

    bindVisibilityListener() {
        const handler = () => {
            if (document.visibilityState === 'hidden') {
                // If user leaves tab for > 60s, clear. 
                // For strict security, some managers clear immediately on blur. 
                // We'll set a short timeout.
                this.bgTimer = setTimeout(() => this.secureClear(), 60000);
            } else {
                if (this.bgTimer) clearTimeout(this.bgTimer);
            }
        };
        document.addEventListener('visibilitychange', handler, { once: true });
    }
}

// Export singleton or class
window.UseClipboard = new UseClipboard();
