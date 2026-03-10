import { SkillDefinition, SkillLoader } from './SkillLoader.js';
import { LLMRouter } from '../llm/LLMRouter.js';
import { ChatMessage } from '../llm/BaseLLM.js';
import { logSkillUsage } from '../database.js';
import { logger } from '../logger.js';

export class SkillRunner {
    constructor(
        private skillLoader: SkillLoader,
        private llmRouter: LLMRouter
    ) { }

    /**
     * Tries to match the user's message to a skill.
     * Returns the matched skill or undefined.
     */
    matchSkill(userMessage: string): SkillDefinition | undefined {
        return this.skillLoader.findByTrigger(userMessage);
    }

    /**
     * Executes a skill by injecting its instructions as a system prompt
     * alongside the user's message and conversation history.
     */
    async execute(
        skill: SkillDefinition,
        userMessage: string,
        conversationHistory: ChatMessage[],
        userId: number
    ): Promise<string> {
        logger.info(`Executing skill: ${skill.name}`, { userId });

        const systemPrompt = [
            `You are the MultiClaw AI agent executing the skill "${skill.name}".`,
            `Skill description: ${skill.description}`,
            '',
            '--- SKILL INSTRUCTIONS ---',
            skill.instructions,
            '--- END SKILL INSTRUCTIONS ---',
            '',
            'Follow the skill instructions above to process the user\'s request.',
            'Respond in the same language the user is using.',
        ].join('\n');

        try {
            const messages: ChatMessage[] = [
                ...conversationHistory,
                { role: 'user', content: userMessage },
            ];

            const response = await this.llmRouter.chat(messages, systemPrompt);

            logSkillUsage(
                userId,
                skill.name,
                userMessage.substring(0, 200),
                response.substring(0, 200),
                true
            );

            return response;
        } catch (err) {
            const errorMsg = err instanceof Error ? err.message : String(err);
            logger.error(`Skill execution failed: ${skill.name}`, err);

            logSkillUsage(
                userId,
                skill.name,
                userMessage.substring(0, 200),
                `ERROR: ${errorMsg}`,
                false
            );

            return `❌ Skill "${skill.name}" encountered an error: ${errorMsg}`;
        }
    }
}
