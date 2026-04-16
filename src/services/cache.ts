import { redis } from '../config/redis';
import { logger } from '../utils/logger';
import { config } from '../config/env';
import { z } from 'zod';

export interface CacheOptions {
  ttl?: number;
  prefix?: string;
  serialize?: boolean;
}

export class CacheService {
  private defaultTTL: number;
  private defaultPrefix: string;

  constructor() {
    this.defaultTTL = config.CACHE_TTL_DEFAULT;
    this.defaultPrefix = 'lyric-assistant';
  }

  public async get<T = string>(key: string, options: CacheOptions = {}): Promise<T | null> {
    try {
      const fullKey = this.buildKey(key, options.prefix);
      const value = await redis.get(fullKey);
      
      if (value === null) {
        return null;
      }

      if (options.serialize !== false) {
        try {
          // Safe JSON parsing with validation
          const parsed = this.safeJsonParse(value);
          return parsed as T;
        } catch {
          return value as T;
        }
      }

      return value as T;
    } catch (error) {
      logger.error('Cache get error:', { error: (error as Error).message, key });
      return null;
    }
  }

  public async set(
    key: string, 
    value: any, 
    ttl?: number, 
    options: CacheOptions = {}
  ): Promise<boolean> {
    try {
      const fullKey = this.buildKey(key, options.prefix);
      const serializedValue = options.serialize !== false 
        ? this.safeJsonStringify(value) 
        : value;
      const cacheTTL = ttl || options.ttl || this.defaultTTL;

      await redis.setex(fullKey, cacheTTL, serializedValue);
      return true;
    } catch (error) {
      logger.error('Cache set error:', { error: (error as Error).message, key });
      return false;
    }
  }

  public async del(key: string, options: CacheOptions = {}): Promise<boolean> {
    try {
      const fullKey = this.buildKey(key, options.prefix);
      const result = await redis.del(fullKey);
      return result > 0;
    } catch (error) {
      logger.error('Cache delete error:', { error: (error as Error).message, key });
      return false;
    }
  }

  public async exists(key: string, options: CacheOptions = {}): Promise<boolean> {
    try {
      const fullKey = this.buildKey(key, options.prefix);
      const result = await redis.exists(fullKey);
      return result > 0;
    } catch (error) {
      logger.error('Cache exists error:', { error: (error as Error).message, key });
      return false;
    }
  }

  public async mget<T = string>(keys: string[], options: CacheOptions = {}): Promise<(T | null)[]> {
    try {
      const fullKeys = keys.map(key => this.buildKey(key, options.prefix));
      const values = await redis.mget(...fullKeys);
      
      return values.map(value => {
        if (value === null) return null;
        
        if (options.serialize !== false) {
          try {
            return this.safeJsonParse(value) as T;
          } catch {
            return value as T;
          }
        }
        
        return value as T;
      });
    } catch (error) {
      logger.error('Cache mget error:', { error: (error as Error).message });
      return keys.map(() => null);
    }
  }

  private safeJsonParse(value: string): any {
    try {
      const parsed = JSON.parse(value);
      
      // Basic validation - ensure it's a safe object structure
      if (typeof parsed === 'object' && parsed !== null) {
        // Check for prototype pollution attempts
        if (parsed.__proto__ || parsed.constructor || parsed.prototype) {
          throw new Error('Potentially unsafe object structure');
        }
      }
      
      return parsed;
    } catch (error) {
      throw new Error('Invalid JSON in cache');
    }
  }

  private safeJsonStringify(value: any): string {
    try {
      return JSON.stringify(value);
    } catch (error) {
      logger.error('JSON stringify error:', { error: (error as Error).message });
      return String(value);
    }
  }

  private buildKey(key: string, prefix?: string): string {
    const actualPrefix = prefix || this.defaultPrefix;
    return `${actualPrefix}:${key}`;
  }

  // Specialized caching methods for lyric processing
  public async cacheRhymes(word: string, rhymes: any[], ttl: number = 3600): Promise<boolean> {
    return this.set(`rhymes:${word}`, rhymes, ttl, { prefix: 'linguistic' });
  }

  public async getCachedRhymes(word: string): Promise<any[] | null> {
    return this.get(`rhymes:${word}`, { prefix: 'linguistic' });
  }

  public async cachePhonetics(word: string, phonetics: any, ttl: number = 86400): Promise<boolean> {
    return this.set(`phonetics:${word}`, phonetics, ttl, { prefix: 'linguistic' });
  }

  public async getCachedPhonetics(word: string): Promise<any | null> {
    return this.get(`phonetics:${word}`, { prefix: 'linguistic' });
  }

  public async cacheSyllables(word: string, syllables: number, ttl: number = 86400): Promise<boolean> {
    return this.set(`syllables:${word}`, syllables, ttl, { prefix: 'linguistic' });
  }

  public async getCachedSyllables(word: string): Promise<number | null> {
    return this.get(`syllables:${word}`, { prefix: 'linguistic' });
  }
}
