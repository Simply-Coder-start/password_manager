const nodemailer = require('nodemailer');

/**
 * Production-Grade Email Service for Onevault
 * Handles sending OTPs, Reset Links, and Alerts.
 */
class EmailService {
    constructor() {
        // In Production, these would be in your .env file
        this.config = {
            host: process.env.EMAIL_HOST || 'smtp.gmail.com',
            port: process.env.EMAIL_PORT || 587,
            secure: process.env.EMAIL_SECURE === 'true', // true for 465, false for 587
            auth: {
                user: process.env.EMAIL_USER, // Your email address
                pass: process.env.EMAIL_PASS  // Your app-specific password
            }
        };

        this.transporter = nodemailer.createTransport(this.config);
    }

    /**
     * Sends a verification OTP to a user
     * @param {string} to - Recipient email
     * @param {string} otp - 6-digit code
     */
    async sendVerificationOTP(to, otp) {
        const mailOptions = {
            from: `"Onevault Security" <${this.config.auth.user || 'security@onevault.app'}>`,
            to: to,
            subject: 'Verify your Onevault Account',
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 40px; color: #1e293b;">
                    <h2 style="color: #5932EA; margin-bottom: 24px;">Confirm your email</h2>
                    <p style="font-size: 16px; line-height: 1.5; margin-bottom: 24px;">
                        To complete your sign-up, please use the following one-time password (OTP) to verify your account:
                    </p>
                    <div style="background: #f8fafc; border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
                        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1e293b;">${otp}</span>
                    </div>
                    <p style="font-size: 14px; color: #64748b;">
                        This code will expire in 10 minutes. If you did not request this code, please ignore this email.
                    </p>
                    <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;">
                    <p style="font-size: 12px; color: #94a3b8; text-align: center;">
                        &copy; 2026 Onevault. Secure Password Management.
                    </p>
                </div>
            `
        };

        try {
            // Only attempt real send if credentials exist
            if (this.config.auth.user && this.config.auth.pass) {
                await this.transporter.sendMail(mailOptions);
                console.log(`[EMAIL_SERVICE] Real email sent to ${to}`);
            } else {
                console.warn(`[EMAIL_SERVICE] MOCK MODE: No credentials found. Check your .env file.`);
                console.log(`[EMAIL_SERVICE] MOCK EMAIL to ${to}: Code is ${otp}`);
            }
            return true;
        } catch (error) {
            console.error(`[EMAIL_SERVICE] Failed to send email to ${to}:`, error);
            throw new Error("Failed to deliver verification email.");
        }
    }
}

module.exports = new EmailService();
