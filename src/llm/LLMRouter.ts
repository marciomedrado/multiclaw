import { BaseLLM, ChatMessage } from './BaseLLM.js';
import { GeminiLLM } from './GeminiLLM.js';
import { DeepSeekLLM } from './DeepSeekLLM.js';
import { OpenAILLM } from './OpenAILLM.js';
import { config } from '../config.js';
import { logger } from '../logger.js';

export class LLMRouter {
    private providers: Map<string, BaseLLM> = new Map();
    private defaultProvider: string;

    constructor() {
        const gemini = new GeminiLLM();
        const deepseek = new DeepSeekLLM();
        const openai = new OpenAILLM();

        if (gemini.isConfigured()) this.providers.set('gemini', gemini);
        if (deepseek.isConfigured()) this.providers.set('deepseek', deepseek);
        if (openai.isConfigured()) this.providers.set('openai', openai);

        if (this.providers.size === 0) {
            throw new Error(
                'No LLM provider is configured. Set at least one API key in .env'
            );
        }

        // Use configured default, or fall back to the first available
        if (this.providers.has(config.defaultLLMProvider)) {
            this.defaultProvider = config.defaultLLMProvider;
        } else {
            this.defaultProvider = this.providers.keys().next().value!;
            logger.warn(
                `Default LLM provider "${config.defaultLLMProvider}" not configured. Falling back to "${this.defaultProvider}".`
            );
        }

        logger.info(`LLM Router initialized`, {
            providers: [...this.providers.keys()],
            default: this.defaultProvider,
        });
    }

    getProvider(name?: string): BaseLLM {
        const key = name ?? this.defaultProvider;
        const provider = this.providers.get(key);
        if (!provider) {
            throw new Error(`LLM provider "${key}" is not available.`);
        }
        return provider;
    }

    async chat(
        messages: ChatMessage[],
        systemPrompt?: string,
        providerName?: string
    ): Promise<string> {
        const provider = this.getProvider(providerName);
        logger.info(`Using LLM: ${provider.name}`);
        return provider.chat(messages, systemPrompt);
    }

    listProviders(): string[] {
        return [...this.providers.keys()];
    }

    getDefaultProviderName(): string {
        return this.defaultProvider;
    }
}
