# RhymeSmith API Reference

Base URL: `https://your-app.launchmatic.dev/api/v1`

All endpoints return JSON. Standard HTTP status codes are used throughout.

## Error Response Format

All error responses follow this structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "field": "title",
      "reason": "Title is required"
    }
  },
  "timestamp": "2024-01-15T10:30:00Z",
  "path": "/api/v1/sessions"
}
```

## Health Check

### GET /health

Check API health and database connectivity.

**Response 200:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "services": {
    "database": "connected",
    "redis": "connected",
    "openai": "available"
  },
  "version": "1.0.0"
}
```

## Lyric Sessions

### POST /sessions

Create a new lyric session.

**Request:**
```json
{
  "title": "My Love Song",
  "description": "A romantic ballad about summer nights"
}
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "My Love Song",
  "description": "A romantic ballad about summer nights",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z",
  "verses": []
}
```

### GET /sessions/:id

Get a session by ID with all verses.

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "My Love Song",
  "description": "A romantic ballad about summer nights",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z",
  "verses": [
    {
      "id": "verse-id-1",
      "title": "Verse 1",
      "lines": [
        {
          "text": "The cat sat on the mat",
          "syllableCount": 5,
          "stressPattern": "ðə ˈkæt ˈsæt ˈɒn ðə ˈmæt"
        }
      ],
      "position": 1,
      "createdAt": "2024-01-15T10:31:00Z",
      "suggestions": []
    }
  ]
}
```

### PUT /sessions/:id

Update session metadata.

**Request:**
```json
{
  "title": "My Updated Love Song",
  "description": "A romantic ballad about summer nights and starlight"
}
```

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "My Updated Love Song",
  "description": "A romantic ballad about summer nights and starlight",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:35:00Z",
  "verses": []
}
```

### DELETE /sessions/:id

Delete a session and all associated verses.

**Response 204:** No content

### GET /sessions

List sessions with pagination.

**Query Parameters:**
- `limit` (optional, default: 20, max: 100)
- `offset` (optional, default: 0)
- `sortBy` (optional: "createdAt", "updatedAt", "title")
- `sortOrder` (optional: "asc", "desc", default: "desc")

**Response 200:**
```json
{
  "sessions": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "My Love Song",
      "description": "A romantic ballad",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "verseCount": 2
    }
  ],
  "pagination": {
    "total": 45,
    "limit": 20,
    "offset": 0,
    "hasNext": true,
    "hasPrevious": false
  }
}
```

## Verses

### POST /sessions/:sessionId/verses

Add a new verse to a session.

**Request:**
```json
{
  "title": "Verse 1",
  "lines": [
    "The cat sat on the mat",
    "Looking for a friendly chat",
    "With whiskers long and fur so black",
    "He's the coolest cat on the track"
  ],
  "position": 1
}
```

**Response 201:**
```json
{
  "id": "verse-id-1",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Verse 1",
  "lines": [
    {
      "text": "The cat sat on the mat",
      "syllableCount": 5,
      "stressPattern": "ðə ˈkæt ˈsæt ˈɒn ðə ˈmæt",
      "lineNumber": 1
    },
    {
      "text": "Looking for a friendly chat",
      "syllableCount": 6,
      "stressPattern": "ˈlʊkɪŋ ˈfɔr ə ˈfrɛndli ˈʧæt",
      "lineNumber": 2
    }
  ],
  "position": 1,
  "createdAt": "2024-01-15T10:31:00Z",
  "updatedAt": "2024-01-15T10:31:00Z"
}
```

### GET /verses/:id

Get a verse with full linguistic analysis.

**Response 200:**
```json
{
  "id": "verse-id-1",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Verse 1",
  "lines": [
    {
      "text": "The cat sat on the mat",
      "syllableCount": 5,
      "stressPattern": "ðə ˈkæt ˈsæt ˈɒn ðə ˈmæt",
      "lineNumber": 1,
      "analysis": {
        "words": [
          {"word": "the", "syllables": 1, "stress": "unstressed"},
          {"word": "cat", "syllables": 1, "stress": "stressed"},
          {"word": "sat", "syllables": 1, "stress": "stressed"},
          {"word": "on", "syllables": 1, "stress": "unstressed"},
          {"word": "the", "syllables": 1, "stress": "unstressed"},
          {"word": "mat", "syllables": 1, "stress": "stressed"}
        ],
        "meter": "iambic-like",
        "endRhyme": "mat"
      }
    }
  ],
  "position": 1,
  "createdAt": "2024-01-15T10:31:00Z",
  "updatedAt": "2024-01-15T10:31:00Z",
  "suggestions": []
}
```

