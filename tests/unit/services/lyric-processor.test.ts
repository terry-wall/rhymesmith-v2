import { LyricProcessor } from '../../../src/services/lyric-processor';

describe('LyricProcessor', () => {
  let processor: LyricProcessor;

  beforeEach(() => {
    processor = new LyricProcessor();
  });

  describe('processVerse', () => {
    it('should process simple verse correctly', async () => {
      const lines = [
        'The cat sat on the mat',
        'The dog ran to the log'
      ];
      
      const result = await processor.processVerse(lines);
      
      expect(result.lines).toHaveLength(2);
      expect(result.rhymeScheme).toBeDefined();
      expect(result.meterAnalysis).toBeDefined();
      expect(result.structuralMetrics).toBeDefined();
      expect(result.qualityScore).toBeGreaterThanOrEqual(0);
      expect(result.qualityScore).toBeLessThanOrEqual(1);
    });

    it('should handle empty verses', async () => {
      await expect(processor.processVerse([])).rejects.toThrow('Invalid verse');
    });

    it('should filter out empty lines', async () => {
      const lines = [
        'First line',
        '',
        'Third line',
        '   ',
        'Fifth line'
      ];
      
      const result = await processor.processVerse(lines);
      
      expect(result.lines.length).toBeLessThan(lines.length);
      expect(result.lines.every(line => line.line.trim().length > 0)).toBe(true);
    });

    it('should calculate structural metrics', async () => {
      const lines = [
        'Short line',
        'This is a longer line with more words',
        'Medium length line here'
      ];
      
      const result = await processor.processVerse(lines);
      
      expect(result.structuralMetrics.averageSyllables).toBeGreaterThan(0);
      expect(result.structuralMetrics.averageWords).toBeGreaterThan(0);
      expect(result.structuralMetrics.totalLines).toBe(3);
      expect(result.structuralMetrics.syllableVariance).toBeGreaterThanOrEqual(0);
    });

    it('should respect processing options', async () => {
      const lines = ['Test line one', 'Test line two'];
      
      const minimalResult = await processor.processVerse(lines, {
        analyzeSyllables: false,
        analyzeStress: false,
        analyzeRhyme: false,
        generateSuggestions: false,
        strictValidation: false
      });
      
      expect(minimalResult.rhymeScheme.quality).toBe(0);
      expect(minimalResult.meterAnalysis.meterConfidence).toBe(0);
    });

    it('should handle strict validation', async () => {
      const lines = ['Very long line that exceeds normal length limits and should trigger strict validation errors when the strict mode is enabled'];
      
      await expect(processor.processVerse(lines, {
        analyzeSyllables: true,
        analyzeStress: true,
        analyzeRhyme: true,
        generateSuggestions: false,
        strictValidation: true
      })).rejects.toThrow();
    });
  });

  describe('generateLineSuggestions', () => {
    it('should generate contextual suggestions', async () => {
      const currentLines = [
        'The sun shines bright today',
        'Birds sing in the'
      ];
      
      const suggestions = await processor.generateLineSuggestions(
        currentLines,
        1,
        { maintainMeter: true }
      );
      
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle rhyme constraints', async () => {
      const currentLines = ['The cat sat on the mat'];
      
      const suggestions = await processor.generateLineSuggestions(
        currentLines,
        1,
        { rhymeWith: 'cat' }
      );
      
      expect(Array.isArray(suggestions)).toBe(true);
      if (suggestions.length > 0) {
        expect(suggestions[0]).toHaveProperty('rhymes');
      }
    });

    it('should handle empty context', async () => {
      const suggestions = await processor.generateLineSuggestions([], 0);
      
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle syllable constraints', async () => {
      const currentLines = ['Test line'];
      
      const suggestions = await processor.generateLineSuggestions(
        currentLines,
        1,
        { targetSyllables: 5 }
      );
      
      expect(Array.isArray(suggestions)).toBe(true);
    });
  });

  describe('optimizeVerse', () => {
    it('should provide optimization suggestions', async () => {
      const lines = [
        'This line has many syllables in it',
        'Short',
        'This line also has quite a few syllables',
        'Brief'
      ];
      
      const result = await processor.optimizeVerse(lines);
      
      expect(result.originalAnalysis).toBeDefined();
      expect(Array.isArray(result.optimizationSuggestions)).toBe(true);
      expect(result.estimatedImprovement).toBeGreaterThanOrEqual(0);
      expect(result.estimatedImprovement).toBeLessThanOrEqual(1);
    });

    it('should identify syllable inconsistencies', async () => {
      const lines = [
        'Short line',
        'This is a much longer line with many more syllables'
      ];
      
      const result = await processor.optimizeVerse(lines);
      
      expect(result.optimizationSuggestions.length).toBeGreaterThan(0);
    });

    it('should handle well-structured verses', async () => {
      const lines = [
        'The cat sat on the mat so warm',
        'The dog ran through the morning storm',
        'Both pets found their peaceful place',
        'In this home filled with love and grace'
      ];
      
      const result = await processor.optimizeVerse(lines);
      
      expect(result.originalAnalysis).toBeDefined();
      expect(result.estimatedImprovement).toBeLessThan(0.3); // Should be well-structured
    });
  });
});
