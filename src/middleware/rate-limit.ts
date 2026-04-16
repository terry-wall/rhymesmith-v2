import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { config } from '../config/env';
import { logger } from '../utils/logger';

export const createRateLimiter = (windowMs?: number, maxRequests?: number, message?: string) => {
  return rateLimit({
    windowMs: windowMs || config.RATE_LIMIT_WINDOW_MS,
    max: maxRequests || config.RATE_LIMIT_MAX_REQUESTS,
    message: {
      error: {
        message: message || 'Too many requests, please try again later',
        statusCode: 429,
        retryAfter: Math.ceil((windowMs || config.RATE_LIMIT_WINDOW_MS) / 1000)
      }
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: Request, res: Response) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent')
      });
      
      res.status(429).json({
        error: {
          message: message || 'Too many requests, please try again later',
          statusCode: 429,
          retryAfter: Math.ceil((windowMs || config.RATE_LIMIT_WINDOW_MS) / 1000)
        }
      });
    },
    keyGenerator: (req: Request) => {
      // Use user ID if authenticated, otherwise IP
      const authReq = req as any;
      return authReq.user?.id || req.ip;
    }
  });
};

// General API rate limiter
export const apiRateLimit = createRateLimiter();

// Strict rate limiter for AI suggestion endpoints
export const aiRateLimit = createRateLimiter(
  900000, // 15 minutes
  20,     // 20 requests per 15 minutes
  'Too many AI suggestion requests, please try again later'
);

// Auth endpoint rate limiter
export const authRateLimit = createRateLimiter(
  300000, // 5 minutes
  5,      // 5 attempts per 5 minutes
  'Too many authentication attempts, please try again later'
);
