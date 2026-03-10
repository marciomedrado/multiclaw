import { Context } from 'telegraf';
import { Message } from 'telegraf/types';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { AgentLoop } from '../agent/AgentLoop.js';
import { TextHandler } from '../input/TextHandler.js';
import { PDFHandler } from '../input/PDFHandler.js';
import { ExcelHandler } from '../input/ExcelHandler.js';
import { AudioHandler } from '../input/AudioHandler.js';
import {
    clearConversationHistory,
    logAudit,
} from '../database.js';

export class MessageRouter {
    private textHandler = new TextHandler();
    private pdfHandler = new PDFHandler();
    private excelHandler = new ExcelHandler();
    private audioHandler = new AudioHandler();

    constructor(private agentLoop: AgentLoop) { }

    // ─── Commands ─────────────────────────────────────────────

    async handleSkillsCommand(ctx: Context): Promise<void> {
        const skills = this.agentLoop.listSkills();
        if (skills.length === 0) {
            await ctx.reply('Nenhuma skill carregada. Adicione skills na pasta `skills/`.');
            return;
        }

        const list = skills
            .map((s) => `🔹 *${this.escMd(s.name)}*\n   ${this.escMd(s.description)}`)
            .join('\n\n');

        await ctx.reply(`🧠 *Skills disponíveis:*\n\n${list}`, {
            parse_mode: 'MarkdownV2',
        });
        logger.info(`[SUCCESS] Response sent to User ID: ${ctx.from?.id}`);
    }

    async handleClearCommand(ctx: Context): Promise<void> {
        const userId = ctx.from?.id;
        if (!userId) return;
        clearConversationHistory(userId);
        logAudit('clear_history', `User ${userId} cleared conversation`, userId);
        await ctx.reply('🗑️ Histórico de conversa limpo.');
        logger.info(`[SUCCESS] Response sent to User ID: ${userId}`);
    }

    async handleModelCommand(ctx: Context): Promise<void> {
        const info = this.agentLoop.getModelInfo();
        await ctx.reply(
            `🧠 *Modelo ativo:* ${this.escMd(info.current)}\n` +
            `📋 *Disponíveis:* ${info.available.map(this.escMd).join(', ')}`,
            { parse_mode: 'MarkdownV2' }
        );
        logger.info(`[SUCCESS] Response sent to User ID: ${ctx.from?.id}`);
    }

    // ─── Message Handlers ─────────────────────────────────────

    async handleTextMessage(ctx: Context): Promise<void> {
        const msg = ctx.message as Message.TextMessage;
        const userId = ctx.from?.id;
        if (!userId || !msg.text) return;

        await ctx.sendChatAction('typing');

        try {
            const response = await this.agentLoop.process(userId, msg.text);
            await this.sendLongMessage(ctx, response);
        } catch (err) {
            logger.error('Text message processing failed', err);
            await ctx.reply('❌ Ocorreu um erro ao processar sua mensagem.');
        }
    }

    async handleDocumentMessage(ctx: Context): Promise<void> {
        const msg = ctx.message as Message.DocumentMessage;
        const userId = ctx.from?.id;
        if (!userId || !msg.document) return;

        await ctx.sendChatAction('typing');

        try {
            const file = await ctx.telegram.getFile(msg.document.file_id);
            const fileUrl = `https://api.telegram.org/file/bot${config.telegramBotToken}/${file.file_path}`;
            const response = await fetch(fileUrl);
            const buffer = Buffer.from(await response.arrayBuffer());

            const mimeType = msg.document.mime_type ?? '';
            const fileName = msg.document.file_name ?? '';
            let extractedText: string;

            if (this.pdfHandler.canHandle(mimeType)) {
                extractedText = await this.pdfHandler.extract(buffer);
            } else if (this.excelHandler.canHandle(mimeType, fileName)) {
                extractedText = await this.excelHandler.extract(buffer, fileName);
            } else if (this.textHandler.canHandle(mimeType)) {
                extractedText = await this.textHandler.extract(buffer);
            } else {
                await ctx.reply(
                    `⚠️ Formato não suportado: ${mimeType || 'desconhecido'}. ` +
                    'Envie PDF, Excel, CSV, ou arquivo de texto.'
                );
                return;
            }

            const caption = msg.caption ?? '';
            const userMessage =
                `[Documento recebido: "${fileName}"]\n\n` +
                (caption ? `Instrução do usuário: ${caption}\n\n` : '') +
                `Conteúdo do documento:\n${extractedText}`;

            const aiResponse = await this.agentLoop.process(userId, userMessage);
            await this.sendLongMessage(ctx, aiResponse);
        } catch (err) {
            logger.error('Document processing failed', err);
            await ctx.reply('❌ Falha ao processar o documento.');
        }
    }

    async handleVoiceMessage(ctx: Context): Promise<void> {
        const msg = ctx.message as Message.VoiceMessage | Message.AudioMessage;
        const userId = ctx.from?.id;
        if (!userId) return;

        await ctx.sendChatAction('typing');

        try {
            const fileId =
                'voice' in msg ? msg.voice.file_id : (msg as Message.AudioMessage).audio.file_id;

            const file = await ctx.telegram.getFile(fileId);
            const fileUrl = `https://api.telegram.org/file/bot${config.telegramBotToken}/${file.file_path}`;
            const response = await fetch(fileUrl);
            const buffer = Buffer.from(await response.arrayBuffer());

            const ext = file.file_path?.split('.').pop() ?? 'ogg';

            await ctx.reply('🎙️ Transcrevendo áudio...');
            const transcription = await this.audioHandler.transcribe(buffer, ext);

            if (!transcription) {
                await ctx.reply('⚠️ Não foi possível transcrever o áudio.');
                return;
            }

            await ctx.reply(`📝 *Transcrição:*\n${this.escMd(transcription)}`, {
                parse_mode: 'MarkdownV2',
            });

            const aiResponse = await this.agentLoop.process(userId, transcription);
            await this.sendLongMessage(ctx, aiResponse);
        } catch (err) {
            logger.error('Voice message processing failed', err);
            await ctx.reply('❌ Falha ao processar o áudio. Verifique se o Whisper está instalado.');
        }
    }

    // ─── Helpers ──────────────────────────────────────────────

    /**
     * Sends long messages split into chunks (Telegram limit: 4096 chars).
     */
    private async sendLongMessage(
        ctx: Context,
        text: string,
        chunkSize = 4000
    ): Promise<void> {
        if (text.length <= chunkSize) {
            await ctx.reply(text);
            return;
        }

        const chunks: string[] = [];
        let remaining = text;
        while (remaining.length > 0) {
            if (remaining.length <= chunkSize) {
                chunks.push(remaining);
                break;
            }
            // Try to split at a newline
            let splitIdx = remaining.lastIndexOf('\n', chunkSize);
            if (splitIdx < chunkSize / 2) splitIdx = chunkSize;
            chunks.push(remaining.substring(0, splitIdx));
            remaining = remaining.substring(splitIdx).trimStart();
        }

        for (const chunk of chunks) {
            await ctx.reply(chunk);
        }
        logger.info(`[SUCCESS] Response sent to User ID: ${ctx.from?.id}`);
    }

    /**
     * Escape special MarkdownV2 characters.
     */
    private escMd(text: string): string {
        return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
    }
}