### PUT /verses/:id

Update verse content (triggers re-analysis).

**Request:**
```json
{
  "title": "Verse 1 - Updated",
  "lines": [
    "The dog ran through the park",
    "Chasing shadows until dark"
  ]
}
```

**Response 200:** Same structure as GET /verses/:id

### DELETE /verses/:id

Delete a verse.

**Response 204:** No content

## AI Suggestions

### POST /verses/:verseId/suggestions

Generate AI rhyme suggestions for a specific line.

**Request:**
```json
{
  "targetLineNumber": 1,
  "parameters": {
    "maxSuggestions": 8,
    "rhymeTypes": ["perfect", "near", "slant"],
    "syllableConstraint": null,
    "stressPatternMatch": false,
    "semanticContext": "playful, whimsical"
  }
}
```

**Response 201:**
```json
{
  "id": "suggestion-id-1",
  "verseId": "verse-id-1",
  "targetLineNumber": 1,
  "suggestions": [
    {
      "word": "hat",
      "rhymeType": "perfect",
      "confidence": 0.95,
      "syllableCount": 1,
      "stressPattern": "ˈhæt",
      "context": "The cat wore a red hat"
    },
    {
      "word": "bat",
      "rhymeType": "perfect", 
      "confidence": 0.92,
      "syllableCount": 1,
      "stressPattern": "ˈbæt",
      "context": "Like a bat in the night"
    },
    {
      "word": "chat",
      "rhymeType": "perfect",
      "confidence": 0.90,
      "syllableCount": 1,
      "stressPattern": "ˈʧæt",
      "context": "We stopped for a quick chat"
    }
  ],
  "parameters": {
    "maxSuggestions": 8,
    "rhymeTypes": ["perfect", "near", "slant"],
    "syllableConstraint": null,
    "stressPatternMatch": false,
    "semanticContext": "playful, whimsical"
  },
  "generatedAt": "2024-01-15T10:35:00Z"
}
```

### GET /verses/:verseId/suggestions

Get all suggestions for a verse.

**Query Parameters:**
- `lineNumber` (optional) - Filter by specific line number

**Response 200:**
```json
{
  "suggestions": [
    {
      "id": "suggestion-id-1",
      "targetLineNumber": 1,
      "suggestions": [...],
      "generatedAt": "2024-01-15T10:35:00Z"
    }
  ]
}
```

### PUT /suggestions/:id

Update suggestion parameters and regenerate.

**Request:**
```json
{
  "parameters": {
    "maxSuggestions": 5,
    "rhymeTypes": ["perfect"],
    "syllableConstraint": 2,
    "stressPatternMatch": true
  }
}
```

**Response 200:** Same structure as POST suggestions

### DELETE /suggestions/:id

Delete a specific AI suggestion.

**Response 204:** No content

## Export

### GET /sessions/:sessionId/export

Export formatted lyrics.

**Query Parameters:**
- `format` (optional: "plain", "markdown", default: "plain")
- `includeAnalysis` (optional: boolean, default: false)
- `verseSpacing` (optional: number of newlines between verses, default: 2)
- `lineSpacing` (optional: number of newlines between lines, default: 1)

**Response 200:**
```
Content-Type: text/plain

My Love Song

Verse 1:
The cat sat on the mat
Looking for a friendly chat
With whiskers long and fur so black
He's the coolest cat on the track


Verse 2:
The dog ran through the park
Chasing shadows until dark
```

**With analysis (includeAnalysis=true):**
```
Content-Type: text/plain

My Love Song

Verse 1:
The cat sat on the mat (5 syllables: ðə ˈkæt ˈsæt ˈɒn ðə ˈmæt)
Looking for a friendly chat (6 syllables: ˈlʊkɪŋ ˈfɔr ə ˈfrɛndli ˈʧæt)
```

## HTTP Status Codes

- `200` - Success
- `201` - Created
- `204` - No Content
- `400` - Bad Request (validation error)
- `404` - Not Found
- `429` - Too Many Requests (rate limiting)
- `500` - Internal Server Error
- `503` - Service Unavailable (OpenAI API down)

## Rate Limiting

- 100 requests per minute per IP for general endpoints
- 10 requests per minute per IP for AI suggestion endpoints
- Burst allowance of 20 requests

Rate limit headers included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642248000
```
