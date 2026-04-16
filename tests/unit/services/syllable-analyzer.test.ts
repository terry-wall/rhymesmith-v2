import { SyllableAnalyzer } from '../../../src/services/syllable-analyzer';

describe('SyllableAnalyzer', () => {
  let analyzer: SyllableAnalyzer;

  beforeEach(() => {
    analyzer = new SyllableAnalyzer();
  });

  describe('analyzeLine', () => {
    it('should count syllables correctly for simple words', () => {
      const result = analyzer.analyzeLine('The cat sat');
      
      expect(result.count).toBe(3);
      expect(result.breakdown).toHaveLength(3);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle empty lines', () => {
      const result = analyzer.analyzeLine('');
      
      expect(result.count).toBe(0);
      expect(result.breakdown).toHaveLength(0);
    });

    it('should handle lines with punctuation', () => {
      const result = analyzer.analyzeLine('Hello, world!');
      
      expect(result.count).toBeGreaterThan(0);
      expect(result.breakdown.length).toBeGreaterThan(0);
    });

    it('should handle multi-syllable words', () => {
      const result = analyzer.analyzeLine('beautiful harmony');
      
      expect(result.count).toBeGreaterThanOrEqual(5); // beautiful=3, harmony=3
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle contractions', () => {
      const result = analyzer.analyzeLine("I don't know");
      
      expect(result.count).toBeGreaterThan(0);
      expect(result.breakdown.some(item => item.includes("don't"))).toBe(true);
    });
  });

  describe('analyzeWord', () => {
    it('should analyze single syllable words', () => {
      const result = analyzer.analyzeWord('cat');
      
      expect(result.count).toBe(1);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should analyze multi-syllable words', () => {
      const result = analyzer.analyzeWord('wonderful');
      
      expect(result.count).toBeGreaterThan(1);
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should handle empty input', () => {
      const result = analyzer.analyzeWord('');
      
      expect(result.count).toBe(1); // Ensure at least 1 syllable
    });

    it('should handle words with special characters', () => {
      const result = analyzer.analyzeWord("can't");
      
      expect(result.count).toBeGreaterThan(0);
    });
  });

  describe('compareLineSyllables', () => {
    it('should identify consistent syllable patterns', () => {
      const lines = [
        'The cat sat on the mat',
        'The dog ran to the log'
      ];
      
      const result = analyzer.compareLineSyllables(lines);
      
      expect(result.syllableCounts).toHaveLength(2);
      expect(result.isConsistent).toBeDefined();
      expect(result.variance).toBeGreaterThanOrEqual(0);
    });

    it('should handle empty lines array', () => {
      const result = analyzer.compareLineSyllables([]);
      
      expect(result.syllableCounts).toHaveLength(0);
      expect(result.variance).toBe(0);
    });

    it('should calculate variance correctly', () => {
      const lines = [
        'Hi', // 1 syllable
        'Hello there', // 3 syllables
        'Wonderful day' // 4 syllables
      ];
      
      const result = analyzer.compareLineSyllables(lines);
      
      expect(result.variance).toBeGreaterThan(0);
      expect(result.isConsistent).toBe(false);
    });
  });
});
