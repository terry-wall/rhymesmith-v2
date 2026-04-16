import { PhoneticUtils } from '../utils/phonetic-utils';

export interface StressPattern {
  pattern: string; // e.g., "10101010" where 1=stressed, 0=unstressed
  meter: string; // e.g., "iambic pentameter"
  confidence: number;
}

export interface LineStressAnalysis {
  stressPattern: StressPattern;
  syllableStresses: boolean[];
  detectedMeter?: string;
}

export class StressPatternDetector {
  private phoneticUtils: PhoneticUtils;
  private commonMeters: Map<string, string>;

  constructor() {
    this.phoneticUtils = new PhoneticUtils();
    this.initializeCommonMeters();
  }

  public analyzeLineStress(line: string): LineStressAnalysis {
    const words = this.extractWords(line);
    const syllableStresses: boolean[] = [];
    
    for (const word of words) {
      const wordStresses = this.getWordStresses(word);
      syllableStresses.push(...wordStresses);
    }

    const pattern = syllableStresses.map(stressed => stressed ? '1' : '0').join('');
    const detectedMeter = this.detectMeter(pattern);
    
    return {
      stressPattern: {
        pattern,
        meter: detectedMeter || 'free verse',
        confidence: this.calculatePatternConfidence(pattern, detectedMeter)
      },
      syllableStresses,
      detectedMeter
    };
  }

  public analyzeVerseStressPattern(lines: string[]): {
    patterns: LineStressAnalysis[];
    consistentMeter?: string;
    meterConfidence: number;
  } {
    const patterns = lines.map(line => this.analyzeLineStress(line));
    const meters = patterns
      .map(p => p.detectedMeter)
      .filter(m => m && m !== 'free verse');

    const consistentMeter = this.findConsistentMeter(meters);
    const meterConfidence = this.calculateMeterConsistency(patterns, consistentMeter);

    return {
      patterns,
      consistentMeter,
      meterConfidence
    };
  }

  private getWordStresses(word: string): boolean[] {
    const cleanWord = word.replace(/[^\w']/g, '').toLowerCase();
    
    // Get phonetic stress pattern
    const phoneticStresses = this.phoneticUtils.getStressPattern(cleanWord);
    if (phoneticStresses.length > 0) {
      return phoneticStresses;
    }

    // Fallback to simple heuristics
    return this.applyStressHeuristics(cleanWord);
  }

  private applyStressHeuristics(word: string): boolean[] {
    const syllableCount = Math.max(1, word.length / 3); // rough estimate
    
    if (syllableCount === 1) {
      return [true]; // Monosyllabic words are typically stressed
    }
    
    if (syllableCount === 2) {
      // Two-syllable words: first syllable usually stressed
      return [true, false];
    }
    
    // Multi-syllable: stress every other syllable starting with first
    const stresses: boolean[] = [];
    for (let i = 0; i < syllableCount; i++) {
      stresses.push(i % 2 === 0);
    }
    
    return stresses;
  }

  private detectMeter(pattern: string): string | undefined {
    for (const [meterPattern, meterName] of this.commonMeters) {
      if (this.patternMatches(pattern, meterPattern)) {
        return meterName;
      }
    }
    return undefined;
  }

  private patternMatches(pattern: string, meterPattern: string): boolean {
    const repeatLength = meterPattern.length;
    if (pattern.length < repeatLength) return false;

    for (let i = 0; i < pattern.length; i++) {
      const expectedChar = meterPattern[i % repeatLength];
      if (pattern[i] !== expectedChar) {
        return false;
      }
    }
    return true;
  }

  private calculatePatternConfidence(pattern: string, detectedMeter?: string): number {
    if (!detectedMeter) return 0.3;
    
    const regularityScore = this.calculatePatternRegularity(pattern);
    const meterMatchScore = detectedMeter !== 'free verse' ? 0.8 : 0.3;
    
    return (regularityScore + meterMatchScore) / 2;
  }

  private calculatePatternRegularity(pattern: string): number {
    if (pattern.length < 4) return 0.5;
    
    // Check for repeating patterns
    for (let patternLength = 2; patternLength <= pattern.length / 2; patternLength++) {
      const subPattern = pattern.substring(0, patternLength);
      let matches = 0;
      
      for (let i = 0; i < pattern.length - patternLength + 1; i += patternLength) {
        const segment = pattern.substring(i, i + patternLength);
        if (segment === subPattern) matches++;
      }
      
      const expectedRepeats = Math.floor(pattern.length / patternLength);
      if (matches / expectedRepeats > 0.8) {
        return 0.9;
      }
    }
    
    return 0.4;
  }

  private findConsistentMeter(meters: (string | undefined)[]): string | undefined {
    const meterCounts = new Map<string, number>();
    
    for (const meter of meters) {
      if (meter) {
        meterCounts.set(meter, (meterCounts.get(meter) || 0) + 1);
      }
    }
    
    let mostCommon: string | undefined;
    let maxCount = 0;
    
    for (const [meter, count] of meterCounts) {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = meter;
      }
    }
    
    return maxCount >= meters.length * 0.6 ? mostCommon : undefined;
  }

  private calculateMeterConsistency(patterns: LineStressAnalysis[], consistentMeter?: string): number {
    if (!consistentMeter) return 0;
    
    const matchingLines = patterns.filter(p => p.detectedMeter === consistentMeter).length;
    return matchingLines / patterns.length;
  }

  private extractWords(line: string): string[] {
    return line
      .toLowerCase()
      .replace(/[^\w\s']/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }

  private initializeCommonMeters(): void {
    this.commonMeters = new Map([
      ['01010101', 'iambic tetrameter'],
      ['0101010101', 'iambic pentameter'],
      ['10101010', 'trochaic tetrameter'],
      ['1010101010', 'trochaic pentameter'],
      ['001001001', 'anapestic trimeter'],
      ['100100100', 'dactylic trimeter'],
      ['01', 'iambic'],
      ['10', 'trochaic'],
      ['001', 'anapestic'],
      ['100', 'dactylic']
    ]);
  }
}
