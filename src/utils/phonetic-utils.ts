import { createRequire } from 'module';

const require = createRequire(import.meta.url);

export interface PhoneticEntry {
  word: string;
  phonemes: string[];
  syllables: number;
  stresses: boolean[];
}

export class PhoneticUtils {
  private dictionary: Map<string, PhoneticEntry>;
  private initialized: boolean = false;

  constructor() {
    this.dictionary = new Map();
    this.initializeDictionary();
  }

  private async initializeDictionary(): Promise<void> {
    try {
      // Basic phonetic patterns for common words
      const basicEntries: PhoneticEntry[] = [
        { word: 'love', phonemes: ['L', 'AH', 'V'], syllables: 1, stresses: [true] },
        { word: 'heart', phonemes: ['HH', 'AA', 'R', 'T'], syllables: 1, stresses: [true] },
        { word: 'time', phonemes: ['T', 'AY', 'M'], syllables: 1, stresses: [true] },
        { word: 'life', phonemes: ['L', 'AY', 'F'], syllables: 1, stresses: [true] },
        { word: 'night', phonemes: ['N', 'AY', 'T'], syllables: 1, stresses: [true] },
        { word: 'light', phonemes: ['L', 'AY', 'T'], syllables: 1, stresses: [true] },
        { word: 'bright', phonemes: ['B', 'R', 'AY', 'T'], syllables: 1, stresses: [true] },
        { word: 'beautiful', phonemes: ['B', 'Y', 'UW', 'T', 'AH', 'F', 'AH', 'L'], syllables: 3, stresses: [true, false, false] },
        { word: 'together', phonemes: ['T', 'AH', 'G', 'EH', 'DH', 'ER'], syllables: 3, stresses: [false, true, false] },
        { word: 'forever', phonemes: ['F', 'ER', 'EH', 'V', 'ER'], syllables: 3, stresses: [false, true, false] },
      ];

      for (const entry of basicEntries) {
        this.dictionary.set(entry.word.toLowerCase(), entry);
      }

      this.initialized = true;
    } catch (error) {
      console.warn('Failed to initialize phonetic dictionary, using fallback methods');
      this.initialized = false;
    }
  }

  public getPhonemes(word: string): string {
    const cleanWord = word.toLowerCase().replace(/[^\w']/g, '');
    const entry = this.dictionary.get(cleanWord);
    
    if (entry) {
      return entry.phonemes.join(' ');
    }
    
    // Fallback: simple phoneme approximation
    return this.approximatePhonemes(cleanWord);
  }

  public getSyllableCount(word: string): number {
    const cleanWord = word.toLowerCase().replace(/[^\w']/g, '');
    const entry = this.dictionary.get(cleanWord);
    
    if (entry) {
      return entry.syllables;
    }
    
    // Fallback: vowel-based syllable counting
    return this.countVowelGroups(cleanWord);
  }

  public getStressPattern(word: string): boolean[] {
    const cleanWord = word.toLowerCase().replace(/[^\w']/g, '');
    const entry = this.dictionary.get(cleanWord);
    
    if (entry) {
      return entry.stresses;
    }
    
    // Fallback: stress heuristics
    return this.approximateStresses(cleanWord);
  }

  private approximatePhonemes(word: string): string {
    // Simple vowel and consonant mapping
    const vowelMap: Record<string, string> = {
      'a': 'AH', 'e': 'EH', 'i': 'IH', 'o': 'OH', 'u': 'UH',
      'ay': 'AY', 'ey': 'EY', 'oy': 'OY', 'ow': 'OW'
    };
    
    const consonantMap: Record<string, string> = {
      'b': 'B', 'c': 'K', 'd': 'D', 'f': 'F', 'g': 'G',
      'h': 'HH', 'j': 'JH', 'k': 'K', 'l': 'L', 'm': 'M',
      'n': 'N', 'p': 'P', 'q': 'K', 'r': 'R', 's': 'S',
      't': 'T', 'v': 'V', 'w': 'W', 'x': 'K S', 'y': 'Y', 'z': 'Z',
      'ch': 'CH', 'sh': 'SH', 'th': 'TH', 'ng': 'NG'
    };

    let result = '';
    let i = 0;
    
    while (i < word.length) {
      // Check for digraphs first
      const digraph = word.substr(i, 2);
      if (consonantMap[digraph]) {
        result += consonantMap[digraph] + ' ';
        i += 2;
      } else if (vowelMap[digraph]) {
        result += vowelMap[digraph] + ' ';
        i += 2;
      } else {
        const char = word[i];
        if (vowelMap[char]) {
          result += vowelMap[char] + ' ';
        } else if (consonantMap[char]) {
          result += consonantMap[char] + ' ';
        } else {
          result += char.toUpperCase() + ' ';
        }
        i++;
      }
    }
    
    return result.trim();
  }

  private countVowelGroups(word: string): number {
    // Count vowel groups as syllables
    const vowels = 'aeiouy';
    let count = 0;
    let previousWasVowel = false;
    
    for (let i = 0; i < word.length; i++) {
      const isVowel = vowels.includes(word[i].toLowerCase());
      
      if (isVowel && !previousWasVowel) {
        count++;
      }
      
      previousWasVowel = isVowel;
    }
    
    // Handle silent e
    if (word.endsWith('e') && count > 1) {
      count--;
    }
    
    // Ensure at least 1 syllable
    return Math.max(1, count);
  }

  private approximateStresses(word: string): boolean[] {
    const syllableCount = this.getSyllableCount(word);
    const stresses: boolean[] = [];
    
    if (syllableCount === 1) {
      stresses.push(true);
    } else if (syllableCount === 2) {
      // Common pattern: stress first syllable
      stresses.push(true, false);
    } else {
      // For longer words, stress every other syllable starting with first
      for (let i = 0; i < syllableCount; i++) {
        stresses.push(i % 2 === 0);
      }
    }
    
    return stresses;
  }
}
