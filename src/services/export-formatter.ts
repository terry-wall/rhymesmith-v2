import { LyricSession, Verse } from '@prisma/client';

export interface ExportOptions {
  format: 'txt' | 'json' | 'pdf' | 'docx';
  includeAnalysis: boolean;
  includeMetadata: boolean;
}

export interface SessionWithVerses extends LyricSession {
  verses: Verse[];
}

export class ExportFormatter {
  public async formatSession(session: SessionWithVerses, options: ExportOptions): Promise<string | Buffer> {
    switch (options.format) {
      case 'txt':
        return this.formatAsText(session, options);
      case 'json':
        return this.formatAsJson(session, options);
      case 'pdf':
        return this.formatAsPdf(session, options);
      case 'docx':
        return this.formatAsDocx(session, options);
      default:
        return this.formatAsText(session, options);
    }
  }

  private formatAsText(session: SessionWithVerses, options: ExportOptions): string {
    let content = '';

    // Add metadata if requested
    if (options.includeMetadata) {
      content += `Title: ${session.title}\n`;
      if (session.description) {
        content += `Description: ${session.description}\n`;
      }
      content += `Created: ${session.createdAt.toISOString()}\n`;
      content += `Updated: ${session.updatedAt.toISOString()}\n`;
      content += `Verses: ${session.verses.length}\n`;
      content += '\n' + '='.repeat(50) + '\n\n';
    }

    // Add verses
    session.verses
      .sort((a, b) => a.position - b.position)
      .forEach((verse, index) => {
        if (verse.title) {
          content += `[${verse.title}]\n`;
        } else {
          content += `[Verse ${index + 1}]\n`;
        }

        if (verse.lines && Array.isArray(verse.lines)) {
          (verse.lines as string[]).forEach(line => {
            content += `${line}\n`;
          });
        }

        content += '\n';
      });

    return content;
  }

  private formatAsJson(session: SessionWithVerses, options: ExportOptions): string {
    const exportData: any = {
      title: session.title,
      description: session.description,
      verses: session.verses
        .sort((a, b) => a.position - b.position)
        .map(verse => ({
          title: verse.title,
          lines: verse.lines,
          position: verse.position
        }))
    };

    if (options.includeMetadata) {
      exportData.metadata = {
        id: session.id,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        verseCount: session.verses.length
      };
    }

    return JSON.stringify(exportData, null, 2);
  }

  private async formatAsPdf(session: SessionWithVerses, options: ExportOptions): Promise<Buffer> {
    // For now, return text content as buffer
    // In a full implementation, you would use a PDF library like puppeteer or pdfkit
    const textContent = this.formatAsText(session, options);
    return Buffer.from(textContent, 'utf-8');
  }

  private async formatAsDocx(session: SessionWithVerses, options: ExportOptions): Promise<Buffer> {
    // For now, return text content as buffer
    // In a full implementation, you would use a library like docx
    const textContent = this.formatAsText(session, options);
    return Buffer.from(textContent, 'utf-8');
  }
}
