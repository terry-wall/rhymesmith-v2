import { Request, Response, NextFunction } from 'express';
import { SessionRepository } from '../repositories/session-repository';
import { LyricProcessor } from '../services/lyric-processor';
import { logger } from '../utils/logger';
import { z } from 'zod';

const createSessionSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional()
});

const updateSessionSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional()
});

const paginationSchema = z.object({
  page: z.string().transform(Number).pipe(z.number().min(1)).default('1'),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).default('10')
});

export class SessionController {
  private sessionRepository: SessionRepository;
  private lyricProcessor: LyricProcessor;

  constructor() {
    this.sessionRepository = new SessionRepository();
    this.lyricProcessor = new LyricProcessor();
  }

  public createSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createSessionSchema.parse(req.body);
      
      const session = await this.sessionRepository.create(validatedData);
      
      logger.info(`Created session: ${session.id}`);
      
      res.status(201).json({
        success: true,
        data: session
      });
    } catch (error) {
      next(error);
    }
  };

  public getSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const session = await this.sessionRepository.findByIdWithVerses(id);
      
      if (!session) {
        res.status(404).json({
          success: false,
          error: 'Session not found'
        });
        return;
      }

      // Add analysis to verses if they exist
      const sessionWithAnalysis = {
        ...session,
        verses: await Promise.all(session.verses.map(async (verse) => {
          if (verse.lines && Array.isArray(verse.lines)) {
            try {
              const analysis = await this.lyricProcessor.processVerse(verse.lines as string[]);
              return {
                ...verse,
                analysis: {
                  qualityScore: analysis.qualityScore,
                  rhymeScheme: analysis.rhymeScheme.scheme,
                  averageSyllables: analysis.structuralMetrics.averageSyllables,
                  meterConfidence: analysis.meterAnalysis.meterConfidence
                }
              };
            } catch (error) {
              logger.warn(`Failed to analyze verse ${verse.id}:`, error);
              return verse;
            }
          }
          return verse;
        }))
      };
      
      res.json({
        success: true,
        data: sessionWithAnalysis
      });
    } catch (error) {
      next(error);
    }
  };

  public updateSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const validatedData = updateSessionSchema.parse(req.body);
      
      const session = await this.sessionRepository.update(id, validatedData);
      
      if (!session) {
        res.status(404).json({
          success: false,
          error: 'Session not found'
        });
        return;
      }
      
      logger.info(`Updated session: ${id}`);
      
      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const deleted = await this.sessionRepository.delete(id);
      
      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Session not found'
        });
        return;
      }
      
      logger.info(`Deleted session: ${id}`);
      
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  public listSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = paginationSchema.parse(req.query);
      
      const result = await this.sessionRepository.findMany({
        page,
        limit
      });
      
      res.json({
        success: true,
        data: result.sessions,
        pagination: {
          page,
          limit,
          total: result.total,
          pages: Math.ceil(result.total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  };
}
