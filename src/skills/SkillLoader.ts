import fs from 'node:fs';
import path from 'node:path';
import { logger } from '../logger.js';

export interface SkillDefinition {
    name: string;
    description: string;
    triggers: string[];
    instructions: string;
    directory: string;
}

/**
 * Parses simple YAML-like frontmatter from a SKILL.md file.
 * Expects:
 * ---
 * name: ...
 * description: ...
 * triggers: keyword1, keyword2
 * ---
 * (markdown instructions body)
 */
function parseSkillFile(filePath: string): SkillDefinition | null {
    try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const fmMatch = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
        if (!fmMatch) {
            logger.warn(`Skill file has no frontmatter: ${filePath}`);
            return null;
        }

        const frontmatter = fmMatch[1];
        const body = fmMatch[2].trim();

        const getName = (fm: string): string => {
            const m = fm.match(/^name:\s*(.+)$/m);
            return m ? m[1].trim() : path.basename(path.dirname(filePath));
        };

        const getDesc = (fm: string): string => {
            const m = fm.match(/^description:\s*(.+)$/m);
            return m ? m[1].trim() : '';
        };

        const getTriggers = (fm: string): string[] => {
            const m = fm.match(/^triggers:\s*(.+)$/m);
            if (!m) return [];
            return m[1]
                .split(',')
                .map((t) => t.trim().toLowerCase())
                .filter(Boolean);
        };

        return {
            name: getName(frontmatter),
            description: getDesc(frontmatter),
            triggers: getTriggers(frontmatter),
            instructions: body,
            directory: path.dirname(filePath),
        };
    } catch (err) {
        logger.error(`Failed to parse skill file: ${filePath}`, err);
        return null;
    }
}

export class SkillLoader {
    private skills: SkillDefinition[] = [];

    load(skillsDir: string): void {
        this.skills = [];

        if (!fs.existsSync(skillsDir)) {
            logger.warn(`Skills directory not found: ${skillsDir}`);
            fs.mkdirSync(skillsDir, { recursive: true });
            return;
        }

        const entries = fs.readdirSync(skillsDir, { withFileTypes: true });

        for (const entry of entries) {
            if (!entry.isDirectory()) continue;

            const skillMdPath = path.join(skillsDir, entry.name, 'SKILL.md');
            if (!fs.existsSync(skillMdPath)) continue;

            const skill = parseSkillFile(skillMdPath);
            if (skill) {
                this.skills.push(skill);
                logger.info(`Loaded skill: ${skill.name}`, {
                    triggers: skill.triggers,
                });
            }
        }

        logger.info(`Total skills loaded: ${this.skills.length}`);
    }

    getAll(): SkillDefinition[] {
        return [...this.skills];
    }

    findByName(name: string): SkillDefinition | undefined {
        return this.skills.find(
            (s) => s.name.toLowerCase() === name.toLowerCase()
        );
    }

    findByTrigger(text: string): SkillDefinition | undefined {
        const lower = text.toLowerCase();
        return this.skills.find((s) =>
            s.triggers.some((trigger) => lower.includes(trigger))
        );
    }
}
