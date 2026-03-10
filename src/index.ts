import { config } from './config.js';
import { logger } from './logger.js';
import { initDatabase } from './database.js';
import { LLMRouter } from './llm/LLMRouter.js';
import { SkillLoader } from './skills/SkillLoader.js';
import { AgentLoop } from './agent/AgentLoop.js';
import { MessageRouter } from './telegram/MessageRouter.js';
import { TelegramBot } from './telegram/TelegramBot.js';

async function main(): Promise<void> {
    console.log(`
  ╔══════════════════════════════════════╗
  ║       🤖 MultiClaw Agent v1.0       ║
  ║   Personal AI Agent via Telegram    ║
  ╚══════════════════════════════════════╝
  `);

    // Set log level
    logger.setLevel(config.logLevel);

    // 1. Initialize database
    logger.info('Initializing database...');
    initDatabase();

    // 2. Initialize LLM router
    logger.info('Initializing LLM providers...');
    const llmRouter = new LLMRouter();

    // 3. Load skills
    logger.info('Loading skills...');
    const skillLoader = new SkillLoader();
    skillLoader.load(config.skillsDir);

    // 4. Create agent loop
    const agentLoop = new AgentLoop(llmRouter, skillLoader);

    // 5. Create message router
    const messageRouter = new MessageRouter(agentLoop);

    // 6. Start Telegram bot
    const bot = new TelegramBot(messageRouter);
    await bot.start();
}

main().catch((err) => {
    console.error('❌ Fatal error starting MultiClaw:', err);
    process.exit(1);
});
