import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { logger } from '../utils/logger';
import { CustomError } from './error-handler';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export class AuthService {
  public generateToken(user: AuthUser): string {
    return jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      config.JWT_SECRET,
      { expiresIn: config.JWT_EXPIRES_IN }
    );
  }

  public verifyToken(token: string): AuthUser {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET) as any;
      return {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name
      };
    } catch (error) {
      throw new CustomError('Invalid or expired token', 401);
    }
  }

  public async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  public async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }
}

export const authService = new AuthService();

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      throw new CustomError('Access token required', 401);
    }

    const user = authService.verifyToken(token);
    req.user = user;
    
    logger.debug('User authenticated:', { userId: user.id, email: user.email });
    next();
  } catch (error) {
    if (error instanceof CustomError) {
      next(error);
    } else {
      next(new CustomError('Token validation failed', 401));
    }
  }
};

export const optionalAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const user = authService.verifyToken(token);
      req.user = user;
    }
    
    next();
  } catch (error) {
    // For optional auth, continue even if token is invalid
    next();
  }
};
