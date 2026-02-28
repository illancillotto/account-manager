import crypto from 'crypto';
import * as argon2 from 'argon2';

const NONCE_LEN = 12; // 96 bits
const TAG_LEN = 16;   // 128 bits
const ALGORITHM = 'aes-256-gcm';

export async function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    // Argon2id with OWASP recommended high-end params (equivalent to 128MB, 3 iter, 4 lanes)
    const hash = await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 131072, // 128 MB
        timeCost: 3,
        parallelism: 4,
        hashLength: 32,
        salt,
        raw: true, // We need the raw buffer for the AES key
    });
    return hash;
}

export function generateSalt(): Buffer {
    return crypto.randomBytes(16);
}

export function encrypt(key: Buffer, plaintext: string): { ciphertext: Buffer; nonce: Buffer; tag: Buffer } {
    const nonce = crypto.randomBytes(NONCE_LEN);
    const cipher = crypto.createCipheriv(ALGORITHM, key, nonce);

    let ciphertext = cipher.update(plaintext, 'utf8');
    ciphertext = Buffer.concat([ciphertext, cipher.final()]);
    const tag = cipher.getAuthTag();

    return { ciphertext, nonce, tag };
}

export function decrypt(key: Buffer, ciphertext: Buffer, nonce: Buffer, tag: Buffer): string {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce);
    decipher.setAuthTag(tag);

    let plaintext = decipher.update(ciphertext, undefined, 'utf8');
    plaintext += decipher.final('utf8');

    return plaintext;
}

// Memory 'zeroization' best effort in Node.js
export function wipeBuffer(buf: Buffer | null) {
    if (buf) {
        crypto.randomFillSync(buf); // Overwrite with randomness
    }
}
