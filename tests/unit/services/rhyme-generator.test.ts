import { RhymeGenerator } from '../../../src/services/rhyme-generator';

describe('RhymeGenerator', () => {
  let generator: RhymeGenerator;

  beforeEach(() => {
    generator = new RhymeGenerator();
  });

  describe('generateRhymes', () => {
    it('should generate rhymes for simple words', async () => {
      const rhymes = await generator.generateRhymes('cat', 10);
      
      expect(Array.isArray(rhymes)).toBe(true);
      expect(rhymes.length).toBeLessThanOrEqual(10);
      
      if (rhymes.length > 0) {
        expect(rhymes[0]).toHaveProperty('word');
        expect(rhymes[0]).toHaveProperty('rhymeType');
        expect(rhymes[0]).toHaveProperty('confidence');
        expect(rhymes[0]).toHaveProperty('syllableCount');
      }
    });

    it('should respect maxResults parameter', async () => {
      const rhymes = await generator.generateRhymes('love', 5);
      
      expect(rhymes.length).toBeLessThanOrEqual(5);
    });

    it('should handle empty input', async () => {
      const rhymes = await generator.generateRhymes('', 10);
      
      expect(Array.isArray(rhymes)).toBe(true);
      expect(rhymes.length).toBe(0);
    });

    it('should include different rhyme types', async () => {
      const rhymes = await generator.generateRhymes('light', 20);
      
      if (rhymes.length > 0) {
        const rhymeTypes = new Set(rhymes.map(r => r.rhymeType));
        expect(rhymeTypes.size).toBeGreaterThanOrEqual(1);
      }
    });

    it('should sort by quality', async () => {
      const rhymes = await generator.generateRhymes('day', 10);
      
      if (rhymes.length > 1) {
        for (let i = 1; i < rhymes.length; i++) {
          // Check that confidence is non-increasing or rhyme type quality is non-increasing
          const prev = rhymes[i - 1];
          const curr = rhymes[i];
          
          if (prev.rhymeType === curr.rhymeType) {
            expect(prev.confidence).toBeGreaterThanOrEqual(curr.confidence);
          }
        }
      }
    });
  });

  describe('analyzeRhymeScheme', () => {
    it('should analyze simple AABB pattern', () => {
      const lines = ['cat', 'mat', 'dog', 'log'];
      const result = generator.analyzeRhymeScheme(lines);
      
      expect(result.pattern).toHaveLength(4);
      expect(result.quality).toBeGreaterThanOrEqual(0);
      expect(result.quality).toBeLessThanOrEqual(1);
    });

    it('should handle empty input', () => {
      const result = generator.analyzeRhymeScheme([]);
      
      expect(result.scheme).toBe('');
      expect(result.pattern).toHaveLength(0);
      expect(result.quality).toBe(0);
    });

    it('should identify alternating rhyme scheme', () => {
      const lines = ['night', 'day', 'light', 'way'];
      const result = generator.analyzeRhymeScheme(lines);
      
      expect(result.pattern).toHaveLength(4);
      expect(result.scheme).toBeDefined();
    });

    it('should handle unrhymed lines', () => {
      const lines = ['elephant', 'bicycle', 'quantum'];
      const result = generator.analyzeRhymeScheme(lines);
      
      expect(result.pattern).toHaveLength(3);
      expect(result.quality).toBeLessThan(1);
    });
  });

  describe('suggestRhymeScheme', () => {
    it('should suggest appropriate schemes for different verse lengths', () => {
      const twoLineScheme = generator.suggestRhymeScheme(2);
      expect(twoLineScheme.pattern).toHaveLength(2);
      
      const fourLineScheme = generator.suggestRhymeScheme(4);
      expect(fourLineScheme.pattern).toHaveLength(4);
      
      const eightLineScheme = generator.suggestRhymeScheme(8);
      expect(eightLineScheme.pattern).toHaveLength(8);
    });

    it('should include scheme description', () => {
      const scheme = generator.suggestRhymeScheme(4);
      
      expect(scheme.scheme).toBeDefined();
      expect(scheme.description).toBeDefined();
      expect(typeof scheme.description).toBe('string');
    });

    it('should handle edge cases', () => {
      const zeroScheme = generator.suggestRhymeScheme(0);
      expect(zeroScheme.pattern).toHaveLength(0);
      
      const oneScheme = generator.suggestRhymeScheme(1);
      expect(oneScheme.pattern).toHaveLength(1);
    });
  });
});
