# MultiClaw — Agent Loop Specification

## Overview

The Agent Loop is the core processing pipeline of MultiClaw. It receives processed user input and orchestrates the flow through skill matching, conversation context management, LLM invocation, and response storage.

## Pipeline Stages

### Stage 1: Receive Input
The Agent Loop receives a `userId` and `userMessage` (already extracted text) from the Message Router.

```
Input: { userId: number, userMessage: string }
```

### Stage 2: Skill Matching
The `SkillRunner` scans the user message against all loaded skill triggers:

```
for each skill in loadedSkills:
    for each trigger in skill.triggers:
        if userMessage.toLowerCase().includes(trigger):
            return skill  // First match wins
return null  // No skill matched
```

If a skill is matched, its `SKILL.md` instructions will be injected as the system prompt for the LLM call.

### Stage 3: Load Conversation Context
Retrieve the last N messages (default: 20) from the SQLite `conversations` table for this user:

```sql
SELECT role, content
FROM conversations
WHERE user_id = ?
ORDER BY id DESC
LIMIT 20
```

Messages are reversed to chronological order before being sent to the LLM.

### Stage 4: LLM Invocation
Construct the LLM request:

- **System prompt**: Skill instructions (if matched) OR default MultiClaw personality prompt
- **Messages**: Conversation history + current user message
- **Provider**: Selected via `LLMRouter` based on `DEFAULT_LLM_PROVIDER`

```typescript
const response = await llmRouter.chat(messages, systemPrompt);
```

### Stage 5: Store Conversation Turn
Save both the user message and assistant response to SQLite:

```sql
INSERT INTO conversations (user_id, role, content, skill_name) VALUES (?, 'user', ?, ?);
INSERT INTO conversations (user_id, role, content, skill_name) VALUES (?, 'assistant', ?, ?);
```

### Stage 6: Audit & Return
Log the action to the audit table and return the response string to the Message Router, which sends it back to the user via Telegram.

## Error Handling

- If the LLM call fails, the Agent Loop returns a user-friendly error message
- Skill execution failures are logged with `success = 0` in `skill_logs`
- All errors are logged via the structured `logger`

## Sequence Diagram

```
User ──► TelegramBot ──► MessageRouter ──► AgentLoop
                                              │
                                   ┌──────────┼──────────┐
                                   │          │          │
                                   ▼          ▼          ▼
                              SkillMatch   LoadCtx    LLMCall
                                   │          │          │
                                   └──────────┼──────────┘
                                              │
                                              ▼
                                        Store in DB
                                              │
                                              ▼
User ◄── TelegramBot ◄── MessageRouter ◄── Response
```
