/**
 * OneVault Backend API - v1 (Production Logic)
 * 
 * Implements:
 * - User Settings (Theme, Security, Clipboard)
 * - Two-Factor Authentication (Wizard Flow)
 * - Audit Logging
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');

// --- MOCKED DATABASE & STATE ---
const DB = {
  // In-memory persistence for demo purposes
  // real implementation queries PostgreSQL via `db` module
  settings: {}, // user_id -> settings object
  twoFactor: {}, // user_id -> tfa object
  auditLogs: []
};

// --- MOCKED HELPERS ---
const getSettings = (userId) => {
  if (!DB.settings[userId]) {
    // Default Settings
    DB.settings[userId] = {
      theme: 'system',
      accent_color: '#5932EA',
      notifications_enabled: true,
      auto_lock_enabled: true,
      auto_lock_duration: 300,
      session_timeout_duration: 1800,
      clipboard_clear_enabled: true,
      clipboard_clear_duration: 30
    };
  }
  return DB.settings[userId];
};

const getTFA = (userId) => {
  if (!DB.twoFactor[userId]) {
    DB.twoFactor[userId] = {
      is_enabled: false,
      secret_key: null, // Encrypted
      temp_secret: null, // For setup flow
      recovery_codes_hash: null,
      last_verified_at: null
    };
  }
  return DB.twoFactor[userId];
};

const auditLog = (userId, action, ip, metadata = {}) => {
  DB.auditLogs.push({
    id: DB.auditLogs.length + 1,
    user_id: userId,
    action,
    ip_address: ip || '127.0.0.1',
    metadata,
    timestamp: new Date().toISOString()
  });
};

// --- MIDDLEWARE ---
const authMiddleware = (req, res, next) => {
  // Mock Auth: Assume user is authenticated ID 1 (Admin)
  req.user = { id: 'admin', email: 'admin@onevault.com' };
  next();
};

const rateLimit = (req, res, next) => {
  // Mock Rate Limit implementation
  next();
};

const verifyMasterPassword = (userId, password) => {
  // Mock Verification: Accept 'password123'
  return password === 'password123';
};

// --- SETTINGS ROUTES v1 ---

// GET /api/v1/user/settings (Aggregate)
router.get('/v1/user/settings', authMiddleware, (req, res) => {
  const s = getSettings(req.user.id);
  const tfa = getTFA(req.user.id);
  res.json({
    preferences: {
      theme: s.theme,
      accent_color: s.accent_color,
      notifications_enabled: s.notifications_enabled
    },
    security: {
      auto_lock_enabled: s.auto_lock_enabled,
      auto_lock_duration: s.auto_lock_duration,
      session_timeout_duration: s.session_timeout_duration,
      two_factor_enabled: tfa.is_enabled
    },
    clipboard: {
      enabled: s.clipboard_clear_enabled,
      duration: s.clipboard_clear_duration
    }
  });
});

// PATCH /api/v1/user/preferences (Theme/Accent)
router.patch('/v1/user/preferences', authMiddleware, (req, res) => {
  const { theme, accentColor, notifications_enabled } = req.body;
  const s = getSettings(req.user.id);

  if (theme) s.theme = theme;
  if (accentColor) s.accent_color = accentColor; // TODO: Validate Hex
  if (typeof notifications_enabled === 'boolean') s.notifications_enabled = notifications_enabled;

  auditLog(req.user.id, "SETTINGS_UPDATE", req.ip, { type: 'preferences' });
  res.json({ success: true, theme: s.theme, accentColor: s.accent_color });
});

// PATCH /api/v1/user/security-settings (AutoLock/Session)
router.patch('/v1/user/security-settings', authMiddleware, (req, res) => {
  const { autoLockEnabled, autoLockMinutes, sessionTimeoutMinutes } = req.body;
  const s = getSettings(req.user.id);

  if (typeof autoLockEnabled === 'boolean') s.auto_lock_enabled = autoLockEnabled;
  if (autoLockMinutes) s.auto_lock_duration = autoLockMinutes * 60;
  if (sessionTimeoutMinutes) s.session_timeout_duration = sessionTimeoutMinutes * 60;

  auditLog(req.user.id, "SETTINGS_UPDATE", req.ip, { type: 'security' });
  res.json({ success: true });
});

// PATCH /api/v1/user/preferences/clipboard
router.patch('/api/v1/user/preferences/clipboard', authMiddleware, (req, res) => {
  const { clearClipboard, clearDurationSeconds } = req.body;
  const s = getSettings(req.user.id);

  if (typeof clearClipboard === 'boolean') s.clipboard_clear_enabled = clearClipboard;
  if (clearDurationSeconds) s.clipboard_clear_duration = clearDurationSeconds;

  auditLog(req.user.id, "SETTINGS_UPDATE", req.ip, { type: 'clipboard' });
  res.json({ success: true });
});


// --- 2FA WIZARD FLOW ---

// 1. INIT (Protect with Password)
// POST /api/v1/2fa/init
router.post('/v1/2fa/init', authMiddleware, rateLimit, (req, res) => {
  const { password } = req.body;
  if (!verifyMasterPassword(req.user.id, password)) {
    return res.status(403).json({ error: 'Invalid Master Password' });
  }

  const tfa = getTFA(req.user.id);
  if (tfa.is_enabled) return res.status(400).json({ error: '2FA already enabled' });

  // Generate Temp Secret
  const tempSecret = crypto.randomBytes(20).toString('hex'); // In prod: base32
  tfa.temp_secret = tempSecret;

  // Generate otpauth URL
  const otpauth = `otpauth://totp/OneVault:${req.user.email}?secret=${tempSecret}&issuer=OneVault`;

  auditLog(req.user.id, "2FA_INIT", req.ip);
  res.json({
    secret: tempSecret,
    qr_code_url: otpauth
  });
});

// 2. VERIFY & ENABLE
// POST /api/v1/2fa/verify
router.post('/v1/2fa/verify', authMiddleware, rateLimit, (req, res) => {
  const { token } = req.body;
  const tfa = getTFA(req.user.id);

  if (!tfa.temp_secret) return res.status(400).json({ error: '2FA init not called' });

  // Validation Mock
  if (token !== '123456') return res.status(400).json({ error: 'Invalid TOTP Token' });

  // Enable
  tfa.is_enabled = true;
  tfa.secret_key = tfa.temp_secret; // Encrypt this in real app!
  tfa.temp_secret = null;
  tfa.last_verified_at = new Date().toISOString();

  // Generate Recovery Codes
  const codes = Array(10).fill(0).map(() => crypto.randomBytes(4).toString('hex').toUpperCase());
  tfa.recovery_codes_hash = JSON.stringify(codes); // Hash in real app

  auditLog(req.user.id, "2FA_ENABLED", req.ip);
  res.json({ success: true, recovery_codes: codes });
});

// 3. DISABLE
// POST /api/v1/2fa/disable
router.post('/v1/2fa/disable', authMiddleware, rateLimit, (req, res) => {
  const { password, token } = req.body;

  // Strict Verification
  if (!verifyMasterPassword(req.user.id, password)) return res.status(403).json({ error: 'Invalid Password' });
  if (token !== '123456') return res.status(403).json({ error: 'Invalid TOTP Code' });

  const tfa = getTFA(req.user.id);
  tfa.is_enabled = false;
  tfa.secret_key = null;
  tfa.recovery_codes_hash = null;

  auditLog(req.user.id, "2FA_DISABLED", req.ip);
  res.json({ success: true });
});


module.exports = router;
