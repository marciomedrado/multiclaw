import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { config } from '../config.js';
import { logger } from '../logger.js';

const execAsync = promisify(exec);

/**
 * Transcribes audio files using the local Whisper CLI.
 * Requires whisper to be installed and available in PATH.
 * Install: pip install openai-whisper
 */
export class AudioHandler {
    canHandle(mimeType?: string): boolean {
        if (!mimeType) return false;
        return (
            mimeType.startsWith('audio/') ||
            mimeType === 'video/ogg' // Telegram sends voice as audio/ogg or video/ogg
        );
    }

    async transcribe(buffer: Buffer, extension = 'ogg'): Promise<string> {
        // Write to temp file
        const tmpDir = os.tmpdir();
        const tmpFile = path.join(
            tmpDir,
            `multiclaw_audio_${Date.now()}.${extension}`
        );

        try {
            fs.writeFileSync(tmpFile, buffer);
            logger.debug('Audio saved to temp file', { path: tmpFile });

            const whisperCmd = config.whisperExecutable;
            const model = config.whisperModel;

            // Run whisper CLI
            const { stdout, stderr } = await execAsync(
                `${whisperCmd} "${tmpFile}" --model ${model} --output_format txt --output_dir "${tmpDir}"`,
                { timeout: 120000 } // 2 min timeout
            );

            if (stderr) {
                logger.debug('Whisper stderr', { stderr: stderr.substring(0, 500) });
            }

            // Whisper outputs a .txt file next to the audio
            const txtFile = tmpFile.replace(`.${extension}`, '.txt');

            if (fs.existsSync(txtFile)) {
                const transcription = fs.readFileSync(txtFile, 'utf-8').trim();
                // Clean up txt file
                fs.unlinkSync(txtFile);
                logger.info('Audio transcribed', {
                    length: transcription.length,
                });
                return transcription;
            }

            // Fallback: try reading stdout
            if (stdout.trim()) {
                return stdout.trim();
            }

            throw new Error('Whisper produced no output.');
        } catch (err) {
            logger.error('Audio transcription failed', err);
            throw new Error(
                'Failed to transcribe audio. Ensure Whisper is installed (pip install openai-whisper).'
            );
        } finally {
            // Clean up temp audio file
            if (fs.existsSync(tmpFile)) {
                fs.unlinkSync(tmpFile);
            }
        }
    }
}
