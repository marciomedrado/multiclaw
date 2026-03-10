import {
    GoogleGenerativeAI,
    Content,
    Part,
} from '@google/generative-ai';
import { BaseLLM, ChatMessage } from './BaseLLM.js';
import { config } from '../config.js';
import { logger } from '../logger.js';

export class GeminiLLM extends BaseLLM {
    readonly name = 'gemini';
    private client: GoogleGenerativeAI | null = null;

    constructor() {
        super();
        if (config.geminiApiKey) {
            this.client = new GoogleGenerativeAI(config.geminiApiKey);
        }
    }

    isConfigured(): boolean {
        return this.client !== null;
    }

    async chat(messages: ChatMessage[], systemPrompt?: string): Promise<string> {
        if (!this.client) {
            throw new Error('Gemini API key not configured.');
        }

        const model = this.client.getGenerativeModel({
            model: 'gemini-2.0-flash',
            systemInstruction: systemPrompt,
        });

        const contents: Content[] = messages
            .filter((m) => m.role !== 'system')
            .map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content } as Part],
            }));

        logger.debug('Gemini request', { messageCount: contents.length });

        const result = await model.generateContent({ contents });
        const text = result.response.text();

        logger.debug('Gemini response', { length: text.length });
        return text;
    }
}
