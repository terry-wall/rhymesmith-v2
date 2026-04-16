import { PrismaClient } from '@prisma/client';
import { config } from './env';
import { logger } from '../utils/logger';

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: config.DATABASE_URL,
    },
  },
  log: config.NODE_ENV === 'production' ? [
    {
      emit: 'event',
      level: 'error',
    }
  ] : [
    {
      emit: 'event',
      level: 'query',
    },
    {
      emit: 'event',
      level: 'error',
    },
    {
      emit: 'event',
      level: 'info',
    },
    {
      emit: 'event',
      level: 'warn',
    },
  ],
});

// Log database queries in development only (without sensitive data)
if (config.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    logger.debug('Database Query:', {
      query: e.query.replace(/\$\d+/g, '?'), // Replace parameters with placeholders
      duration: `${e.duration}ms`,
      // Don't log actual parameters to prevent data exposure
    });
  });
}

// Log database errors
prisma.$on('error', (e) => {
  logger.error('Database Error:', {
    message: e.message,
    // Don't log the full error which might contain sensitive data
  });
});

// Log database info
prisma.$on('info', (e) => {
  logger.info('Database Info:', { message: e.message });
});

// Log database warnings
prisma.$on('warn', (e) => {
  logger.warn('Database Warning:', { message: e.message });
});

// Test database connection
export async function connectDatabase() {
  try {
    await prisma.$connect();
    // Use parameterized query instead of raw SQL
    await prisma.$queryRaw`SELECT 1 as health_check`;
    logger.info('✅ Database connected successfully');
  } catch (error) {
    logger.error('❌ Database connection failed:', { error: (error as Error).message });
    throw error;
  }
}

// Graceful shutdown
export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    logger.info('✅ Database disconnected successfully');
  } catch (error) {
    logger.error('❌ Database disconnection failed:', { error: (error as Error).message });
    throw error;
  }
}
