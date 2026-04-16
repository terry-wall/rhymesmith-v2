import { PrismaClient, AISuggestion } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateSuggestionData {
  verseId: string;
  targetLineNumber: number;
  suggestions: any[];
  parameters: any;
}

export interface UpdateSuggestionData {
  suggestions?: any[];
  parameters?: any;
}

export class SuggestionRepository {
  private prisma: PrismaClient;

```typescript
