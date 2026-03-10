type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};

class Logger {
    private minLevel: LogLevel = 'info';

    setLevel(level: LogLevel): void {
        this.minLevel = level;
    }

    private shouldLog(level: LogLevel): boolean {
        return LEVEL_ORDER[level] >= LEVEL_ORDER[this.minLevel];
    }

    private format(level: LogLevel, message: string, data?: unknown): string {
        const ts = new Date().toISOString();
        const base = `[${ts}] [${level.toUpperCase()}] ${message}`;
        if (data !== undefined) {
            return `${base} ${JSON.stringify(data)}`;
        }
        return base;
    }

    debug(message: string, data?: unknown): void {
        if (this.shouldLog('debug')) {
            console.debug(this.format('debug', message, data));
        }
    }

    info(message: string, data?: unknown): void {
        if (this.shouldLog('info')) {
            console.log(this.format('info', message, data));
        }
    }

    warn(message: string, data?: unknown): void {
        if (this.shouldLog('warn')) {
            console.warn(this.format('warn', message, data));
        }
    }

    error(message: string, data?: unknown): void {
        if (this.shouldLog('error')) {
            console.error(this.format('error', message, data));
        }
    }
}

export const logger = new Logger();
