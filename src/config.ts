import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';

function env(key: string, fallback?: string): string {
    const value = process.env[key] ?? fallback;
    if (value === undefined) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
}

function envOptional(key: string): string | undefined {
    return process.env[key];
}

export const config = {
    // Telegram
    telegramBotToken: env('TELEGRAM_BOT_TOKEN'),
    telegramAllowedUserIds: env('TELEGRAM_ALLOWED_USER_IDS', '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
        .map(Number),

    // LLM Providers
    defaultLLMProvider: env('DEFAULT_LLM_PROVIDER', 'gemini') as
        | 'gemini'
        | 'deepseek'
        | 'openai',
    geminiApiKey: envOptional('GEMINI_API_KEY'),
    deepseekApiKey: envOptional('DEEPSEEK_API_KEY'),
    openaiApiKey: envOptional('OPENAI_API_KEY'),

    // Data
    dataDir: env('DATA_DIR', './data'),
    sqliteDb: env('SQLITE_DB', 'multiclaw.db'),

    // Audio
    whisperExecutable: env('WHISPER_EXECUTABLE', 'whisper'),
    whisperModel: env('WHISPER_MODEL', 'base'),

    // Logging
    logLevel: env('LOG_LEVEL', 'info') as 'debug' | 'info' | 'warn' | 'error',

    // Derived
    get dbPath(): string {
        return path.join(this.dataDir, this.sqliteDb);
    },

    get skillsDir(): string {
        return path.resolve('skills');
    },
} as const;

// Ensure data directory exists
fs.mkdirSync(config.dataDir, { recursive: true });
