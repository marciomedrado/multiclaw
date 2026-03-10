import { Telegraf, Context } from 'telegraf';
import { message } from 'telegraf/filters';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { logAudit } from '../database.js';
import { MessageRouter } from './MessageRouter.js';

export class TelegramBot {
    private bot: Telegraf;
    private messageRouter: MessageRouter;

    constructor(messageRouter: MessageRouter) {
        this.bot = new Telegraf(config.telegramBotToken);
        this.messageRouter = messageRouter;
        this.setupMiddleware();
        this.setupHandlers();
    }

    /**
     * Auth middleware — rejects messages from unauthorized users.
     */
    private setupMiddleware(): void {
        this.bot.use(async (ctx, next) => {
            const userId = ctx.from?.id;

            if (!userId) {
                logger.warn('Message with no user ID — ignoring.');
                return;
            }

            logger.info(`[INCOMING] User ID: ${userId}`);

            if (
                config.telegramAllowedUserIds.length > 0 &&
                !config.telegramAllowedUserIds.includes(userId)
            ) {
                logger.warn(`[BLOCKED] User ID: ${userId}`);
                logAudit('unauthorized_access', `User ID: ${userId}`, userId);
                return; // Silently ignore
            }

            logger.info(`[AUTHORIZED] User ID: ${userId}`);
            await next();
        });
    }

    private setupHandlers(): void {
        // /start command
        this.bot.start(async (ctx) => {
            await ctx.reply(
                '🤖 *MultiClaw Agent* iniciado\\!\n\n' +
                'Envie uma mensagem de texto, documento \\(PDF, Excel\\), ou áudio\\.\n' +
                'Use /help para listar comandos\\.\n' +
                'Use /skills para ver habilidades disponíveis\\.',
                { parse_mode: 'MarkdownV2' }
            );
        });

        // /help command
        this.bot.help(async (ctx) => {
            await ctx.reply(
                '📋 *Comandos disponíveis:*\n\n' +
                '/start \\- Iniciar o agente\n' +
                '/help \\- Mostrar esta ajuda\n' +
                '/skills \\- Listar habilidades disponíveis\n' +
                '/clear \\- Limpar histórico de conversa\n' +
                '/model \\- Ver ou trocar modelo LLM\n\n' +
                '💡 Você também pode enviar documentos \\(PDF, Excel\\) e áudio\\!',
                { parse_mode: 'MarkdownV2' }
            );
        });

        // /skills command
        this.bot.command('skills', async (ctx) => {
            await this.messageRouter.handleSkillsCommand(ctx);
        });

        // /clear command
        this.bot.command('clear', async (ctx) => {
            await this.messageRouter.handleClearCommand(ctx);
        });

        // /model command
        this.bot.command('model', async (ctx) => {
            await this.messageRouter.handleModelCommand(ctx);
        });

        // Text messages
        this.bot.on(message('text'), async (ctx) => {
            await this.messageRouter.handleTextMessage(ctx);
        });

        // Documents (PDF, Excel, etc.)
        this.bot.on(message('document'), async (ctx) => {
            await this.messageRouter.handleDocumentMessage(ctx);
        });

        // Voice messages
        this.bot.on(message('voice'), async (ctx) => {
            await this.messageRouter.handleVoiceMessage(ctx);
        });

        // Audio files
        this.bot.on(message('audio'), async (ctx) => {
            await this.messageRouter.handleVoiceMessage(ctx);
        });

        // Error handler
        this.bot.catch((err, ctx) => {
            logger.error('Telegraf error', { error: err, updateType: ctx.updateType });
        });
    }

    async start(): Promise<void> {
        logger.info('🤖 MultiClaw Telegram Bot starting...');
        await this.bot.launch();
        logger.info('✅ MultiClaw Telegram Bot is running. Waiting for messages...');

        // Graceful shutdown
        const shutdown = () => {
            logger.info('Shutting down MultiClaw Bot...');
            this.bot.stop('SIGTERM');
        };
        process.once('SIGINT', shutdown);
        process.once('SIGTERM', shutdown);
    }
}
