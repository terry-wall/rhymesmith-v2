import { PhoneticUtils } from '../utils/phonetic-utils';
import { CacheService } from './cache';

export interface RhymeMatch {
  word: string;
  rhymeType: 'perfect' | 'slant' | 'assonance' | 'consonance';
  confidence: number;
  syllableCount: number;
}

export interface RhymeSuggestion {
  targetWord: string;
  rhymes: RhymeMatch[];
  rhymeScheme?: string;
}

export class RhymeGenerator {
  private phoneticUtils: PhoneticUtils;
  private cache: CacheService;
  private commonWords: Set<string>;

  constructor() {
    this.phoneticUtils = new PhoneticUtils();
    this.cache = new CacheService();
    this.initializeCommonWords();
  }

  public async generateRhymes(word: string, maxResults: number = 20): Promise<RhymeMatch[]> {
    const cacheKey = `rhymes:${word}:${maxResults}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const cleanWord = this.cleanWord(word);
    const rhymes: RhymeMatch[] = [];

    // Get phonetic representation
    const phoneticPattern = this.phoneticUtils.getPhonemes(cleanWord);
    if (!phoneticPattern) {
      return [];
    }

    // Generate perfect rhymes
    const perfectRhymes = await this.findPerfectRhymes(cleanWord, phoneticPattern);
    rhymes.push(...perfectRhymes);

    // Generate slant rhymes if needed
    if (rhymes.length < maxResults / 2) {
      const slantRhymes = await this.findSlantRhymes(cleanWord, phoneticPattern);
      rhymes.push(...slantRhymes);
    }

    // Sort by confidence and common usage
    const sortedRhymes = this.sortRhymesByQuality(rhymes, maxResults);

    await this.cache.set(cacheKey, JSON.stringify(sortedRhymes), 3600);
    return sortedRhymes;
  }

  public analyzeRhymeScheme(lines: string[]): {
    scheme: string;
    pattern: string[];
    quality: number;
  } {
    if (lines.length === 0) {
      return { scheme: '', pattern: [], quality: 0 };
    }

    const endWords = lines.map(line => this.extractLastWord(line));
    const rhymeGroups = this.groupRhymeWords(endWords);
    const pattern = this.generateRhymePattern(endWords, rhymeGroups);
    const scheme = this.identifyRhymeScheme(pattern);
    const quality = this.calculateRhymeQuality(endWords, rhymeGroups);

    return { scheme, pattern, quality };
  }

  public suggestRhymeScheme(verseLength: number): {
    scheme: string;
    description: string;
    pattern: string[];
  } {
    const commonSchemes = this.getCommonRhymeSchemes();
    
    for (const scheme of commonSchemes) {
      if (scheme.length === verseLength) {
        return {
          scheme: scheme.name,
          description: scheme.description,
          pattern: scheme.pattern
        };
      }
    }

    // Default to alternating rhyme for even lengths, or add unrhymed line for odd
    const pattern: string[] = [];
    for (let i = 0; i < verseLength; i++) {
      pattern.push(i % 2 === 0 ? 'A' : 'B');
    }

    return {
      scheme: 'alternating',
      description: 'Alternating rhyme pattern (ABAB...)',
      pattern
    };
  }

  private async findPerfectRhymes(word: string, phoneticPattern: string): Promise<RhymeMatch[]> {
    const rhymes: RhymeMatch[] = [];
    const endSound = this.extractEndSound(phoneticPattern);

    // This would typically query a phonetic dictionary
    // For now, implementing basic pattern matching
    const candidateWords = Array.from(this.commonWords);
    
    for (const candidate of candidateWords) {
      if (candidate === word) continue;

      const candidatePhonetic = this.phoneticUtils.getPhonemes(candidate);
      if (!candidatePhonetic) continue;

      const candidateEndSound = this.extractEndSound(candidatePhonetic);
      if (this.isPerfectRhyme(endSound, candidateEndSound)) {
        rhymes.push({
          word: candidate,
          rhymeType: 'perfect',
          confidence: 0.9,
          syllableCount: this.phoneticUtils.getSyllableCount(candidate)
        });
      }
    }

    return rhymes.slice(0, 10); // Limit perfect rhymes
  }

  private async findSlantRhymes(word: string, phoneticPattern: string): Promise<RhymeMatch[]> {
    const rhymes: RhymeMatch[] = [];
    const vowelPattern = this.extractVowelPattern(phoneticPattern);
    const consonantPattern = this.extractConsonantPattern(phoneticPattern);

    const candidateWords = Array.from(this.commonWords);
    
    for (const candidate of candidateWords) {
      if (candidate === word) continue;

      const candidatePhonetic = this.phoneticUtils.getPhonemes(candidate);
      if (!candidatePhonetic) continue;

      const candidateVowels = this.extractVowelPattern(candidatePhonetic);
      const candidateConsonants = this.extractConsonantPattern(candidatePhonetic);

      // Assonance (vowel rhymes)
      if (this.isAssonance(vowelPattern, candidateVowels)) {
        rhymes.push({
          word: candidate,
          rhymeType: 'assonance',
          confidence: 0.6,
          syllableCount: this.phoneticUtils.getSyllableCount(candidate)
        });
      }

      // Consonance (consonant rhymes)
      if (this.isConsonance(consonantPattern, candidateConsonants)) {
        rhymes.push({
          word: candidate,
          rhymeType: 'consonance',
          confidence: 0.5,
          syllableCount: this.phoneticUtils.getSyllableCount(candidate)
        });
      }

      // Slant rhyme (partial sound match)
      if (this.isSlantRhyme(phoneticPattern, candidatePhonetic)) {
        rhymes.push({
          word: candidate,
          rhymeType: 'slant',
          confidence: 0.7,
          syllableCount: this.phoneticUtils.getSyllableCount(candidate)
        });
      }
    }

    return rhymes.slice(0, 15); // Limit slant rhymes
  }

  private sortRhymesByQuality(rhymes: RhymeMatch[], maxResults: number): RhymeMatch[] {
    return rhymes
      .sort((a, b) => {
        // Primary sort by rhyme type quality
        const typeOrder = { perfect: 4, slant: 3, assonance: 2, consonance: 1 };
        const typeScore = typeOrder[b.rhymeType] - typeOrder[a.rhymeType];
        if (typeScore !== 0) return typeScore;

        // Secondary sort by confidence
        const confidenceScore = b.confidence - a.confidence;
        if (confidenceScore !== 0) return confidenceScore;

        // Tertiary sort by word commonality
        const aCommon = this.commonWords.has(a.word) ? 1 : 0;
        const bCommon = this.commonWords.has(b.word) ? 1 : 0;
        return bCommon - aCommon;
      })
      .slice(0, maxResults);
  }

  private groupRhymeWords(words: string[]): Map<string, string[]> {
    const groups = new Map<string, string[]>();
    
    for (const word of words) {
      const phoneticPattern = this.phoneticUtils.getPhonemes(word);
      if (!phoneticPattern) continue;

      const endSound = this.extractEndSound(phoneticPattern);
      let foundGroup = false;

      for (const [groupKey, groupWords] of groups) {
        if (this.isPerfectRhyme(endSound, groupKey)) {
          groupWords.push(word);
          foundGroup = true;
          break;
        }
      }

      if (!foundGroup) {
        groups.set(endSound, [word]);
      }
    }

    return groups;
  }

  private generateRhymePattern(words: string[], groups: Map<string, string[]>): string[] {
    const pattern: string[] = [];
    const groupLabels = new Map<string, string>();
    let currentLabel = 'A';

    for (const word of words) {
      let assignedLabel = '';

      for (const [groupKey, groupWords] of groups) {
        if (groupWords.includes(word)) {
          if (!groupLabels.has(groupKey)) {
            groupLabels.set(groupKey, currentLabel);
            currentLabel = String.fromCharCode(currentLabel.charCodeAt(0) + 1);
          }
          assignedLabel = groupLabels.get(groupKey)!;
          break;
        }
      }

      pattern.push(assignedLabel || 'X'); // X for unrhymed
    }

    return pattern;
  }

  private identifyRhymeScheme(pattern: string[]): string {
    const patternStr = pattern.join('');
    
    const schemes = {
      'ABAB': 'alternating',
      'AABB': 'couplets',
      'ABBA': 'enclosed',
      'ABABCDCD': 'Shakespearean sonnet',
      'ABBAABBA': 'Petrarchan octave',
      'AAAA': 'monorhyme'
    };

    for (const [schemePattern, schemeName] of Object.entries(schemes)) {
      if (patternStr.includes(schemePattern) || patternStr === schemePattern) {
        return schemeName;
      }
    }

    return 'free verse';
  }

  private calculateRhymeQuality(words: string[], groups: Map<string, string[]>): number {
    if (words.length === 0) return 0;

    let rhymedWords = 0;
    for (const groupWords of groups.values()) {
      if (groupWords.length > 1) {
        rhymedWords += groupWords.length;
      }
    }

    return rhymedWords / words.length;
  }

  private extractLastWord(line: string): string {
    const words = line.trim().split(/\s+/);
    const lastWord = words[words.length - 1];
    return this.cleanWord(lastWord);
  }

  private cleanWord(word: string): string {
    return word.replace(/[^\w']/g, '').toLowerCase();
  }

  private extractEndSound(phoneticPattern: string): string {
    // Extract the last vowel + consonants for rhyme matching
    const parts = phoneticPattern.split(' ');
    return parts.slice(-2).join(' '); // Last 2 phonemes as approximation
  }

  private extractVowelPattern(phoneticPattern: string): string {
    // Extract vowel sounds for assonance
    return phoneticPattern.replace(/[^AEIOU]/g, '');
  }

  private extractConsonantPattern(phoneticPattern: string): string {
    // Extract consonant sounds for consonance
    return phoneticPattern.replace(/[AEIOU]/g, '');
  }

  private isPerfectRhyme(sound1: string, sound2: string): boolean {
    return sound1 === sound2;
  }

  private isAssonance(vowels1: string, vowels2: string): boolean {
    return vowels1.slice(-1) === vowels2.slice(-1) && vowels1 !== vowels2;
  }

  private isConsonance(consonants1: string, consonants2: string): boolean {
    return consonants1.slice(-1) === consonants2.slice(-1) && consonants1 !== consonants2;
  }

  private isSlantRhyme(pattern1: string, pattern2: string): boolean {
    const end1 = pattern1.slice(-3);
    const end2 = pattern2.slice(-3);
    
    // Check for partial matches
    let matches = 0;
    const minLength = Math.min(end1.length, end2.length);
    
    for (let i = 0; i < minLength; i++) {
      if (end1[end1.length - 1 - i] === end2[end2.length - 1 - i]) {
        matches++;
      }
    }

    return matches >= minLength * 0.5 && matches < minLength;
  }

  private getCommonRhymeSchemes(): Array<{name: string, description: string, pattern: string[], length: number}> {
    return [
      {
        name: 'couplet',
        description: 'Two lines that rhyme (AA)',
        pattern: ['A', 'A'],
        length: 2
      },
      {
        name: 'alternating',
        description: 'Alternating rhyme (ABAB)',
        pattern: ['A', 'B', 'A', 'B'],
        length: 4
      },
      {
        name: 'enclosed',
        description: 'Enclosed rhyme (ABBA)',
        pattern: ['A', 'B', 'B', 'A'],
        length: 4
      },
      {
        name: 'triplet',
        description: 'Three lines that rhyme (AAA)',
        pattern: ['A', 'A', 'A'],
        length: 3
      }
    ];
  }

  private initializeCommonWords(): void {
    // Initialize with a basic set of common English words
    this.commonWords = new Set([
      'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
      'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
      'love', 'heart', 'time', 'life', 'day', 'night', 'way', 'light',
      'mind', 'feel', 'know', 'see', 'come', 'go', 'take', 'get', 'make',
      'say', 'think', 'look', 'want', 'give', 'use', 'find', 'tell',
      'ask', 'work', 'seem', 'feel', 'try', 'leave', 'call', 'good',
      'new', 'first', 'last', 'long', 'great', 'little', 'own', 'other',
      'old', 'right', 'big', 'high', 'different', 'small', 'large',
      'next', 'early', 'young', 'important', 'few', 'public', 'bad',
      'same', 'able'
    ]);
  }
}
