# 🤖 MultiClaw

**Personal AI agent running locally via Telegram** — with configurable LLMs, modular skills, and document/audio processing.

## Features

- 💬 **Telegram Bot** — Interact via text, documents, and voice messages
- 🧠 **Multi-LLM Support** — Google Gemini, DeepSeek, OpenAI (configurable)
- 🔧 **Skills System** — Extensible specialist modules for specific tasks
- 📄 **Document Processing** — PDF, Excel/CSV, Markdown extraction
- 🎙️ **Audio Transcription** — Local Whisper-based voice-to-text
- 🗄️ **SQLite Database** — Conversation history, skill logs, audit trail
- 🔒 **Access Control** — Only authorized Telegram users can interact

## Quick Start

### Prerequisites

- Node.js 18+ (recommended: 22)
- npm 9+
- A Telegram bot token (from [@BotFather](https://t.me/BotFather))
- At least one LLM API key (Gemini, DeepSeek, or OpenAI)
- *(Optional)* Whisper for audio transcription: `pip install openai-whisper`

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/marciomedrado/multiclaw.git
   cd multiclaw
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your tokens and API keys
   ```

4. **Get your Telegram user ID:**
   - Message [@userinfobot](https://t.me/userinfobot) on Telegram
   - Copy your user ID to `TELEGRAM_ALLOWED_USER_IDS` in `.env`

5. **Run:**
   ```bash
   npm run dev
   ```

## Commands

| Command | Description |
|---------|------------|
| `/start` | Start the bot and see welcome message |
| `/help` | List available commands |
| `/skills` | Show loaded skills |
| `/clear` | Clear conversation history |
| `/model` | View current LLM provider |

## Supported Inputs

| Type | How to Send |
|------|------------|
| Text | Type a regular message |
| PDF | Attach a `.pdf` file |
| Excel | Attach `.xlsx`, `.xls`, or `.csv` file |
| Voice | Send a voice message |
| Audio | Attach an audio file |

## Skills

Skills are modular extensions in the `skills/` directory. Each skill has a `SKILL.md` with instructions. Included skills:

- **Legal Document Explain** — Analyze contracts and legal text
- **YouTube Title Evaluator** — Rate and improve video titles
- **Privacy Policy Summarizer** — Summarize privacy policies

See [docs/skill_user.md](docs/skill_user.md) for the full skill creation guide.

## Project Structure

```
MultiClaw/
├── src/
│   ├── index.ts              # Entry point
│   ├── config.ts             # Environment config
│   ├── database.ts           # SQLite setup and helpers
│   ├── logger.ts             # Structured logging
│   ├── agent/
│   │   └── AgentLoop.ts      # Main processing pipeline
│   ├── llm/
│   │   ├── BaseLLM.ts        # Abstract LLM interface
│   │   ├── GeminiLLM.ts      # Google Gemini
│   │   ├── DeepSeekLLM.ts    # DeepSeek
│   │   ├── OpenAILLM.ts      # OpenAI GPT
│   │   └── LLMRouter.ts      # Provider selection
│   ├── skills/
│   │   ├── SkillLoader.ts    # Skill discovery & parsing
│   │   └── SkillRunner.ts    # Skill execution
│   ├── input/
│   │   ├── TextHandler.ts    # Text/Markdown
│   │   ├── PDFHandler.ts     # PDF extraction
│   │   ├── ExcelHandler.ts   # Excel/CSV parsing
│   │   └── AudioHandler.ts   # Whisper transcription
│   └── telegram/
│       ├── TelegramBot.ts    # Bot setup & auth
│       └── MessageRouter.ts  # Message type routing
├── skills/                    # Skill modules
│   ├── legal-document-explain/
│   ├── youtube-title-evaluator/
│   └── privacy-policy-summarizer/
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── agents_loop.md
│   └── skill_user.md
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Documentation

- [PRD](docs/PRD.md) — Product Requirements
- [Architecture](docs/ARCHITECTURE.md) — System Design
- [Agent Loop](docs/agents_loop.md) — Processing Pipeline
- [Skill Guide](docs/skill_user.md) — Creating Custom Skills

## License

MIT
