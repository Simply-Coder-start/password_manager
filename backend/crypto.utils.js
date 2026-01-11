/**
 * OneVault Cryptography Engine
 * Implements AES-256-GCM (Galois/Counter Mode) for authenticated encryption.
 * This ensures both DATA CONFIDENTIALITY and DATA INTEGRITY.
 */

const crypto = require('crypto');

// Configuration constants for high-security standards
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;  // Standard IV length for AES
const TAG_LENGTH = 16; // Authentication Tag length

/**
 * Derives a key from a master key using PBKDF2.
 * @param {string} masterKey 
 * @param {string} salt 
 * @returns {Buffer} 32-byte key
 */
function deriveKey(masterKey, salt) {
    return crypto.pbkdf2Sync(masterKey, salt, 100000, 32, 'sha512');
}

/**
 * Encrypts sensitive data using the Advanced Encryption Standard (AES).
 * 
 * @param {string} plaintext - The raw password/data from the client.
 * @param {string} secretKey - The 32-byte master encryption key (AES-256).
 * @returns {Object} { iv, content, tag }
 */
function encrypt(plaintext, secretKey) {
    // 1. Generate a random Initialization Vector (IV)
    // The IV ensures that even identical passwords result in completely different ciphertext.
    const iv = crypto.randomBytes(IV_LENGTH);

    // 2. Prepare the key buffer
    const key = typeof secretKey === 'string' ? Buffer.from(secretKey, 'hex') : secretKey;

    // 3. Initialize the Cipher
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    // 4. Encrypt the data
    let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
    ciphertext += cipher.final('hex');

    // 5. Generate the Authentication Tag
    // This tag proves that the data has not been tampered with while stored in the database.
    const tag = cipher.getAuthTag();

    return {
        iv: iv.toString('hex'),     // Random pattern generator
        content: ciphertext,        // The "gibberish" stored in the DB
        tag: tag.toString('hex')    // Integrity footprint
    };
}

/**
 * Decrypts the ciphertext back into readable plaintext.
 * 
 * @param {Object} encryptedBundle - { iv, content, tag } from the database.
 * @param {string} secretKey - The master encryption key.
 * @returns {string} The original plaintext.
 */
function decrypt(encryptedBundle, secretKey) {
    const { iv, content, tag } = encryptedBundle;
    const key = typeof secretKey === 'string' ? Buffer.from(secretKey, 'hex') : secretKey;

    // 1. Initialize Decipher with the same IV used during encryption
    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        key,
        Buffer.from(iv, 'hex')
    );

    // 2. Set the Authentication Tag to verify integrity before decrypting
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    // 3. Perform decryption
    let decrypted = decipher.update(content, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
}

module.exports = {
    encrypt,
    decrypt,
    deriveKey
};
