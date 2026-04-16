import { Request, Response, NextFunction } from 'express';
import { SuggestionRepository } from '../repositories/suggestion-repository';
import { VerseRepository } from '../repositories/verse-repository';
import { RhymeGenerator } from '../services/rhyme-generator';
import { LyricProcessor } from '../services/lyric-processor';
import { logger } from '../utils/logger';
import { z } from 'zod';

const generateSuggestionsSchema = z.object({
  targetLineNumber: z.number().int().min(0),
  parameters: z.object({
    rhymeType: z.enum(['perfect', 'slant', 'assonance', 'consonance']).optional(),
    maxResults: z.number().int().min(1).max(50).default(20),
    maintainMeter: z.boolean().default(false),
    targetSyllables: z.number().int().min(1).max(20).optional(),
    rhymeWith: z.string().optional()
  }).default({})
});

const updateSuggestionSchema = z.object({
  parameters: z.object({
    rhymeType: z.enum(['perfect', 'slant', 'assonance', 'consonance']).optional(),
    maxResults: z.number().int().min(1).max(50).optional(),
    maintainMeter: z.boolean().optional(),
    targetSyllables: z.number().int().min(1).max(20).optional(),
    rhymeWith: z.string().optional()
  })
});

export class SuggestionController {
  private suggestionRepository: SuggestionRepository;
  private verseRepository: VerseRepository;
  private rhymeGenerator: RhymeGenerator;
  private lyricProcessor: LyricProcessor;

  constructor() {
    this.suggestionRepository = new SuggestionRepository();
    this.verseRepository = new VerseRepository();
    this.rhymeGenerator = new RhymeGenerator();
    this.lyricProcessor = new LyricProcessor();
  }

  public generateSuggestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: verseId } = req.params;
      const { targetLineNumber, parameters } = generateSuggestionsSchema.parse(req.body);
      
      // Verify verse exists
      const verse = await this.verseRepository.findById(verseId);
      if (!verse) {
        res.status(404).json({
          success: false,
          error: 'Verse not found'
        });
        return;
      }

      const lines = verse.lines as string[] || [];
      
      // Generate suggestions based on parameters
      let suggestions: any[] = [];
      
      if (parameters.rhymeWith) {
        // Generate rhymes for specific word
        const rhymes = await this.rhymeGenerator.generateRhymes(
          parameters.rhymeWith, 
          parameters.maxResults
        );
        
        suggestions = rhymes.map(rhyme => ({
          type: 'rhyme',
          word: rhyme.word,
          rhymeType: rhyme.rhymeType,
          confidence: rhyme.confidence,
          syllableCount: rhyme.syllableCount
        }));
      } else {
        // Generate contextual suggestions
        const lineSuggestions = await this.lyricProcessor.generateLineSuggestions(
          lines,
          targetLineNumber,
          {
            maintainMeter: parameters.maintainMeter,
            targetSyllables: parameters.targetSyllables
          }
        );
        
        suggestions = lineSuggestions.flatMap(suggestion => 
          suggestion.rhymes.map(rhyme => ({
            type: 'rhyme',
            word: rhyme.word,
            rhymeType: rhyme.rhymeType,
            confidence: rhyme.confidence,
            syllableCount: rhyme.syllableCount,
            rhymeScheme: suggestion.rhymeScheme
          }))
        );
      }

      // Filter by rhyme type if specified
      if (parameters.rhymeType) {
        suggestions = suggestions.filter(s => s.rhymeType === parameters.rhymeType);
      }

      // Save suggestions to database
      const savedSuggestion = await this.suggestionRepository.create({
        verseId,
        targetLineNumber,
        suggestions: suggestions.slice(0, parameters.maxResults),
        parameters
      });

      logger.info(`Generated ${suggestions.length} suggestions for verse: ${verseId}`);

      res.status(201).json({
        success: true,
        data: savedSuggestion
      });
    } catch (error) {
      next(error);
    }
  };

  public getSuggestions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: verseId } = req.params;
      
      // Verify verse exists
      const verse = await this.verseRepository.findById(verseId);
      if (!verse) {
        res.status(404).json({
          success: false,
          error: 'Verse not found'
        });
        return;
      }

      const suggestions = await this.suggestionRepository.findByVerseId(verseId);

      res.json({
        success: true,
        data: suggestions
      });
    } catch (error) {
      next(error);
    }
  };

  public updateSuggestion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const { parameters } = updateSuggestionSchema.parse(req.body);
      
      const suggestion = await this.suggestionRepository.findById(id);
      if (!suggestion) {
        res.status(404).json({
          success: false,
          error: 'Suggestion not found'
        });
        return;
      }

      // Regenerate suggestions with new parameters
      const verse = await this.verseRepository.findById(suggestion.verseId);
      if (!verse) {
        res.status(404).json({
          success: false,
          error: 'Associated verse not found'
        });
        return;
      }

      const lines = verse.lines as string[] || [];
      const mergedParameters = { ...suggestion.parameters, ...parameters };
      
      let newSuggestions: any[] = [];
      
      if (mergedParameters.rhymeWith) {
        const rhymes = await this.rhymeGenerator.generateRhymes(
          mergedParameters.rhymeWith,
          mergedParameters.maxResults || 20
        );
        
        newSuggestions = rhymes.map(rhyme => ({
          type: 'rhyme',
          word: rhyme.word,
          rhymeType: rhyme.rhymeType,
          confidence: rhyme.confidence,
          syllableCount: rhyme.syllableCount
        }));
      }

      const updatedSuggestion = await this.suggestionRepository.update(id, {
        suggestions: newSuggestions,
        parameters: mergedParameters
      });

      logger.info(`Updated suggestion: ${id}`);

      res.json({
        success: true,
        data: updatedSuggestion
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteSuggestion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const deleted = await this.suggestionRepository.delete(id);
      
      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Suggestion not found'
        });
        return;
      }
      
      logger.info(`Deleted suggestion: ${id}`);
      
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
