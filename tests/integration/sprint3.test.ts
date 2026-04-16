import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { connectRedis, disconnectRedis } from '../../src/config/redis';
import './setup';

// Mock OpenAI to avoid real API calls in tests
vi.mock('openai', () => ({
  default: class MockOpenAI {
    chat = {
      completions: {
        create: vi.fn().mockResolvedValue({
          choices: [{
            message: {
              content: JSON.stringify({
                rhymes: [
                  { word: 'bat', type: 'perfect', confidence: 0.95 },
                  { word: 'hat', type: 'perfect', confidence: 0.92 },
                  { word: 'flat', type: 'perfect', confidence: 0.88 },
                  { word: 'chat', type: 'near', confidence: 0.75 }
                ]
              })
            }
          }]
        })
      }
    }
  }
}));

describe('Sprint 3: AI-Powered Rhyme Suggestion System', () => {
  let app: any;
  let sessionId: string;
  let verseId: string;

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    app = createApp();

    // Create test session and verse
    const sessionResponse = await request(app)
      .post('/api/v1/sessions')
      .send({
        title: 'Rhyme Test Session',
        description: 'Testing AI rhyme suggestions'
      });
    
    sessionId = sessionResponse.body.data.id;

    const verseResponse = await request(app)
      .post(`/api/v1/sessions/${sessionId}/verses`)
      .send({
        title: 'Rhyme Test Verse',
        lines: [
          'The cat sat on the mat',
          'Looking for something to catch'
        ]
      });
    
    verseId = verseResponse.body.data.id;
  });

  afterAll(async () => {
    await disconnectDatabase();
    await disconnectRedis();
  });

  describe('UAT-005: Generate AI rhyme suggestions', () => {
    it('should generate multiple rhyme options with different types and confidence scores', async () => {
      // Step 1: Create a verse with line 'The cat sat on the mat' (done in beforeAll)
      
      // Step 2: POST /api/v1/verses/{id}/suggestions targeting line 1
      const suggestionResponse = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0, // First line (0-indexed)
          parameters: {
            maxResults: 10,
            rhymeWith: 'mat'
          }
        })
        .expect(201);

      // Step 3: Verify response contains multiple rhyme options with different types
      expect(suggestionResponse.body).toMatchObject({
        success: true,
        data: {
          id: expect.any(String),
          verseId: verseId,
          targetLineNumber: 0,
          suggestions: expect.arrayContaining([
            expect.objectContaining({
              type: 'rhyme',
              word: expect.any(String),
              rhymeType: expect.any(String),
              confidence: expect.any(Number)
            })
          ]),
          parameters: expect.objectContaining({
            maxResults: 10,
            rhymeWith: 'mat'
          })
        }
      });

      // Expected: AI returns suggestions like 'hat', 'bat', 'flat' with rhyme types
      const suggestions = suggestionResponse.body.data.suggestions;
      expect(suggestions.length).toBeGreaterThan(0);
      
      // Check for expected rhyme words
      const rhymeWords = suggestions.map((s: any) => s.word);
      expect(rhymeWords).toEqual(
        expect.arrayContaining(['bat', 'hat', 'flat'])
      );

      // Verify rhyme types and confidence scores
      suggestions.forEach((suggestion: any) => {
        expect(['perfect', 'near', 'slant', 'assonance', 'consonance'])
          .toContain(suggestion.rhymeType);
        expect(suggestion.confidence).toBeGreaterThan(0);
        expect(suggestion.confidence).toBeLessThanOrEqual(1);
      });
    });

    it('should handle contextual suggestions without specific word', async () => {
      const suggestionResponse = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 1, // Second line
          parameters: {
            maxResults: 5,
            maintainMeter: true
          }
        })
        .expect(201);

      expect(suggestionResponse.body.data.suggestions).toBeDefined();
      expect(Array.isArray(suggestionResponse.body.data.suggestions)).toBe(true);
    });

    it('should cache suggestions to improve performance', async () => {
      const word = 'test';
      
      // First request
      const start1 = Date.now();
      await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: word, maxResults: 5 }
        })
        .expect(201);
      const time1 = Date.now() - start1;

      // Second request for same word should be faster (cached)
      const start2 = Date.now();
      await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: word, maxResults: 5 }
        })
        .expect(201);
      const time2 = Date.now() - start2;

      // Second request should be noticeably faster due to caching
      expect(time2).toBeLessThan(time1 * 0.5);
    });
  });

  describe('UAT-006: Customize suggestion parameters', () => {
    it('should respect parameter constraints and return filtered results', async () => {
      // Step 1: Generate initial suggestions for a verse line
      const initialResponse = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: {
            rhymeWith: 'cat',
            maxResults: 20
          }
        })
        .expect(201);

      const suggestionId = initialResponse.body.data.id;

      // Step 2: PUT /api/v1/suggestions/{id} with maxSuggestions=5 and syllableConstraint=2
      const updateResponse = await request(app)
        .put(`/api/v1/suggestions/${suggestionId}`)
        .send({
          parameters: {
            maxResults: 5,
            targetSyllables: 1  // Single syllable words only
          }
        })
        .expect(200);

      // Step 3: GET updated suggestions
      const getResponse = await request(app)
        .get(`/api/v1/verses/${verseId}/suggestions`)
        .expect(200);

      // Expected: Updated suggestions respect parameter constraints
      const updatedSuggestions = updateResponse.body.data.suggestions;
      expect(updatedSuggestions.length).toBeLessThanOrEqual(5);
      
      // All suggestions should be single syllable words
      updatedSuggestions.forEach((suggestion: any) => {
        if (suggestion.syllableCount) {
          expect(suggestion.syllableCount).toBe(1);
        }
      });
    });

    it('should filter by rhyme type', async () => {
      const response = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: {
            rhymeWith: 'love',
            rhymeType: 'perfect',
            maxResults: 10
          }
        })
        .expect(201);

      const suggestions = response.body.data.suggestions;
      suggestions.forEach((suggestion: any) => {
        expect(suggestion.rhymeType).toBe('perfect');
      });
    });
  });

  describe('Suggestion Management', () => {
    it('should retrieve all suggestions for a verse', async () => {
      // Create multiple suggestions
      await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: 'day' }
        });

      await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 1,
          parameters: { rhymeWith: 'night' }
        });

      const response = await request(app)
        .get(`/api/v1/verses/${verseId}/suggestions`)
        .expect(200);

      expect(response.body.data).toHaveLength(2);
    });

    it('should delete suggestions', async () => {
      const createResponse = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: 'delete' }
        })
        .expect(201);

      const suggestionId = createResponse.body.data.id;

      await request(app)
        .delete(`/api/v1/suggestions/${suggestionId}`)
        .expect(204);

      // Verify suggestion is deleted by checking it's not in the list
      const listResponse = await request(app)
        .get(`/api/v1/verses/${verseId}/suggestions`)
        .expect(200);

      const suggestionIds = listResponse.body.data.map((s: any) => s.id);
      expect(suggestionIds).not.toContain(suggestionId);
    });
  });

  describe('Performance and Caching', () => {
    it('should handle high volume of suggestion requests', async () => {
      const requests = Array.from({ length: 10 }, (_, i) =>
        request(app)
          .post(`/api/v1/verses/${verseId}/suggestions`)
          .send({
            targetLineNumber: 0,
            parameters: { rhymeWith: `word${i}` }
          })
      );

      const responses = await Promise.all(requests);
      responses.forEach(response => {
        expect(response.status).toBe(201);
      });
    });

    it('should handle API service outages gracefully', async () => {
      // Mock OpenAI to simulate service outage
      const originalMock = vi.mocked(require('openai').default);
      originalMock.prototype.chat.completions.create.mockRejectedValueOnce(
        new Error('Service unavailable')
      );

      const response = await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: 'fail' }
        });

      // Should handle gracefully, possibly returning cached or fallback results
      expect([201, 503]).toContain(response.status);
    });
  });

  describe('Response Time Requirements', () => {
    it('should respond within 2 seconds for suggestion generation', async () => {
      const start = Date.now();
      
      await request(app)
        .post(`/api/v1/verses/${verseId}/suggestions`)
        .send({
          targetLineNumber: 0,
          parameters: { rhymeWith: 'speed', maxResults: 5 }
        })
        .expect(201);

      const responseTime = Date.now() - start;
      expect(responseTime).toBeLessThan(2000); // Less than 2 seconds
    });
  });
});

// === FILE: tests/integration/sprint4.test.ts

```
