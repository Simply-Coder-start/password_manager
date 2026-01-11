-- Main MFA Configuration
CREATE TABLE user_mfa_settings (
    user_id VARCHAR(255) PRIMARY KEY, -- References users(id)
    is_enabled BOOLEAN DEFAULT FALSE,
    preferred_method VARCHAR(20) DEFAULT 'totp', -- 'totp', 'email', 'sms'
    
    -- Recovery Codes (Hashed)
    recovery_codes TEXT, -- JSON Array of bcrypt hashes
    recovery_codes_generated_at TIMESTAMP
);

-- Specific Method Data
CREATE TABLE mfa_methods (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(255), -- References users(id)
    type VARCHAR(20) NOT NULL, -- 'totp', 'email', 'sms'
    
    -- Encrypted Secrets / Configs
    identifier VARCHAR(255), -- Email address or Phone Number
    secret_key TEXT, -- Encrypted TOTP secret (Null for Email/SMS)
    
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- OTP Tracking (Ephemeral)
CREATE TABLE mfa_challenges (
    id VARCHAR(255) PRIMARY KEY, -- UUID
    user_id VARCHAR(255),
    method_type VARCHAR(20),
    
    code_hash VARCHAR(255) NOT NULL, -- SHA-256 Hash of the code
    expires_at TIMESTAMP NOT NULL,
    attempts_count INT DEFAULT 0,
    
    ip_address VARCHAR(45),
    is_used BOOLEAN DEFAULT FALSE
);
