/**
 * MFA Types Definitions
 * Implements Strategy Pattern Interfaces for the Frontend
 */

/*
export type MfaMethodType = 'totp' | 'email' | 'sms' | 'recovery';

export interface MfaMethod {
    id: string;
    type: MfaMethodType;
    identifier?: string; // e.g. "e***@Example.com"
    lastUsed?: string;
}

export interface MfaStatusResponse {
    isEnabled: boolean;
    preferredMethod: MfaMethodType;
    availableMethods: MfaMethod[];
}

export interface MfaChallengeResponse {
    challengeId: string;
    method: MfaMethodType;
    expiresAt: number;
}
*/

// JS Runtime Definitions (for documentation)
const MfaTypes = {
    METHOD_TOTP: 'totp',
    METHOD_EMAIL: 'email',
    METHOD_SMS: 'sms',

    // Status Constants
    STATUS_IDLE: 'IDLE',
    STATUS_MFA_REQUIRED: 'MFA_REQUIRED',
    STATUS_VERIFYING: 'VERIFYING',
    STATUS_SUCCESS: 'SUCCESS'
};

// If using TS, we would export interfaces. 
// For this project, we expose constants for the Logic Controller.
if (typeof window !== 'undefined') {
    window.MfaTypes = MfaTypes;
}
