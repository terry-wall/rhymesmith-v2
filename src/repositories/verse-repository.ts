import { PrismaClient, Verse } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateVerseData {
  sessionId: string;
  title?: string;
  lines: string[];
  position: number;
}

export interface UpdateVerseData {
  title?: string;
  lines?: string[];
  position?: number;
}

export class VerseRepository {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = prisma;
  }

  public async create(data: CreateVerseData): Promise<Verse> {
    return this.prisma.verse.create({
      data: {
        sessionId: data.sessionId,
        title: data.title,
        lines: data.lines,
        position: data.position
      }
    });
  }

  public async findById(id: string): Promise<Verse | null> {
    return this.prisma.verse.findUnique({
      where: { id }
    });
  }

  public async findBySessionId(sessionId: string): Promise<Verse[]> {
    return this.prisma.verse.findMany({
      where: { sessionId },
      orderBy: { position: 'asc' }
    });
  }

  public async update(id: string, data: UpdateVerseData): Promise<Verse | null> {
    try {
      return await this.prisma.verse.update({
        where: { id },
        data: {
          ...data,
          updatedAt: new Date()
        }
      });
    } catch (error) {
      return null;
    }
  }

  public async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.verse.delete({
        where: { id }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  public async getMaxPosition(sessionId: string): Promise<number | null> {
    const result = await this.prisma.verse.aggregate({
      where: { sessionId },
      _max: { position: true }
    });

    return result._max.position;
  }

  public async reorderVerses(sessionId: string, versePositions: Array<{ id: string; position: number }>): Promise<boolean> {
    try {
      const updates = versePositions.map(({ id, position }) =>
        this.prisma.verse.update({
          where: { id },
          data: { position }
        })
      );

      await Promise.all(updates);
      return true;
    } catch (error) {
      return false;
    }
  }

  public async findByIdWithSuggestions(id: string): Promise<Verse & { suggestions: any[] } | null> {
    return this.prisma.verse.findUnique({
      where: { id },
      include: {
        suggestions: {
          orderBy: { generatedAt: 'desc' }
        }
      }
    });
  }
}
