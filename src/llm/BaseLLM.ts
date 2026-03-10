export interface ChatMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
}

export abstract class BaseLLM {
    abstract readonly name: string;

    abstract chat(
        messages: ChatMessage[],
        systemPrompt?: string
    ): Promise<string>;

    abstract isConfigured(): boolean;
}
