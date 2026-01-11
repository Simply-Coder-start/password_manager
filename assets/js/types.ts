export interface TwoFactorState {
    isEnabled: boolean;
    mode: 'IDLE' | 'LOADING' | 'SETUP_QR' | 'SETUP_VERIFY' | 'SETUP_SUCCESS' | 'DISABLE_CONFIRM';
    secret: string | null;
    qrCodeUrl: string | null;
    recoveryCodes: string[] | null;
    error: string | null;
}

export interface SetupResponse {
    secret: string;
    qr_code_url: string;
}

export interface VerifyResponse {
    success: boolean;
    recovery_codes: string[];
}

// VAULT TYPES
export interface VaultItem {
    id: string;
    user_id: string;
    site: string;
    website_name?: string;
    username: string;
    password?: string; // Decrypted for UI (ephemeral)
    encrypted_password?: string; // For storage
    notes?: string;
    is_favorite: boolean;
    strength: 'weak' | 'medium' | 'strong';
    created_at: string;
    updated_at: string;
}

export interface VaultContextState {
    items: VaultItem[];
    loading: boolean;
    error: string | null;
    searchQuery: string;
    isLocked: boolean;
}

export interface VaultAPIResponse {
    data: VaultItem[];
    meta: {
        total: number;
        page: number;
        limit: number;
    }
}
