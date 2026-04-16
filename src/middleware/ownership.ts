import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { AuthRequest } from './auth';
import { ForbiddenError, NotFoundError } from './error-handler';
import { logger } from '../utils/logger';

export const requireSessionOwnership = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new ForbiddenError('Authentication required');
    }

    const sessionId = req.params.id || req.params.sessionId;
    if (!sessionId) {
      throw new NotFoundError('Session ID required');
    }

    const session = await prisma.lyricSession.findUnique({
      where: { id: sessionId },
      select: { id: true, userId: true }
    });

    if (!session) {
      throw new NotFoundError('Session not found');
    }

    // For now, we'll assume userId is stored in the session
    // In a real implementation, you'd have a proper user system
    if (session.userId && session.userId !== req.user.id) {
      logger.warn('Unauthorized session access attempt', {
        userId: req.user.id,
        sessionId: sessionId,
        ownerId: session.userId
      });
      throw new ForbiddenError('Access denied to this session');
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const requireVerseOwnership = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new ForbiddenError('Authentication required');
    }

    const verseId = req.params.id;
    if (!verseId) {
      throw new NotFoundError('Verse ID required');
    }

    const verse = await prisma.verse.findUnique({
      where: { id: verseId },
      include: {
        session: {
          select: { userId: true }
        }
      }
    });

    if (!verse) {
      throw new NotFoundError('Verse not found');
    }

    if (verse.session.userId && verse.session.userId !== req.user.id) {
      logger.warn('Unauthorized verse access attempt', {
        userId: req.user.id,
        verseId: verseId,
        ownerId: verse.session.userId
      });
      throw new ForbiddenError('Access denied to this verse');
    }

    next();
  } catch (error) {
    next(error);
  }
};
