import { logger } from '../logger.js';

/**
 * Extracts text content from PDF files using pdf-parse.
 */
export class PDFHandler {
    canHandle(mimeType?: string): boolean {
        return mimeType === 'application/pdf';
    }

    async extract(buffer: Buffer): Promise<string> {
        try {
            // Dynamic import because pdf-parse has CommonJS quirks
            const pdfParse = (await import('pdf-parse')).default;
            const data = await pdfParse(buffer);
            logger.debug('PDF extracted', {
                pages: data.numpages,
                textLength: data.text.length,
            });
            return data.text;
        } catch (err) {
            logger.error('PDF extraction failed', err);
            throw new Error('Failed to extract text from PDF.');
        }
    }
}
