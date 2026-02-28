import { deriveKey, encrypt, decrypt, generateSalt, wipeBuffer } from './crypto';
import { getDb, insertAccount, getAllAccounts, AccountRow } from './db';
import crypto from 'crypto';

// In Node.js, we simulate an in-memory key storage per process.
// Since Next.js API routes might run in different contexts in development,
// we define a global to hold the state consistently.
const globalState: {
    masterKey: Buffer | null;
    salt: Buffer | null;
} = globalThis as any;

if (!globalState.masterKey) {
    globalState.masterKey = null;
    globalState.salt = generateSalt(); // Stored per session or DB in production
}

export type SafeError = string;

export async function unlockVault(password: string): Promise<boolean | SafeError> {
    try {
        const key = await deriveKey(password, globalState.salt!);
        globalState.masterKey = key;
        // ensure db is inited
        getDb();
        return true;
    } catch (err) {
        return 'Failed to unlock vault';
    }
}

export function lockVault(): boolean {
    if (globalState.masterKey) {
        wipeBuffer(globalState.masterKey);
        globalState.masterKey = null;
    }
    return true;
}

export function isVaultLocked(): boolean {
    return globalState.masterKey === null;
}

export interface AccountPayload {
    title: string;
    username: string;
    password_plain: string;
    notes_plain: string | null;
    services: string;
}

export interface AccountResponse {
    id: string;
    title: string;
    username: string;
    password_plain: string;
    notes_plain: string | null;
    services: string;
    updated_at: number;
}

export function addAccount(payload: AccountPayload): string | SafeError {
    const key = globalState.masterKey;
    if (!key) return 'Vault is locked';

    try {
        const pCrypto = encrypt(key, payload.password_plain);
        let nCrypto: ReturnType<typeof encrypt> | null = null;

        if (payload.notes_plain) {
            nCrypto = encrypt(key, payload.notes_plain);
        }

        const id = crypto.randomUUID();
        const timestamp = Math.floor(Date.now() / 1000);

        const row: AccountRow = {
            id,
            title: payload.title,
            username: payload.username,
            password_cipher: pCrypto.ciphertext,
            password_nonce: pCrypto.nonce,
            password_tag: pCrypto.tag,
            notes_cipher: nCrypto ? nCrypto.ciphertext : null,
            notes_nonce: nCrypto ? nCrypto.nonce : null,
            notes_tag: nCrypto ? nCrypto.tag : null,
            services: payload.services,
            updated_at: timestamp
        };

        insertAccount(row);
        return id;
    } catch (err) {
        return 'Operation failed';
    }
}

export function fetchDecryptedAccounts(): AccountResponse[] | SafeError {
    const key = globalState.masterKey;
    if (!key) return 'Vault is locked';

    try {
        const rows = getAllAccounts();
        const results: AccountResponse[] = [];

        for (const r of rows) {
            const pPlain = decrypt(key, r.password_cipher, r.password_nonce, r.password_tag);
            let nPlain = null;
            if (r.notes_cipher && r.notes_nonce && r.notes_tag) {
                try {
                    nPlain = decrypt(key, r.notes_cipher, r.notes_nonce, r.notes_tag);
                } catch {
                    nPlain = "[Decryption Failed]";
                }
            }

            results.push({
                id: r.id,
                title: r.title,
                username: r.username,
                password_plain: pPlain,
                notes_plain: nPlain,
                services: r.services,
                updated_at: r.updated_at
            });
        }

        return results;
    } catch (err) {
        return 'Decryption error';
    }
}
