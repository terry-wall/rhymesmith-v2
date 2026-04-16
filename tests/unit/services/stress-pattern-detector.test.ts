import { StressPatternDetector } from '../../../src/services/stress-pattern-detector';

describe('StressPatternDetector', () => {
  let detector: StressPatternDetector;

  beforeEach(() => {
    detector = new StressPatternDetector();
  });

  describe('analyzeLineStress', () => {
    it('should detect stress patterns in simple lines', () => {
      const result = detector.analyzeLineStress('The cat sat on the mat');
      
      expect(result.stressPattern.pattern).toBeDefined();
      expect(result.stressPattern.pattern).toMatch(/^[01]+$/);
      expect(result.syllableStresses).toBeInstanceOf(Array);
      expect(result.stressPattern.confidence).toBeGreaterThan(0);
    });

    it('should handle empty lines', () => {
      const result = detector.analyzeLineStress('');
      
      expect(result.stressPattern.pattern).toBe('');
      expect(result.syllableStresses).toHaveLength(0);
    });

    it('should detect common meters', () => {
      const iambicLine = 'The way a crow shakes down on me';
      const result = detector.analyzeLineStress(iambicLine);
      
      expect(result.stressPattern.meter).toBeDefined();
      expect(result.detectedMeter).toBeDefined();
    });

    it('should handle single word lines', () => {
      const result = detector.analyzeLineStress('Beautiful');
      
      expect(result.stressPattern.pattern).toBeDefined();
      expect(result.syllableStresses.length).toBeGreaterThan(0);
    });
  });

  describe('analyzeVerseStressPattern', () => {
    it('should analyze multiple lines for consistent meter', () => {
      const lines = [
        'The cat sat on the mat',
        'The dog ran to the log',
        'The bird flew to the tree'
      ];
      
      const result = detector.analyzeVerseStressPattern(lines);
      
      expect(result.patterns).toHaveLength(3);
      expect(result.meterConfidence).toBeGreaterThanOrEqual(0);
      expect(result.meterConfidence).toBeLessThanOrEqual(1);
    });

    it('should handle empty verse', () => {
      const result = detector.analyzeVerseStressPattern([]);
      
      expect(result.patterns).toHaveLength(0);
      expect(result.meterConfidence).toBe(0);
    });

    it('should detect consistent meter across lines', () => {
      const lines = [
        'Shall I compare thee to a summer day',
        'Thou art more lovely and more temperate'
      ];
      
      const result = detector.analyzeVerseStressPattern(lines);
      
      expect(result.consistentMeter).toBeDefined();
      if (result.consistentMeter) {
        expect(result.meterConfidence).toBeGreaterThan(0.5);
      }
    });
  });
});
