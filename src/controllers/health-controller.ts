import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { logger } from '../utils/logger';

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  services: {
    database: 'connected' | 'disconnected' | 'error';
    redis: 'connected' | 'disconnected' | 'error';
  };
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
}

export const healthController = {
  check: async (req: Request, res: Response) => {
    const startTime = Date.now();
    
    const health: HealthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      services: {
        database: 'disconnected',
        redis: 'disconnected',
      },
      memory: {
        used: 0,
        total: 0,
        percentage: 0,
      },
    };

    // Check database connection with parameterized query
    try {
      await prisma.$queryRaw`SELECT 1 as health_check`;
      health.services.database = 'connected';
    } catch (error) {
      health.services.database = 'error';
      health.status = 'unhealthy';
      logger.error('Database health check failed:', { error: (error as Error).message });
    }

    // Check Redis connection
    try {
      await redis.ping();
      health.services.redis = 'connected';
    } catch (error) {
      health.services.redis = 'error';
      health.status = 'unhealthy';
      logger.error('Redis health check failed:', { error: (error as Error).message });
    }

    // Memory usage
    const memoryUsage = process.memoryUsage();
    health.memory = {
      used: memoryUsage.heapUsed,
      total: memoryUsage.heapTotal,
      percentage: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100,
    };

    const responseTime = Date.now() - startTime;
    
    res.status(health.status === 'healthy' ? 200 : 503).json({
      ...health,
      responseTime: `${responseTime}ms`,
    });
  },
};
