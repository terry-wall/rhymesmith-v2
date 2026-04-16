import { Request, Response, NextFunction } from 'express';
import { SessionController } from '../../../src/controllers/session-controller';
import { mockPrisma } from '../../setup';

describe('SessionController', () => {
  let controller: SessionController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    controller = new SessionController();
    mockRequest = {};
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };
    mockNext = jest.fn();
  });

  describe('createSession', () => {
    it('should create a new session successfully', async () => {
      const sessionData = {
        id: 'test-id',
        title: 'Test Song',
        description: 'A test song',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRequest.body = {
        title: 'Test Song',
        description: 'A test song',
      };

      mockPrisma.lyricSession.create.mockResolvedValue(sessionData);

      await controller.createSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPrisma.lyricSession.create).toHaveBeenCalledWith({
        data: {
          title: 'Test Song',
          description: 'A test song',
        }
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: sessionData,
      });
    });

    it('should handle validation errors', async () => {
      mockRequest.body = {
        title: '', // Invalid: empty title
      };

      await controller.createSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should handle database errors', async () => {
      mockRequest.body = {
        title: 'Test Song',
      };

      mockPrisma.lyricSession.create.mockRejectedValue(new Error('Database error'));

      await controller.createSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should handle missing required fields', async () => {
      mockRequest.body = {}; // Missing title

      await controller.createSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('getSession', () => {
    it('should retrieve session successfully', async () => {
      const sessionData = {
        id: 'test-id',
        title: 'Test Song',
        description: 'A test song',
        createdAt: new Date(),
        updatedAt: new Date(),
        verses: [
          {
            id: 'verse-1',
            sessionId: 'test-id',
            title: 'Verse 1',
            lines: ['Line 1', 'Line 2'],
            position: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        ]
      };

      mockRequest.params = { id: 'test-id' };
      mockPrisma.lyricSession.findUnique.mockResolvedValue(sessionData);

      await controller.getSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPrisma.lyricSession.findUnique).toHaveBeenCalledWith({
        where: { id: 'test-id' },
        include: {
          verses: {
            orderBy: { position: 'asc' }
          }
        }
      });
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: expect.objectContaining({
          id: 'test-id',
          title: 'Test Song',
        }),
      });
    });

    it('should handle session not found', async () => {
      mockRequest.params = { id: 'nonexistent-id' };
      mockPrisma.lyricSession.findUnique.mockResolvedValue(null);

      await controller.getSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: 'Session not found',
      });
    });

    it('should handle database errors', async () => {
      mockRequest.params = { id: 'test-id' };
      mockPrisma.lyricSession.findUnique.mockRejectedValue(new Error('Database error'));

      await controller.getSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('updateSession', () => {
    it('should update session successfully', async () => {
      const updatedSession = {
        id: 'test-id',
        title: 'Updated Song',
        description: 'Updated description',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRequest.params = { id: 'test-id' };
      mockRequest.body = {
        title: 'Updated Song',
        description: 'Updated description',
      };

      mockPrisma.lyricSession.update.mockResolvedValue(updatedSession);

      await controller.updateSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPrisma.lyricSession.update).toHaveBeenCalledWith({
        where: { id: 'test-id' },
        data: {
          title: 'Updated Song',
          description: 'Updated description',
          updatedAt: expect.any(Date),
        }
      });
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: updatedSession,
      });
    });

    it('should handle session not found', async () => {
      mockRequest.params = { id: 'nonexistent-id' };
      mockRequest.body = { title: 'Updated Song' };

      mockPrisma.lyricSession.update.mockRejectedValue({ code: 'P2025' });

      await controller.updateSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
    });

    it('should validate update data', async () => {
      mockRequest.params = { id: 'test-id' };
      mockRequest.body = {
        title: 'x'.repeat(300), // Too long
      };

      await controller.updateSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('deleteSession', () => {
    it('should delete session successfully', async () => {
      mockRequest.params = { id: 'test-id' };
      mockPrisma.lyricSession.delete.mockResolvedValue({});

      await controller.deleteSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPrisma.lyricSession.delete).toHaveBeenCalledWith({
        where: { id: 'test-id' }
      });
      expect(mockResponse.status).toHaveBeenCalledWith(204);
    });

    it('should handle session not found', async () => {
      mockRequest.params = { id: 'nonexistent-id' };
      mockPrisma.lyricSession.delete.mockRejectedValue({ code: 'P2025' });

      await controller.deleteSession(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(404);
    });
  });

  describe('listSessions', () => {
    it('should list sessions with pagination', async () => {
      const sessions = [
        {
          id: 'session-1',
          title: 'Song 1',
          description: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'session-2',
          title: 'Song 2',
          description: 'Description 2',
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      ];

      mockRequest.query = { page: '1', limit: '10' };
      mockPrisma.lyricSession.findMany.mockResolvedValue(sessions);
      mockPrisma.lyricSession.count.mockResolvedValue(2);

      await controller.listSessions(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockPrisma.lyricSession.findMany).toHaveBeenCalledWith({
        skip: 0,

```typescript
