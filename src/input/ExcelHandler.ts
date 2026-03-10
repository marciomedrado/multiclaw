import * as XLSX from 'xlsx';
import { logger } from '../logger.js';

/**
 * Parses Excel and CSV files into structured text.
 */
export class ExcelHandler {
    canHandle(mimeType?: string, fileName?: string): boolean {
        if (!mimeType && !fileName) return false;
        const excelMimes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
            'text/csv',
            'application/csv',
        ];
        if (mimeType && excelMimes.includes(mimeType)) return true;
        if (fileName) {
            const ext = fileName.toLowerCase().split('.').pop();
            return ['xlsx', 'xls', 'csv'].includes(ext ?? '');
        }
        return false;
    }

    async extract(buffer: Buffer, fileName?: string): Promise<string> {
        try {
            const workbook = XLSX.read(buffer, { type: 'buffer' });
            const parts: string[] = [];

            for (const sheetName of workbook.SheetNames) {
                const sheet = workbook.Sheets[sheetName];
                if (!sheet) continue;

                const csv = XLSX.utils.sheet_to_csv(sheet);
                parts.push(`--- Sheet: ${sheetName} ---\n${csv}`);
            }

            const text = parts.join('\n\n');
            logger.debug('Excel extracted', {
                fileName,
                sheets: workbook.SheetNames.length,
                textLength: text.length,
            });
            return text;
        } catch (err) {
            logger.error('Excel extraction failed', err);
            throw new Error('Failed to extract data from spreadsheet.');
        }
    }
}
