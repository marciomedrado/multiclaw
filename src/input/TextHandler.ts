/**
 * Handles plain text and Markdown input — essentially a passthrough.
 */
export class TextHandler {
    canHandle(mimeType?: string): boolean {
        if (!mimeType) return true;
        return (
            mimeType.startsWith('text/') ||
            mimeType === 'application/octet-stream'
        );
    }

    async extract(content: string | Buffer): Promise<string> {
        if (Buffer.isBuffer(content)) {
            return content.toString('utf-8');
        }
        return content;
    }
}
