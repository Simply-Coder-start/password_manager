CREATE TABLE IF NOT EXISTS generation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    item_type VARCHAR(10) CHECK (item_type IN ('PASSWORD', 'USERNAME')),
    
    -- Security: Storing encrypted values
    encrypted_value TEXT NOT NULL, 
    encryption_iv TEXT NOT NULL, -- Hex encoded IV
    
    strength_label VARCHAR(10), -- 'WEAK', 'MEDIUM', 'STRONG'
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for fast retrieval of recent history
CREATE INDEX IF NOT EXISTS idx_gen_history_user ON generation_history(user_id, created_at DESC);
