# MultiClaw — System Architecture

## High-Level Overview

```
┌─────────────┐        ┌──────────────────────────────────────────┐
│  Telegram    │◄──────►│              MultiClaw Agent              │
│  (User)      │        │                                          │
└─────────────┘        │  ┌──────────┐    ┌──────────────────┐    │
                       │  │ Telegram  │───►│  Message Router   │    │
                       │  │   Bot     │    └────────┬─────────┘    │
                       │  └──────────┘             │               │
                       │       ▲                   ▼               │
                       │       │         ┌──────────────────┐      │
                       │       │         │   Agent Loop      │      │
                       │       │         │   (Orchestrator)  │      │
                       │       │         └────────┬─────────┘      │
                       │       │                  │                │
                       │       │      ┌───────────┼───────────┐    │
                       │       │      ▼           ▼           ▼    │
                       │       │  ┌────────┐ ┌────────┐ ┌───────┐ │
                       │       │  │ Skill  │ │  LLM   │ │ Input │ │
                       │       │  │ System │ │ Router │ │ Procs │ │
                       │       │  └────────┘ └────────┘ └───────┘ │
                       │       │                  │                │
                       │       │                  ▼                │
                       │       │         ┌──────────────┐          │
                       │       └─────────│    SQLite     │          │
                       │                 │   Database    │          │
                       │                 └──────────────┘          │
                       └──────────────────────────────────────────┘
```

## Component Details

### 1. Telegram Bot (`src/telegram/TelegramBot.ts`)
- Built with Telegraf framework
- Long-polling mode (no webhook server needed)
- Auth middleware rejects unauthorized users silently
- Registers handlers for text, document, voice, and audio messages

### 2. Message Router (`src/telegram/MessageRouter.ts`)
- Routes messages based on type (text, document, voice)
- Downloads files from Telegram API
- Delegates extraction to appropriate input handler
- Passes processed text to Agent Loop
- Splits long responses into Telegram-compatible chunks (≤4096 chars)

### 3. Agent Loop (`src/agent/AgentLoop.ts`)
- Central orchestrator — the "brain" of the system
- Pipeline: Input → Skill Match → Context Load → LLM Call → Store → Respond
- Manages conversation context via SQLite
- Logs all actions to audit table

### 4. LLM Router (`src/llm/LLMRouter.ts`)
- Supports multiple providers: Gemini, DeepSeek, OpenAI
- Configurable default via `DEFAULT_LLM_PROVIDER`
- Automatic fallback to any available provider
- All providers implement the `BaseLLM` abstract class

### 5. Skill System (`src/skills/`)
- Skills are folders under `skills/` with a `SKILL.md` file
- `SKILL.md` has YAML frontmatter (name, description, triggers) + markdown instructions
- `SkillLoader` scans and registers skills at startup
- `SkillRunner` matches user messages against skill triggers
- Matched skill instructions are injected as system prompt to the LLM

### 6. Input Processors (`src/input/`)
- **TextHandler**: Passthrough for plain text and Markdown
- **PDFHandler**: Extracts text from PDF using `pdf-parse`
- **ExcelHandler**: Converts spreadsheets to CSV text using `xlsx`
- **AudioHandler**: Transcribes audio via local Whisper CLI

### 7. Database (`src/database.ts`)
- SQLite via `better-sqlite3` (synchronous, zero-dependency)
- Tables: `conversations`, `skill_logs`, `audit_log`
- WAL mode for concurrent read performance

## Data Flow

```
User sends message on Telegram
       │
       ▼
TelegramBot (auth check)
       │
       ▼
MessageRouter (detect type: text / document / voice)
       │
       ├─► TextHandler (passthrough)
       ├─► PDFHandler (pdf-parse extraction)
       ├─► ExcelHandler (xlsx to CSV)
       └─► AudioHandler (Whisper transcription)
              │
              ▼
      Extracted text content
              │
              ▼
      AgentLoop.process()
       │
       ├─► SkillRunner.matchSkill() → skill found?
       │     ├─ YES → inject skill instructions as system prompt
       │     └─ NO  → use default system prompt
       │
       ├─► Load conversation history from SQLite
       │
       ├─► LLMRouter.chat() → send to active LLM provider
       │
       ├─► Store user message + AI response in SQLite
       │
       └─► Return response to MessageRouter
              │
              ▼
      MessageRouter sends reply via Telegram
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 22+ |
| Language | TypeScript 5.7+ (strict) |
| Bot Framework | Telegraf 4.x |
| Database | SQLite (better-sqlite3) |
| LLM: Gemini | @google/generative-ai |
| LLM: OpenAI/DeepSeek | openai SDK |
| PDF Parsing | pdf-parse |
| Excel Parsing | xlsx (SheetJS) |
| Audio Transcription | Whisper CLI (openai-whisper) |
| Dev Runner | tsx (TypeScript execute) |
