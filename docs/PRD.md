# MultiClaw — Product Requirements Document (PRD)

## 1. Overview

**MultiClaw** is a personal AI agent that operates 100% locally on the user's computer. It receives commands and files via a Telegram bot and processes them using configurable Large Language Models (LLMs). The system is modular, secure, and extensible through a skills framework.

## 2. Goals

- Provide a personal AI assistant accessible via Telegram
- Support multiple LLM providers (Google Gemini, DeepSeek, OpenAI)
- Accept diverse input types: text, PDF, Excel, audio
- Enable specialization through modular skills
- Run entirely locally — no cloud hosting required
- Maintain conversation history and audit logs

## 3. User Stories

### US-01: Text Interaction
> As a user, I want to send text messages to my bot on Telegram and receive intelligent AI responses so I can get help with various tasks.

### US-02: Document Analysis
> As a user, I want to send PDF documents and Excel files to the bot so it can extract and analyze the content for me.

### US-03: Voice Input
> As a user, I want to send voice messages and have them automatically transcribed and processed by the AI.

### US-04: Specialized Skills
> As a user, I want the bot to detect when I need a specialized task (e.g., legal document analysis) and automatically use the appropriate skill.

### US-05: Access Control
> As a user, I want only my Telegram account to be able to interact with the bot, so my API keys and data remain secure.

### US-06: LLM Choice
> As a user, I want to configure which LLM provider to use (Gemini, DeepSeek, or OpenAI) through environment variables.

## 4. Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Telegram bot receives text, document, and audio messages | Must |
| FR-02 | Auth guard restricts access to allowed user IDs | Must |
| FR-03 | PDF text extraction via pdf-parse | Must |
| FR-04 | Excel/CSV parsing via xlsx library | Must |
| FR-05 | Audio transcription via local Whisper CLI | Should |
| FR-06 | Configurable LLM provider (Gemini, DeepSeek, OpenAI) | Must |
| FR-07 | Automatic LLM fallback if default is unavailable | Should |
| FR-08 | Skills loaded on-demand from `skills/` directory | Must |
| FR-09 | Conversation history stored in SQLite | Must |
| FR-10 | Audit log of all actions stored in SQLite | Must |
| FR-11 | Commands: /start, /help, /skills, /clear, /model | Must |

## 5. Non-Functional Requirements

| ID | Requirement |
|----|-------------|
| NFR-01 | Runs locally on Node.js (no cloud deployment required) |
| NFR-02 | TypeScript with strict mode for type safety |
| NFR-03 | SQLite for lightweight, zero-dependency persistence |
| NFR-04 | Environment-based configuration (no hardcoded secrets) |
| NFR-05 | Graceful shutdown on SIGINT/SIGTERM |

## 6. Out of Scope (v1.0)

- Multi-user mode with individual settings per user
- Web UI or dashboard
- Image generation capabilities
- Streaming responses via Telegram
- Self-updating or auto-deployment
