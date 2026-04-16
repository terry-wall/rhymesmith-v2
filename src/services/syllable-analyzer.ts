import syllable from 'syllable';
import { PhoneticUtils } from '../utils/phonetic-utils';

export interface SyllableAnalysisResult {
  count: number;
  breakdown: string[];
  confidence: number;
}

export class SyllableAnalyzer {
  private phoneticUtils: PhoneticUtils;

  constructor() {
    this.phoneticUtils = new PhoneticUtils();
  }

  public analyzeLine(line: string): SyllableAnalysisResult {
    const words = this.extractWords(line);
    let totalSyllables = 0;
    const breakdown: string[] = [];
    let confidence = 1.0;

    for (const word of words) {
      const wordSyllables = this.analyzeWord(word);
      totalSyllables += wordSyllables.count;
      breakdown.push(`${word}(${wordSyllables.count})`);
      confidence *= wordSyllables.confidence;
    }

    return {
      count: totalSyllables,
      breakdown,
      confidence: Math.pow(confidence, 1 / words.length) // geometric mean
    };
  }

  public analyzeWord(word: string): SyllableAnalysisResult {
    const cleanWord = this.cleanWord(word);
    
    // Try phonetic analysis first
    const phoneticSyllables = this.phoneticUtils.getSyllableCount(cleanWord);
    if (phoneticSyllables > 0) {
      return {
        count: phoneticSyllables,
        breakdown: [cleanWord],
        confidence: 0.9
      };
    }

    // Fallback to syllable library
    const libraryCount = syllable(cleanWord);
    return {
      count: Math.max(1, libraryCount), // Ensure at least 1 syllable
      breakdown: [cleanWord],
      confidence: 0.7
    };
  }

  public compareLineSyllables(lines: string[]): {
    syllableCounts: number[];
    isConsistent: boolean;
    variance: number;
  } {
    const syllableCounts = lines.map(line => this.analyzeLine(line).count);
    const average = syllableCounts.reduce((sum, count) => sum + count, 0) / syllableCounts.length;
    const variance = syllableCounts.reduce((sum, count) => sum + Math.pow(count - average, 2), 0) / syllableCounts.length;
    
    return {
      syllableCounts,
      isConsistent: variance <= 1, // Allow variance of 1 syllable
      variance
    };
  }

  private extractWords(line: string): string[] {
    return line
      .toLowerCase()
      .replace(/[^\w\s']/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }

  private cleanWord(word: string): string {
    return word.replace(/[^\w']/g, '').toLowerCase();
  }
}
