import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from './error-handler';
import sanitizeFilename from 'sanitize-filename';

export interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export const validate = (schemas: ValidationSchemas) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        next(new ValidationError('Validation failed'));
      } else {
        next(error);
      }
    }
  };
};

export const validationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  // Basic request validation and sanitization
  
  // Sanitize string inputs to prevent XSS
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  
  // Validate file export parameters
  if (req.query && req.query.filename) {
    req.query.filename = sanitizeFilename(req.query.filename as string);
  }
  
  next();
};

function sanitizeObject(obj: any): any {
  if (typeof obj !== 'object' || obj === null) {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  const sanitized: any = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const value = obj[key];
      if (typeof value === 'string') {
        // Basic XSS prevention - strip potential script tags
        sanitized[key] = value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      } else {
        sanitized[key] = sanitizeObject(value);
      }
    }
  }
  
  return sanitized;
}

// Common validation schemas
export const commonSchemas = {
  uuid: {
    params: {
      id: (name: string = 'id') => ({
        [name]: z.string().uuid(`Invalid ${name} format`),
      }),
    },
  },
  pagination: {
    query: {
      page: z.string().transform(Number).default('1').refine(val => val > 0, 'Page must be positive'),
      limit: z.string().transform(Number).default('10').refine(val => val > 0 && val <= 100, 'Limit must be between 1 and 100'),
    },
  },
};
