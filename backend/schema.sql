-- Database Schema for OneVault (Production Grade)

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE,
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

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID,
    action VARCHAR(50), -- e.g., "2FA_ENABLED", "SETTINGS_UPDATE"
    ip_address INET,
    metadata JSONB,
    timestamp TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
