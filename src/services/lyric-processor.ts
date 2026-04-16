import { SyllableAnalyzer, SyllableAnalysisResult } from './syllable-analyzer';
import { StressPatternDetector, LineStressAnalysis } from './stress-pattern-detector';
import { RhymeGenerator, RhymeSuggestion } from './rhyme-generator';
import { ValidationUtils } from '../utils/validation-utils';

export interface LineAnalysis {
  line: string;
  syllables: SyllableAnalysisResult;
  stress: LineStressAnalysis;
  wordCount: number;
  characterCount: number;
}

export interface VerseAnalysis {
  lines: LineAnalysis[];
  rhymeScheme: {
    scheme: string;
    pattern: string[];
    quality: number;
  };
  meterAnalysis: {
    consistentMeter?: string;
    meterConfidence: number;
  };
  structuralMetrics: {
    averageSyllables: number;
    syllableVariance: number;
    averageWords: number;
    totalLines: number;
  };
  qualityScore: number;
}

export interface LyricProcessingOptions {
  analyzeSyllables: boolean;
  analyzeStress: boolean;
  analyzeRhyme: boolean;
  generateSuggestions: boolean;
  strictValidation: boolean;
}

export class LyricProcessor {
  private syllableAnalyzer: SyllableAnalyzer;
  private stressDetector: StressPatternDetector;
  private rhymeGenerator: RhymeGenerator;
  private validationUtils: ValidationUtils;

  constructor() {
    this.syllableAnalyzer = new SyllableAnalyzer();
    this.stressDetector = new StressPatternDetector();
    this.rhymeGenerator = new RhymeGenerator();
    this.validationUtils = new ValidationUtils();
  }

  public async processVerse(
    lines: string[],
    options: LyricProcessingOptions = this.getDefaultOptions()
  ): Promise<VerseAnalysis> {
    // Validate input
    const validationResult = this.validationUtils.validateLyricLines(lines, options.strictValidation);
    if (!validationResult.isValid) {
      throw new Error(`Invalid verse: ${validationResult.errors.join(', ')}`);
    }

    const filteredLines = lines.filter(line => line.trim().length > 0);
    const lineAnalyses: LineAnalysis[] = [];

    // Analyze each line
    for (const line of filteredLines) {
      const analysis = await this.analyzeLine(line, options);
      lineAnalyses.push(analysis);
    }

    // Analyze verse-level patterns
    const rhymeScheme = options.analyzeRhyme 
      ? this.rhymeGenerator.analyzeRhymeScheme(filteredLines)
      : { scheme: '', pattern: [], quality: 0 };

    const meterAnalysis = options.analyzeStress
      ? this.stressDetector.analyzeVerseStressPattern(filteredLines)
      : { consistentMeter: undefined, meterConfidence: 0 };

    const structuralMetrics = this.calculateStructuralMetrics(lineAnalyses);
    const qualityScore = this.calculateQualityScore(lineAnalyses, rhymeScheme, meterAnalysis);

    return {
      lines: lineAnalyses,
      rhymeScheme,
      meterAnalysis: {
        consistentMeter: meterAnalysis.consistentMeter,
        meterConfidence: meterAnalysis.meterConfidence
      },
      structuralMetrics,
      qualityScore
    };
  }

  public async generateLineSuggestions(
    currentLines: string[],
    targetLineIndex: number,
    context: {
      maintainMeter?: boolean;
      maintainRhymeScheme?: boolean;
      targetSyllables?: number;
      rhymeWith?: string;
    } = {}
  ): Promise<RhymeSuggestion[]> {
    const suggestions: RhymeSuggestion[] = [];

    // If we need to rhyme with something
    if (context.rhymeWith) {
      const rhymes = await this.rhymeGenerator.generateRhymes(context.rhymeWith);
      suggestions.push({
        targetWord: context.rhymeWith,
        rhymes,
        rhymeScheme: 'continuation'
      });
    }

    // If we need to establish a new rhyme
    if (currentLines.length > 0 && !context.rhymeWith) {
      const verseAnalysis = await this.processVerse(currentLines);
      const suggestedScheme = this.rhymeGenerator.suggestRhymeScheme(currentLines.length + 1);
      
      suggestions.push({
        targetWord: 'new-rhyme',
        rhymes: [],
        rhymeScheme: suggestedScheme.scheme
      });
    }

    return suggestions;
  }

  public async optimizeVerse(lines: string[]): Promise<{
    originalAnalysis: VerseAnalysis;
    optimizationSuggestions: Array<{
      lineIndex: number;
      issue: string;
      suggestion: string;
      priority: 'high' | 'medium' | 'low';
    }>;
    estimatedImprovement: number;
  }> {
    const originalAnalysis = await this.processVerse(lines);
    const suggestions: Array<{
      lineIndex: number;
      issue: string;
      suggestion: string;
      priority: 'high' | 'medium' | 'low';
    }> = [];

    // Analyze syllable consistency
    const syllableCounts = originalAnalysis.lines.map(l => l.syllables.count);
    const avgSyllables = syllableCounts.reduce((sum, count) => sum + count, 0) / syllableCounts.length;
    
    originalAnalysis.lines.forEach((
