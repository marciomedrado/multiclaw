# MultiClaw — Skill User Guide

## What Are Skills?

Skills are modular extensions that transform MultiClaw from a general-purpose assistant into a specialist for specific tasks. Each skill is a folder containing a `SKILL.md` file with instructions that are injected into the LLM when the skill is triggered.

## How Skills Work

1. **At startup**, MultiClaw scans the `skills/` directory for subfolders
2. Each subfolder must contain a `SKILL.md` file
3. The `SKILL.md` file has YAML frontmatter (metadata) and markdown body (instructions)
4. When a user sends a message, MultiClaw checks if any skill's **triggers** match
5. If matched, the skill's instructions become the LLM's system prompt

## Creating a New Skill

### Step 1: Create the folder
```
skills/
  └── my-skill-name/
      └── SKILL.md
```

### Step 2: Write the SKILL.md

```markdown
---
name: My Skill Name
description: Brief description of what this skill does.
triggers: keyword1, keyword2, keyword3
---

# My Skill Name

You are a specialist in [domain]. When the user provides [input type], you must:

1. **Step one**: Do this
2. **Step two**: Do that
3. **Step three**: Produce this output

## Guidelines

- Be specific about output format
- Define the tone and language behavior
- Include examples if helpful
```

### Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Human-readable skill name |
| `description` | Yes | Short description shown in `/skills` command |
| `triggers` | Yes | Comma-separated keywords that activate this skill |

### Important Notes on Triggers

- Triggers are matched case-insensitively against the user's message
- First matching skill wins (order depends on filesystem scan)
- Use specific keywords to avoid false matches
- Example: `legal, contrato, cláusula` (not `help, analyze`)

## Included Skills

### 1. Legal Document Explain
- **Triggers**: legal, contrato, cláusula, jurídico, terms of service
- **Purpose**: Explains legal documents in plain language, highlights risks

### 2. YouTube Title Evaluator
- **Triggers**: youtube, título, title, ctr, clickbait
- **Purpose**: Evaluates video titles for CTR potential, suggests improvements

### 3. Privacy Policy Summarizer
- **Triggers**: privacy, privacidade, política de privacidade, gdpr, lgpd
- **Purpose**: Summarizes privacy policies with structured analysis

## Managing Skills

### List active skills
Send `/skills` in Telegram to see all loaded skills.

### Add a new skill
1. Create the folder and `SKILL.md` in `skills/`
2. Restart MultiClaw (`npm run dev`)

### Remove a skill
1. Delete the skill folder from `skills/`
2. Restart MultiClaw

### Update a skill
1. Edit the `SKILL.md` file
2. Restart MultiClaw

## Best Practices

- **Be specific**: The more detailed your instructions, the better the LLM will follow them
- **Define output format**: Specify headings, tables, emoji, or other formatting
- **Set language behavior**: Tell the skill to respond in the user's language
- **Include examples**: Show the expected output format
- **Add disclaimers**: For sensitive topics (legal, medical), include warnings
