import OpenAI from 'openai';
import { BaseLLM, ChatMessage } from './BaseLLM.js';
import { config } from '../config.js';
import { logger } from '../logger.js';

export class OpenAILLM extends BaseLLM {
    readonly name = 'openai';
    private client: OpenAI | null = null;

    constructor() {
        super();
        if (config.openaiApiKey) {
            this.client = new OpenAI({
                apiKey: config.openaiApiKey,
            });
        }
    }

    isConfigured(): boolean {
        return this.client !== null;
    }

    async chat(messages: ChatMessage[], systemPrompt?: string): Promise<string> {
        if (!this.client) {
            throw new Error('OpenAI API key not configured.');
        }

        const msgs: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

        if (systemPrompt) {
            msgs.push({ role: 'system', content: systemPrompt });
        }

        for (const m of messages) {
            msgs.push({ role: m.role, content: m.content });
        }

        logger.debug('OpenAI request', { messageCount: msgs.length });

        const response = await this.client.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: msgs,
        });

        const text = response.choices[0]?.message?.content ?? '';
        logger.debug('OpenAI response', { length: text.length });
        return text;
    }
}
