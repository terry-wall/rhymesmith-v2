import { PrismaClient, LyricSession, Verse } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateSessionData {
  title: string;
  description?: string;
}

export interface UpdateSessionData {
  title?: string;
  description?: string;
}

export interface FindManyOptions {
  page: number;
  limit: number;
}

export interface SessionWithVerses extends LyricSession {
  verses: Verse[];
}

export class SessionRepository {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = prisma;
  }

  public async create(data: CreateSessionData): Promise<LyricSession> {
    return this.prisma.lyricSession.create({
      data: {
        title: data.title,
        description: data.description
      }
    });
  }

  public async findById(id: string): Promise<LyricSession | null> {
    return this.prisma.lyricSession.findUnique({
      where: { id }
    });
  }

  public async findByIdWithVerses(id: string): Promise<SessionWithVerses | null> {
    return this.prisma.lyricSession.findUnique({
      where: { id },
      include: {
        verses: {
          orderBy: { position: 'asc' }
        }
      }
    });
  }

  public async update(id: string, data: UpdateSessionData): Promise<LyricSession | null> {
    try {
      return await this.prisma.lyricSession.update({
        where: { id },
        data: {
          title: data.title,
          description: data.description,
          updatedAt: new Date()
        }
      });
    } catch (error) {
      return null;
    }
  }

  public async delete(id: string): Promise<boolean> {
    try {
      await this.prisma.lyricSession.delete({
        where: { id }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  public async findMany(options: FindManyOptions): Promise<{ sessions: LyricSession[]; total: number }> {
    const skip = (options.page - 1) * options.limit;

    const [sessions, total] = await Promise.all([
      this.prisma.lyricSession.findMany({
        skip,
        take: options.limit,
        orderBy: { updatedAt: 'desc' }
      }),
      this.prisma.lyricSession.count()
    ]);

    return { sessions, total };
  }

  public async getSessionStats(id: string): Promise<{
    verseCount: number;
    totalLines: number;
    lastUpdated: Date;
  } | null> {
    const session = await this.prisma.lyricSession.findUnique({
      where: { id },
      include: {
        verses: true
      }
    });

    if (!session) return null;

    const totalLines = session.verses.reduce((count, verse) => {
      if (verse.lines && Array.isArray(verse.lines)) {
        return count + (verse.lines as string[]).length;
      }
      return count;
    }, 0);

    return {
      verseCount: session.verses.length,
      totalLines,
      lastUpdated: session.updatedAt
    };
  }
}
