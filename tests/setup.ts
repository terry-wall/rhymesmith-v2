import { beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { redis } from '../src/config/redis';
import { config } from '../src/config/env';

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || config.DATABASE_URL
    }
  }
});

beforeAll(async () => {
  // Ensure test database is clean
  await prisma.$executeRaw`TRUNCATE TABLE "lyric_sessions" CASCADE`;
  await prisma.$executeRaw`TRUNCATE TABLE "verses" CASCADE`;
  await prisma.$executeRaw`TRUNCATE TABLE "ai_suggestions" CASCADE`;
  
  // Connect to Redis
  await redis.connect();
});

beforeEach(async () => {
  // Clean database between tests
  await prisma.aISuggestion.deleteMany();
  await prisma.verse.deleteMany();
  await prisma.lyricSession.deleteMany();
  
  // Clear Redis cache
  await redis.flushall();
});

afterAll(async () => {
  await prisma.$disconnect();
  await redis.quit();
});

export { prisma };
