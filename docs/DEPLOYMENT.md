# Deployment Guide

This guide covers deploying RhymeSmith to Launchmatic with PostgreSQL and Redis.

## Prerequisites

- Launchmatic account
- OpenAI API key
- Node.js 18+ runtime

## Environment Variables

Configure these environment variables in your Launchmatic deployment:

```bash
# Database
DATABASE_URL=postgresql://username:password@db-host:5432/rhymesmith

# Redis Cache
REDIS_URL=redis://redis-host:6379

# OpenAI Integration
OPENAI_API_KEY=sk-your-openai-api-key-here

# Application
NODE_ENV=production
PORT=3000

# Optional: Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Optional: Performance
MAX_SUGGESTIONS_PER_REQUEST=10
CACHE_TTL_SECONDS=3600
REQUEST_TIMEOUT_MS=30000
```

## Launchmatic Deployment Steps

### 1. Prepare Your Code

Ensure your code is ready for deployment:

```bash
# Run tests
npm test

# Build the application
npm run build

# Verify dependencies
npm audit --audit-level=high
```

### 2. Database Setup

Create and configure your PostgreSQL database:

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Optional: Seed initial data
npm run db:seed
```

### 3. Launchmatic Configuration

Create or update your `launchmatic.json` configuration:

```json
{
  "name": "rhymesmith-api",
  "runtime": "node18",
  "buildCommand": "npm run build",
  "startCommand": "npm start",
  "healthCheck": {
    "path": "/api/v1/health",
    "interval": "30s",
    "timeout": "10s",
    "retries": 3
  },
  "resources": {
    "memory": "512MB",
    "cpu": "0.5"
  },
  "scaling": {
    "minInstances": 1,
    "maxInstances": 5,
    "targetCPU": 70
  },
  "environment": {
    "NODE_ENV": "production"
  }
}
```

### 4. Deploy to Launchmatic

```bash
# Login to Launchmatic
launchmatic login

# Deploy your application
launchmatic deploy

# Monitor deployment
launchmatic logs --tail
```

### 5. Post-Deployment Setup

After successful deployment:

1. **Verify Health Check**
   ```bash
   curl https://your-app.launchmatic.dev/api/v1/health
   ```

2. **Run Database Migrations** (if not done in build)
   ```bash
   launchmatic run "npx prisma migrate deploy"
   ```

3. **Test Core Functionality**
   ```bash
   # Create a test session
   curl -X POST https://your-app.launchmatic.dev/api/v1/sessions \
     -H "Content-Type: application/json" \
     -d '{"title": "Test Song"}'
   ```

## Database Configuration

### PostgreSQL Setup

RhymeSmith requires PostgreSQL 14+ with these extensions:

```sql
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Optional: Enable full-text search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
```

### Database Schema

The Prisma schema will create these tables:

- `LyricSession` - Session metadata
- `Verse` - Verse content and analysis 
- `AISuggestion` - AI-generated suggestions
- `_prisma_migrations` - Migration tracking

### Connection Pooling

For production, configure connection pooling:

```bash
# Use connection pooling for better performance
DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=20&pool_timeout=20"
```

## Redis Configuration

### Redis Setup

Redis is used for caching AI suggestions and session data:

```bash
# Basic Redis configuration
REDIS_URL=redis://redis-host:6379

# With authentication
REDIS_URL=redis://:password@redis-host:6379

# With SSL (recommended for production)
REDIS_URL=rediss://:password@redis-host:6380
```

### Cache Strategy

RhymeSmith uses Redis for:

- AI suggestion caching (TTL: 1 hour)
- Rate limiting counters
- Session state caching

## Monitoring and Logging

### Health Checks

The `/api/v1/health` endpoint monitors:

- Database connectivity
- Redis connectivity  
- OpenAI API availability
- Memory usage
- Response time

### Logging Configuration

Structured logging is configured via environment variables:

```bash
LOG_LEVEL=info          # debug, info, warn, error
LOG_FORMAT=json         # json, simple
LOG_OUTPUT=stdout       # stdout, file
```

### Performance Monitoring

Key metrics to monitor:

- API response times (target: <2s for AI endpoints)
- Database query performance
- Redis hit rates
- OpenAI API error rates
- Memory and CPU usage

## Security Configuration

### Environment Security

```bash
# Rotate secrets regularly
OPENAI_API_KEY=sk-new-key-here

# Use secure database connections
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require

# Enable Redis AUTH
REDIS_URL=redis://:strong-password@host:6379
```

### Network Security

Launchmatic provides:

- Automatic HTTPS/TLS termination
- DDoS protection
- Geographic request filtering
- Rate limiting at the edge

## Scaling Configuration

### Horizontal Scaling

```json
{
  "scaling": {
    "minInstances": 2,
    "maxInstances": 10,
    "targetCPU": 70,
    "targetMemory": 80,
    "scaleUpCooldown": "5m",
    "scaleDownCooldown": "15m"
  }
}
```

### Resource Allocation

Recommended resource allocation by load:

- **Light usage** (< 100 req/min): 512MB RAM, 0.5 CPU
- **Medium usage** (< 1000 req/min): 1GB RAM, 1 CPU  
- **Heavy usage** (> 1000 req/min): 2GB RAM, 2 CPU

## Backup and Recovery

### Database Backups

Set up automated backups:
