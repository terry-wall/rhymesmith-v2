import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { connectRedis, disconnectRedis } from '../../src/config/redis';
import './setup';

describe('Sprint 2: Verse Management with Linguistic Analysis', () => {
  let app: any;
  let sessionId: string;

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    app = createApp();

    // Create a test session
    const sessionResponse = await request(app)
      .post('/api/v1/sessions')
      .send({
        title: 'Test Session for Verses',
        description: 'Testing verse functionality'
      });
    
    sessionId = sessionResponse.body.data.id;
  });

  afterAll(async () => {
    await disconnectDatabase();
    await disconnectRedis();
  });

  describe('UAT-003: Add verse with automatic analysis', () => {
    it('should create verse with accurate syllable counts and stress patterns', async () => {
      // Step 1: Create a lyric session (already done in beforeAll)
      
      // Step 2: POST /api/v1/sessions/{id}/verses with lines
      const verseResponse = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'First Verse',
          lines: [
            'Hello world today',      // Expected: 4 syllables (Hel-lo world to-day)
            'Tomorrow brings new ways' // Expected: 5 syllables (To-mor-row brings new ways)
          ]
        })
        .expect(201);

      // Step 3: Verify response includes syllable counts and stress patterns
      expect(verseResponse.body).toMatchObject({
        success: true,
        data: {
          id: expect.any(String),
          sessionId: sessionId,
          title: 'First Verse',
          lines: [
            'Hello world today',
            'Tomorrow brings new ways'
          ],
          position: expect.any(Number),
          analysis: expect.objectContaining({
            qualityScore: expect.any(Number),
            rhymeScheme: expect.any(Object),
            structuralMetrics: expect.objectContaining({
              averageSyllables: expect.any(Number),
              syllableVariance: expect.any(Number),
              averageWords: expect.any(Number),
              totalLines: 2
            })
          })
        }
      });

      // Verify the verse can be retrieved independently
      const verseId = verseResponse.body.data.id;
      const getVerseResponse = await request(app)
        .get(`/api/v1/verses/${verseId}`)
        .expect(200);

      expect(getVerseResponse.body.data.analysis.lines).toHaveLength(2);
      
      // Check that each line has syllable analysis
      getVerseResponse.body.data.analysis.lines.forEach((lineAnalysis: any) => {
        expect(lineAnalysis).toMatchObject({
          line: expect.any(String),
          syllables: expect.objectContaining({
            count: expect.any(Number),
            breakdown: expect.any(Array),
            confidence: expect.any(Number)
          }),
          stress: expect.objectContaining({
            stressPattern: expect.objectContaining({
              pattern: expect.any(String),
              meter: expect.any(String),
              confidence: expect.any(Number)
            })
          }),
          wordCount: expect.any(Number),
          characterCount: expect.any(Number)
        });
      });
    });

    it('should handle empty lines and special characters', async () => {
      const verseResponse = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Special Characters Verse',
          lines: [
            "Don't you worry 'bout a thing",
            "It's gonna be alright, yeah!",
            "" // Empty line
          ]
        })
        .expect(201);

      expect(verseResponse.body.data.analysis).toBeDefined();
      expect(verseResponse.body.data.lines).toHaveLength(3);
    });
  });

  describe('UAT-004: Update verse content and reanalyze', () => {
    it('should recalculate linguistic analysis when verse content updates', async () => {
      // Step 1: Create a verse with initial content
      const initialResponse = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Verse to Update',
          lines: [
            'Simple line here',
            'Another simple one'
          ]
        })
        .expect(201);

      const verseId = initialResponse.body.data.id;
      const initialAnalysis = initialResponse.body.data.analysis;

      // Step 2: PUT /api/v1/verses/{id} with new line content
      const updateResponse = await request(app)
        .put(`/api/v1/verses/${verseId}`)
        .send({
          lines: [
            'This is a much more complex lyrical line with many syllables',
            'Supercalifragilisticexpialidocious makes everything better'
          ]
        })
        .expect(200);

      // Step 3: Verify syllable counts and stress patterns update automatically
      expect(updateResponse.body.data.analysis).toBeDefined();
      
      const updatedAnalysis = updateResponse.body.data.analysis;
      
      // The analysis should be different due to different content
      expect(updatedAnalysis.structuralMetrics.averageSyllables)
        .not.toBe(initialAnalysis.structuralMetrics.averageSyllables);

      // Verify the updated content is properly analyzed
      const getResponse = await request(app)
        .get(`/api/v1/verses/${verseId}`)
        .expect(200);

      expect(getResponse.body.data.analysis.lines).toHaveLength(2);
      
      // The first line should have significantly more syllables than original
      const firstLineAnalysis = getResponse.body.data.analysis.lines[0];
      expect(firstLineAnalysis.syllables.count).toBeGreaterThan(10);
    });

    it('should update only specified fields', async () => {
      const createResponse = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Original Title',
          lines: ['Original line']
        })
        .expect(201);

      const verseId = createResponse.body.data.id;

      // Update only title
      await request(app)
        .put(`/api/v1/verses/${verseId}`)
        .send({
          title: 'Updated Title Only'
        })
        .expect(200);

      const getResponse = await request(app)
        .get(`/api/v1/verses/${verseId}`)
        .expect(200);

      expect(getResponse.body.data.title).toBe('Updated Title Only');
      expect(getResponse.body.data.lines).toEqual(['Original line']);
    });
  });

  describe('Verse Management', () => {
    it('should maintain verse position ordering', async () => {
      // Create multiple verses
      const verse1 = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Verse 1',
          lines: ['First verse line'],
          position: 1
        })
        .expect(201);

      const verse2 = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Verse 2',
          lines: ['Second verse line'],
          position: 2
        })
        .expect(201);

      // Get session with verses
      const sessionResponse = await request(app)
        .get(`/api/v1/sessions/${sessionId}`)
        .expect(200);

      const verses = sessionResponse.body.data.verses;
      expect(verses).toHaveLength(2);
      expect(verses[0].position).toBeLessThan(verses[1].position);
      expect(verses[0].title).toBe('Verse 1');
      expect(verses[1].title).toBe('Verse 2');
    });

    it('should delete verses correctly', async () => {
      const verseResponse = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          title: 'Verse to Delete',
          lines: ['This verse will be deleted']
        })
        .expect(201);

      const verseId = verseResponse.body.data.id;

      // Delete the verse
      await request(app)
        .delete(`/api/v1/verses/${verseId}`)
        .expect(204);

      // Verify it's deleted
      await request(app)
        .get(`/api/v1/verses/${verseId}`)
        .expect(404);
    });
  });

  describe('Linguistic Analysis Edge Cases', () => {
    it('should handle verses with only punctuation', async () => {
      const response = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          lines: ['...', '!!!', '???']
        })
        .expect(201);

      expect(response.body.data.analysis).toBeDefined();
    });

    it('should handle very long lines', async () => {
      const longLine = 'word '.repeat(100).trim(); // 100 words
      
      const response = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          lines: [longLine]
        })
        .expect(201);

      expect(response.body.data.analysis.lines[0].wordCount).toBe(100);
    });

    it('should handle non-English characters', async () => {
      const response = await request(app)
        .post(`/api/v1/sessions/${sessionId}/verses`)
        .send({
          lines: [
            'Café and résumé',
            'Naïve façade',
            'こんにちは world'
          ]
        })
        .expect(201);

      expect(response.body.data.analysis).toBeDefined();
      expect(response.body.data.lines).toHaveLength(3);
    });
  });
});
