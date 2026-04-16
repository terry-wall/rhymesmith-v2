# RhymeSmith

RhymeSmith is a REST API service designed for songwriters and lyrical content creators who need intelligent assistance with rhyme schemes, syllable patterns, and lyrical structure. By submitting draft lyrics, users receive AI-generated rhyme suggestions for each line, detailed syllable counts, and stress pattern analysis.

## Features

- **AI-powered rhyme suggestions** - Get intelligent rhyme recommendations for each line using OpenAI
- **Syllable analysis** - Automatic syllable counting with >90% precision using CMU pronouncing dictionary
- **Stress pattern detection** - Linguistic analysis with IPA notation for meter consistency
- **CRUD operations** - Full management of lyric sessions, verses, and AI suggestions
- **Export functionality** - Render polished, formatted lyrics ready for use
- **Caching layer** - Redis-powered caching for improved performance and reduced AI API costs

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- OpenAI API key

### Local Setup

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd rhymesmith-v2
npm install
```

2. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your database credentials and API keys
```

3. **Initialize database**
```bash
npx prisma generate
npx prisma migrate dev
```

4. **Start the development server**
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### Environment Variables

```
DATABASE_URL=postgresql://user:password@localhost:5432/rhymesmith
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-your-openai-key
PORT=3000
NODE_ENV=development
```

## API Usage Example

```bash
# Create a lyric session
curl -X POST http://localhost:3000/api/v1/sessions \
  -H "Content-Type: application/json" \
  -d '{"title": "My Song", "description": "A love ballad"}'

# Add a verse with automatic analysis
curl -X POST http://localhost:3000/api/v1/sessions/{sessionId}/verses \
  -H "Content-Type: application/json" \
  -d '{"lines": ["The cat sat on the mat", "Looking for a friendly chat"]}'

# Generate AI rhyme suggestions
curl -X POST http://localhost:3000/api/v1/verses/{verseId}/suggestions \
  -H "Content-Type: application/json" \
  -d '{"targetLineNumber": 1, "parameters": {"maxSuggestions": 5}}'

# Export formatted lyrics
curl http://localhost:3000/api/v1/sessions/{sessionId}/export
```

## Architecture

RhymeSmith follows a layered architecture pattern:

- **API Layer** - Express.js routes and controllers handling HTTP requests
- **Business Layer** - Core services for linguistic analysis, AI processing, and export formatting
- **Data Layer** - Prisma ORM with PostgreSQL for persistence
- **Infrastructure Layer** - Configuration, caching, logging, and third-party integrations

### Key Services

- **Syllable Analyzer** - CMU dictionary-based syllable counting with fallback algorithms
- **Stress Pattern Detector** - Phonetic analysis for meter consistency
- **Rhyme Generator** - OpenAI integration for intelligent rhyme suggestions
- **Export Formatter** - Configurable lyric formatting for output

### Database Schema

- **LyricSession** - Container for related verses with metadata
- **Verse** - Individual verse with lines and linguistic analysis
- **AISuggestion** - AI-generated rhyme suggestions with parameters

## Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start           # Start production server
npm run test        # Run test suite
npm run lint        # Run ESLint
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio
```

### Testing

```bash
npm test                # Run all tests
npm run test:watch     # Run tests in watch mode
npm run test:coverage  # Generate coverage report
```

## Deployment

RhymeSmith is designed to deploy on Launchmatic. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed deployment instructions.

## Documentation

- [API Reference](docs/API.md) - Complete endpoint documentation with examples
- [Deployment Guide](docs/DEPLOYMENT.md) - Launchmatic deployment instructions
- [Sprint Plan](docs/SPRINTS.md) - Development roadmap and task breakdown

## Performance & Monitoring

- API response time target: <2 seconds for rhyme suggestions
- 95% uptime SLA
- Built-in health checks at `/api/v1/health`
- Structured logging with Winston
- Redis caching for AI suggestions

## License

MIT License - see LICENSE file for details
