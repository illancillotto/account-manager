import * as fc from 'fast-check';
import { encrypt, decrypt, deriveKey, generateSalt } from '../src/lib/crypto';
import crypto from 'crypto';

describe('Cryptography Property Tests', () => {
    let masterKey: Buffer;

    beforeAll(async () => {
        masterKey = await deriveKey('test-strong-password', generateSalt());
    });

    it('should encrypt and decrypt back to original text consistently', () => {
        // fast-check property: for any valid string, decrypt(encrypt(x)) === x
        fc.assert(
            fc.property(fc.string(), (plaintext) => {
                const { ciphertext, nonce, tag } = encrypt(masterKey, plaintext);
                const decrypted = decrypt(masterKey, ciphertext, nonce, tag);
                return plaintext === decrypted;
            })
        );
    });

    it('should generate unique 96-bit nonces randomly', () => {
        // Note: Due to probabilistic nature we can't 'prove' uniqueness directly with fast-check easily
        // without maintaining state, but we ensure length and format correctness.
        fc.assert(
            fc.property(fc.string(), (plaintext) => {
                const res1 = encrypt(masterKey, plaintext);
                const res2 = encrypt(masterKey, plaintext);
                // Extremely low probability of collision
                return !res1.nonce.equals(res2.nonce) && res1.nonce.length === 12; // 96-bits
            })
        );
    });

    it('should fail decryption if ciphertext is tampered with', () => {
        fc.assert(
            fc.property(fc.string({ minLength: 10 }), (plaintext) => {
                const { ciphertext, nonce, tag } = encrypt(masterKey, plaintext);

                // Tamper with random byte
                const copy = Buffer.from(ciphertext);
                if (copy.length > 0) {
                    copy[Math.floor(Math.random() * copy.length)] ^= 1; // flip a bit
                }

                return fc.pre(copy.length > 0) || (() => {
                    try {
                        decrypt(masterKey, copy, nonce, tag);
                        return false;
                    } catch (e) {
                        return true; // expected to throw Authentication Failed
                    }
                })();
            })
        );
    });
});
