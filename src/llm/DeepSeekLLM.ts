import OpenAI from 'openai';
import { BaseLLM, ChatMessage } from './BaseLLM.js';
import { config } from '../config.js';
import { logger } from '../logger.js';

export class DeepSeekLLM extends BaseLLM {
    readonly name = 'deepseek';
    private client: OpenAI | null = null;

    constructor() {
        super();
        if (config.deepseekApiKey) {
            this.client = new OpenAI({
                apiKey: config.deepseekApiKey,
                baseURL: 'https://api.deepseek.com',
            });
        }
    }

    isConfigured(): boolean {
        return this.client !== null;
    }

    async chat(messages: ChatMessage[], systemPrompt?: string): Promise<string> {
        if (!this.client) {
            throw new Error('DeepSeek API key not configured.');
        }

        const msgs: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

        if (systemPrompt) {
            msgs.push({ role: 'system', content: systemPrompt });
        }

        for (const m of messages) {
            msgs.push({ role: m.role, content: m.content });
        }

        logger.debug('DeepSeek request', { messageCount: msgs.length });

        const response = await this.client.chat.completions.create({
            model: 'deepseek-chat',
            messages: msgs,
        });

        const text = response.choices[0]?.message?.content ?? '';
        logger.debug('DeepSeek response', { length: text.length });
        return text;
    }
}
