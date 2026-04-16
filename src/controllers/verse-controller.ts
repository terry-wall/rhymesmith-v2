import { Request, Response, NextFunction } from 'express';
import { VerseRepository } from '../repositories/verse-repository';
import { SessionRepository } from '../repositories/session-repository';
import { LyricProcessor } from '../services/lyric-processor';
import { logger } from '../utils/logger';
import { z } from 'zod';

const createVerseSchema = z.object({
  title: z.string().max(100).optional(),
  lines: z.array(z.string()),
  position: z.number().int().min(0).optional()
});

const updateVerseSchema = z.object({
  title: z.string().max(100).optional(),
  lines: z.array(z.string()).optional(),
  position: z.number().int().min(0).optional()
});

export class VerseController {
  private verseRepository: VerseRepository;
  private sessionRepository: SessionRepository;
  private lyricProcessor: LyricProcessor;

  constructor() {
    this.verseRepository = new VerseRepository();
    this.sessionRepository = new SessionRepository();
    this.lyricProcessor = new LyricProcessor();
  }

  public createVerse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: sessionId } = req.params;
      const validatedData = createVerseSchema.parse(req.body);
      
      // Verify session exists
      const session = await this.sessionRepository.findById(sessionId);
      if (!session) {
        res.status(404).json({
          success: false,
          error: 'Session not found'
        });
        return;
      }

      // Get next position if not provided
      let position = validatedData.position;
      if (position === undefined) {
        const maxPosition = await this.verseRepository.getMaxPosition(sessionId);
        position = (maxPosition || 0) + 1;
      }

      const verse = await this.verseRepository.create({
        sessionId,
        title: validatedData.title,
        lines: validatedData.lines,
        position
      });

      // Process verse analysis
      let analysis = null;
      try {
        const processedAnalysis = await this.lyricProcessor.processVerse(validatedData.lines);
        analysis = {
          qualityScore: processedAnalysis.qualityScore,
          rhymeScheme: processedAnalysis.rhymeScheme,
          meterAnalysis: processedAnalysis.meterAnalysis,
          structuralMetrics: processedAnalysis.structuralMetrics
        };
      } catch (error) {
        logger.warn(`Failed to analyze new verse ${verse.id}:`, error);
      }

      logger.info(`Created verse: ${verse.id} in session: ${sessionId}`);

      res.status(201).json({
        success: true,
        data: {
          ...verse,
          analysis
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public getVerse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const verse = await this.verseRepository.findById(id);
      
      if (!verse) {
        res.status(404).json({
          success: false,
          error: 'Verse not found'
        });
        return;
      }

      // Generate analysis
      let analysis = null;
      if (verse.lines && Array.isArray(verse.lines)) {
        try {
          const processedAnalysis = await this.lyricProcessor.processVerse(verse.lines as string[]);
          analysis = {
            lines: processedAnalysis.lines,
            rhymeScheme: processedAnalysis.rhymeScheme,
            meterAnalysis: processedAnalysis.meterAnalysis,
            structuralMetrics: processedAnalysis.structuralMetrics,
            qualityScore: processedAnalysis.qualityScore
          };
        } catch (error) {
          logger.warn(`Failed to analyze verse ${id}:`, error);
        }
      }

      res.json({
        success: true,
        data: {
          ...verse,
          analysis
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public updateVerse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const validatedData = updateVerseSchema.parse(req.body);
      
      const verse = await this.verseRepository.update(id, validatedData);
      
      if (!verse) {
        res.status(404).json({
          success: false,
          error: 'Verse not found'
        });
        return;
      }

      // Generate updated analysis if lines changed
      let analysis = null;
      if (validatedData.lines) {
        try {
          const processedAnalysis = await this.lyricProcessor.processVerse(validatedData.lines);
          analysis = {
            qualityScore: processedAnalysis.qualityScore,
            rhymeScheme: processedAnalysis.rhymeScheme,
            meterAnalysis: processedAnalysis.meterAnalysis,
            structuralMetrics: processedAnalysis.structuralMetrics
          };
        } catch (error) {
          logger.warn(`Failed to analyze updated verse ${id}:`, error);
        }
      }

      logger.info(`Updated verse: ${id}`);

      res.json({
        success: true,
        data: {
          ...verse,
          analysis
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteVerse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const deleted = await this.verseRepository.delete(id);
      
      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Verse not found'
        });
        return;
      }
      
      logger.info(`Deleted verse: ${id}`);
      
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
