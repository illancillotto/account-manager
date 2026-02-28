import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Defines the schema
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    username TEXT NOT NULL,
    password_cipher BLOB NOT NULL,
    password_nonce BLOB NOT NULL,
    password_tag BLOB NOT NULL,
    notes_cipher BLOB,
    notes_nonce BLOB,
    notes_tag BLOB,
    services TEXT,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`;

export interface AccountRow {
    id: string;
    title: string;
    username: string;
    password_cipher: Buffer;
    password_nonce: Buffer;
    password_tag: Buffer;
    notes_cipher: Buffer | null;
    notes_nonce: Buffer | null;
    notes_tag: Buffer | null;
    services: string;
    updated_at: number;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
    if (dbInstance) return dbInstance;

    // Store inside the project path simulating a local app install
    const dbDir = path.join(process.cwd(), '.data');
    if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
    }

    const dbPath = path.join(dbDir, 'vault.db');
    const db = new Database(dbPath);

    // WAL mode for better concurrency and reliability, normal sync for speed
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');

    db.exec(SCHEMA);

    dbInstance = db;
    return dbInstance;
}

export function insertAccount(account: AccountRow) {
    const db = getDb();
    const stmt = db.prepare(`
    INSERT INTO accounts (
      id, title, username, 
      password_cipher, password_nonce, password_tag,
      notes_cipher, notes_nonce, notes_tag,
      services, updated_at
    ) VALUES (
      @id, @title, @username,
      @password_cipher, @password_nonce, @password_tag,
      @notes_cipher, @notes_nonce, @notes_tag,
      @services, @updated_at
    )
  `);
    stmt.run(account);
}

export function getAllAccounts(): AccountRow[] {
    const db = getDb();
    const stmt = db.prepare(`SELECT * FROM accounts ORDER BY title ASC`);
    return stmt.all() as AccountRow[];
}
