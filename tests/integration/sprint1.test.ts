import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { connectRedis, disconnectRedis } from '../../src/config/redis';
import './setup';

describe('Sprint 1: Core Infrastructure & Session Management', () => {
  let app: any;

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    app = createApp();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await disconnectRedis();
  });

  describe('UAT-001: Create and retrieve lyric session', () => {
    it('should create a new session and retrieve it with all data intact', async () => {
      // Step 1: POST /api/v1/sessions with title 'My Song' and description 'A love ballad'
      const createResponse = await request(app)
        .post('/api/v1/sessions')
        .send({
          title: 'My Song',
          description: 'A love ballad'
        })
        .expect(201);

      // Step 2: Verify response contains session ID and 201 status
      expect(createResponse.body).toMatchObject({
        success: true,
        data: {
          id: expect.any(String),
          title: 'My Song',
          description: 'A love ballad',
          createdAt: expect.any(String),
          updatedAt: expect.any(String)
        }
      });

      const sessionId = createResponse.body.data.id;

      // Step 3: GET /api/v1/sessions/{id} using returned ID
      const getResponse = await request(app)
        .get(`/api/v1/sessions/${sessionId}`)
        .expect(200);

      // Expected: Session is created, stored, and retrieved with all original data intact
      expect(getResponse.body).toMatchObject({
        success: true,
        data: {
          id: sessionId,
          title: 'My Song',
          description: 'A love ballad',
          verses: []
        }
      });

      expect(new Date(getResponse.body.data.createdAt)).toBeInstanceOf(Date);
      expect(new Date(getResponse.body.data.updatedAt)).toBeInstanceOf(Date);
    });

    it('should handle missing required fields', async () => {
      await request(app)
        .post('/api/v1/sessions')
        .send({
          description: 'Missing title'
        })
        .expect(400);
    });

    it('should handle non-existent session retrieval', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await request(app)
        .get(`/api/v1/sessions/${fakeId}`)
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Session not found'
      });
    });
  });

  describe('UAT-002: Update session metadata', () => {
    it('should update session title and reflect timestamp changes', async () => {
      // Step 1: Create a session using POST endpoint
      const createResponse = await request(app)
        .post('/api/v1/sessions')
        .send({
          title: 'Original Title',
          description: 'Original description'
        })
        .expect(201);

      const sessionId = createResponse.body.data.id;
      const originalUpdatedAt = createResponse.body.data.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      // Step 2: PUT /api/v1/sessions/{id} with updated title 'My Updated Song'
      const updateResponse = await request(app)
        .put(`/api/v1/sessions/${sessionId}`)
        .send({
          title: 'My Updated Song'
        })
        .expect(200);

      expect(updateResponse.body).toMatchObject({
        success: true,
        data: {
          id: sessionId,
          title: 'My Updated Song',
          description: 'Original description'
        }
      });

      // Step 3: GET /api/v1/sessions/{id} to verify changes
      const getResponse = await request(app)
        .get(`/api/v1/sessions/${sessionId}`)
        .expect(200);

      // Expected: Session title is updated and updatedAt timestamp reflects change
      expect(getResponse.body.data.title).toBe('My Updated Song');
      expect(getResponse.body.data.description).toBe('Original description');
      expect(new Date(getResponse.body.data.updatedAt).getTime())
        .toBeGreaterThan(new Date(originalUpdatedAt).getTime());
    });

    it('should handle partial updates', async () => {
      const createResponse = await request(app)
        .post('/api/v1/sessions')
        .send({
          title: 'Test Title',
          description: 'Test description'
        })
        .expect(201);

      const sessionId = createResponse.body.data.id;

      // Update only description
      await request(app)
        .put(`/api/v1/sessions/${sessionId}`)
        .send({
          description: 'Updated description only'
        })
        .expect(200);

      const getResponse = await request(app)
        .get(`/api/v1/sessions/${sessionId}`)
        .expect(200);

      expect(getResponse.body.data.title).toBe('Test Title');
      expect(getResponse.body.data.description).toBe('Updated description only');
    });
  });

  describe('Health Check Endpoint', () => {
    it('should return healthy status with all services connected', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);

      expect(response.body).toMatchObject({
        status: 'healthy',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        version: expect.any(String),
        database: 'connected'
      });
    });
  });

  describe('Session Listing', () => {
    it('should list sessions with default pagination', async () => {
      // Create multiple sessions
      await Promise.all([
        request(app).post('/api/v1/sessions').send({ title: 'Session 1' }),
        request(app).post('/api/v1/sessions').send({ title: 'Session 2' }),
        request(app).post('/api/v1/sessions').send({ title: 'Session 3' })
      ]);

      const response = await request(app)
        .get('/api/v1/sessions')
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: expect.any(Array),
        pagination: {
          page: 1,
          limit: 10,
          total: 3,
          pages: 1
        }
      });

      expect(response.body.data).toHaveLength(3);
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app)
        .get('/api/v1/nonexistent')
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Not Found',
        message: 'The requested resource was not found',
        path: '/api/v1/nonexistent'
      });
    });

    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/v1/sessions')
        .set('Content-Type', 'application/json')
        .send('{"title": "test"')
        .expect(400);

      expect(response.body.error).toBeDefined();
    });
  });
});
