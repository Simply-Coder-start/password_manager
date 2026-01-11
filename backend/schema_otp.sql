-- Database Schema for OneVault (Production Grade) - Updated for Email OTP

-- Users Table
-- [MODIFIED] Added 'is_email_verified' for explicit email verification status
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Nullable for Google-only users
    google_id VARCHAR(255) UNIQUE, -- Store Google Subject ID
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- User Settings (One-to-One)
CREATE TABLE IF NOT EXISTS user_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    theme VARCHAR(20) DEFAULT 'system',
    accent_color VARCHAR(7) DEFAULT '#3b82f6',
    notifications_enabled BOOLEAN DEFAULT TRUE,
    
    -- Security
    auto_lock_enabled BOOLEAN DEFAULT TRUE,
    auto_lock_duration INT DEFAULT 300, -- seconds
    session_timeout_duration INT DEFAULT 1800, -- seconds
    
    -- Clipboard
    clipboard_clear_enabled BOOLEAN DEFAULT TRUE,
    clipboard_clear_duration INT DEFAULT 30, -- seconds
    
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Two-Factor Authentication
CREATE TABLE IF NOT EXISTS two_factor_auth (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    is_enabled BOOLEAN DEFAULT FALSE,
    secret_key TEXT, -- ENCRYPTED (AES-256)
    recovery_codes_hash TEXT, -- Stored as hashed JSON array
    last_verified_at TIMESTAMP
);

-- Email OTPs [NEW]
-- Stores temporary One-Time Passwords for email verification
CREATE TABLE IF NOT EXISTS email_otps (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    otp_hash VARCHAR(255) NOT NULL, -- Never store generic OTPs
    expires_at TIMESTAMP NOT NULL,
    attempts INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID,
    action VARCHAR(50), -- e.g., "2FA_ENABLED", "SETTINGS_UPDATE", "EMAIL_VERIFIED"
    ip_address INET,
    metadata JSONB,
    timestamp TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_otp_user ON email_otps(user_id);
