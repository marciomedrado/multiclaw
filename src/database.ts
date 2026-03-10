import Database from 'better-sqlite3';
import { config } from './config.js';
import { logger } from './logger.js';

let db: Database.Database;

export function initDatabase(): Database.Database {
    db = new Database(config.dbPath);
    db.pragma('journal_mode = WAL');

    db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      skill_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS skill_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      skill_name TEXT NOT NULL,
      input_summary TEXT,
      output_summary TEXT,
      success INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

    logger.info('Database initialized', { path: config.dbPath });
    return db;
}

export function getDb(): Database.Database {
    if (!db) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return db;
}

// --- Conversation helpers ---

export interface ConversationMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

export function addConversationMessage(
    userId: number,
    role: ConversationMessage['role'],
    content: string,
    skillName?: string
): void {
    const stmt = getDb().prepare(
        'INSERT INTO conversations (user_id, role, content, skill_name) VALUES (?, ?, ?, ?)'
    );
    stmt.run(userId, role, content, skillName ?? null);
}

export function getConversationHistory(
    userId: number,
    limit = 20
): ConversationMessage[] {
    const stmt = getDb().prepare(
        'SELECT role, content FROM conversations WHERE user_id = ? ORDER BY id DESC LIMIT ?'
    );
    const rows = stmt.all(userId, limit) as ConversationMessage[];
    return rows.reverse();
}

export function clearConversationHistory(userId: number): void {
    getDb().prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
}

// --- Audit helpers ---

export function logAudit(
    action: string,
    details?: string,
    userId?: number
): void {
    getDb()
        .prepare(
            'INSERT INTO audit_log (user_id, action, details) VALUES (?, ?, ?)'
        )
        .run(userId ?? null, action, details ?? null);
}

// --- Skill log helpers ---

export function logSkillUsage(
    userId: number,
    skillName: string,
    inputSummary: string,
    outputSummary: string,
    success: boolean
): void {
    getDb()
        .prepare(
            'INSERT INTO skill_logs (user_id, skill_name, input_summary, output_summary, success) VALUES (?, ?, ?, ?, ?)'
        )
        .run(userId, skillName, inputSummary, outputSummary, success ? 1 : 0);
}
