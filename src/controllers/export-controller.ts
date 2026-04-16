import { Request, Response, NextFunction } from 'express';
import { SessionRepository } from '../repositories/session-repository';
import { ExportFormatter } from '../services/export-formatter';
import { logger } from '../utils/logger';
import { z } from 'zod';
import sanitizeFilename from 'sanitize-filename';
import path from 'path';

const exportQuerySchema = z.object({
  format: z.enum(['txt', 'json', 'pdf', 'docx']).default('txt'),
  includeAnalysis: z.string().transform(val => val === 'true').default('false'),
  includeMetadata: z.string().transform(val => val === 'true').default('true')
});

export class ExportController {
  private sessionRepository: SessionRepository;
  private exportFormatter: ExportFormatter;

  constructor() {
    this.sessionRepository = new SessionRepository();
    this.exportFormatter = new ExportFormatter();
  }

  public exportSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { format, includeAnalysis, includeMetadata } = exportQuerySchema.parse(req.query);
      
      // Get session with verses
      const session = await this.sessionRepository.findByIdWithVerses(id);
      
      if (!session) {
        res.status(404).json({
          success: false,
          error: 'Session not found'
        });
        return;
      }

      // Format the export
      const exportData = await this.exportFormatter.formatSession(session, {
        format,
        includeAnalysis,
        includeMetadata
      });

      // Set appropriate headers based on format
      const headers = this.getExportHeaders(format, session.title);
      Object.entries(headers).forEach(([key, value]) => {
        res.setHeader(key, value);
      });

      logger.info(`Exported session ${id} in ${format} format`);

      if (format === 'json') {
        res.json({
          success: true,
          data: exportData
        });
      } else {
        res.send(exportData);
      }
    } catch (error) {
      next(error);
    }
  };

  private getExportHeaders(format: string, title: string): Record<string, string> {
    // Secure filename sanitization
    const sanitizedTitle = this.sanitizeFilename(title);
    
    const headers: Record<string, string> = {
      'txt': {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${sanitizedTitle}.txt"`
      },
      'json': {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${sanitizedTitle}.json"`
      },
      'pdf': {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${sanitizedTitle}.pdf"`
      },
      'docx': {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${sanitizedTitle}.docx"`
      }
    };

    return headers[format] || headers['txt'];
  }

  private sanitizeFilename(filename: string): string {
    // Use proper sanitization library
    const sanitized = sanitizeFilename(filename, { replacement: '_' });
    
    // Additional checks for directory traversal
    const basename = path.basename(sanitized);
    
    // Ensure filename is not empty and doesn't start with dots
    if (!basename || basename.startsWith('.')) {
      return 'lyric_session';
    }
    
    return basename;
  }
}
