import { LLMRouter } from '../llm/LLMRouter.js';
import { SkillLoader, SkillDefinition } from '../skills/SkillLoader.js';
import { SkillRunner } from '../skills/SkillRunner.js';
import { ChatMessage } from '../llm/BaseLLM.js';
import {
    addConversationMessage,
    getConversationHistory,
    logAudit,
} from '../database.js';
import { logger } from '../logger.js';

const SYSTEM_PROMPT = `You are MultiClaw, a personal AI assistant operating locally via Telegram.
You are helpful, concise, and friendly. You respond in the same language the user writes in.
If the user writes in Portuguese, respond in Portuguese. If in English, respond in English.
Be direct and practical. When you don't know something, say so honestly.`;

export class AgentLoop {
    private skillRunner: SkillRunner;

    constructor(
        private llmRouter: LLMRouter,
        private skillLoader: SkillLoader
    ) {
        this.skillRunner = new SkillRunner(skillLoader, llmRouter);
    }

    /**
     * Main processing pipeline:
     * 1. Check for skill match
     * 2. Load conversation history
     * 3. Send to LLM (with skill instructions if matched)
     * 4. Store conversation turn
     * 5. Return response
     */
    async process(userId: number, userMessage: string): Promise<string> {
        logger.info('Processing message', {
            userId,
            length: userMessage.length,
        });

        logAudit('message_received', userMessage.substring(0, 200), userId);

        // 1. Try to match a skill
        const matchedSkill = this.skillRunner.matchSkill(userMessage);

        if (matchedSkill) {
            logger.info(`Skill matched: ${matchedSkill.name}`);
        }

        // 2. Load conversation history
        const history = getConversationHistory(userId, 20);

        // 3. Generate response
        let response: string;

        if (matchedSkill) {
            response = await this.skillRunner.execute(
                matchedSkill,
                userMessage,
                history,
                userId
            );
        } else {
            const messages: ChatMessage[] = [
                ...history,
                { role: 'user', content: userMessage },
            ];

            response = await this.llmRouter.chat(messages, SYSTEM_PROMPT);
        }

        // 4. Store conversation turn
        addConversationMessage(userId, 'user', userMessage, matchedSkill?.name);
        addConversationMessage(
            userId,
            'assistant',
            response,
            matchedSkill?.name
        );

        logAudit('message_sent', response.substring(0, 200), userId);

        return response;
    }

    listSkills(): SkillDefinition[] {
        return this.skillLoader.getAll();
    }

    getModelInfo(): { current: string; available: string[] } {
        return {
            current: this.llmRouter.getDefaultProviderName(),
            available: this.llmRouter.listProviders(),
        };
    }
}
