import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const envSchema = z.object({
  // Server Configuration
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  HOST: z.string().default('localhost'),
  
  // Database Configuration
  DATABASE_URL: z.string().url(),
  
  // Redis Configuration
  REDIS_URL: z.string().url(),
  REDIS_PASSWORD: z.string().optional().refine(
    (val) => process.env.NODE_ENV !== 'production' || val !== undefined,
    'Redis password is required in production'
  ),
  
  // OpenAI Configuration
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().default('gpt-3.5-turbo'),
  
  // Security
  CORS_ORIGIN: z.string().default('http://localhost:3000').refine(
    (val) => process.env.NODE_ENV !== 'production' || val !== '*',
    'Wildcard CORS origin not allowed in production'
  ),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('24h'),
  
  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('900000'), // 15 minutes
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('100'),
  
  // Cache TTL (in seconds)
  CACHE_TTL_DEFAULT: z.string().transform(Number).default('3600'), // 1 hour
  CACHE_TTL_LONG: z.string().transform(Number).default('86400'), // 24 hours
});

export type EnvConfig = z.infer<typeof envSchema>;

let config: EnvConfig;

try {
  const parsed = envSchema.parse(process.env);
  config = parsed;
  
  // Mask sensitive values in logs
  const maskedConfig = {
    ...parsed,
    OPENAI_API_KEY: '***masked***',
    JWT_SECRET: '***masked***',
    DATABASE_URL: parsed.DATABASE_URL.replace(/:\/\/.*@/, '://***:***@'),
    REDIS_PASSWORD: parsed.REDIS_PASSWORD ? '***masked***' : undefined
  };
  
  if (process.env.NODE_ENV !== 'test') {
    console.log('✅ Environment configuration loaded:', maskedConfig);
  }
} catch (error) {
  console.error('❌ Invalid environment configuration:');
  if (error instanceof z.ZodError) {
    error.errors.forEach(err => {
      // Don't log the actual values for security
      console.error(`  ${err.path.join('.')}: ${err.message}`);
    });
  }
  process.exit(1);
}

export { config };
