import { z } from 'zod';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface LyricValidationOptions {
  maxLineLength: number;
  maxLines: number;
  allowEmptyLines: boolean;
  checkEncoding: boolean;
}

export class ValidationUtils {
  private defaultOptions: LyricValidationOptions = {
    maxLineLength: 1000,
    maxLines: 100,
    allowEmptyLines: true,
    checkEncoding: true
  };

  public validateLyricLines(lines: string[], strict: boolean = false): ValidationResult {
    const options = strict ? this.getStrictOptions() : this.defaultOptions;
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check array validity
    if (!Array.isArray(lines)) {
      errors.push('Lines must be an array');
      return { isValid: false, errors, warnings };
    }

    // Check line count
    if (lines.length === 0) {
      errors.push('At least one line is required');
      return { isValid: false, errors, warnings };
    }

    if (lines.length > options.maxLines) {
      errors.push(`Too many lines: ${lines.length}/${options.maxLines}`);
    }

    // Validate each line
    lines.forEach((line, index) => {
      const lineValidation = this.validateLine(line, index, options);
      errors.push(...lineValidation.errors);
      warnings.push(...lineValidation.warnings);
    });

    // Check for empty verse
    const nonEmptyLines = lines.filter(line => line.trim().length > 0);
    if (nonEmptyLines.length === 0) {
      errors.push('Verse cannot be entirely empty');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  public validateLine(line: string, index: number, options: LyricValidationOptions): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check type
    if (typeof line !== 'string') {
      errors.push(`Line ${index + 1}: Must be a string`);
      return { isValid: false, errors, warnings };
    }

    // Check length
    if (line.length > options.maxLineLength) {
      errors.push(`Line ${index + 1}: Too long (${line.length}/${options.maxLineLength} characters)`);
    }

    // Check for empty line
    if (line.trim().length === 0 && !options.allowEmptyLines) {
      errors.push(`Line ${index + 1}: Empty lines not allowed`);
    }

    // Check encoding
    if (options.checkEncoding && !this.isValidUTF8(line)) {
      errors.push(`Line ${index + 1}: Invalid UTF-8 encoding`);
    }

    // Check for suspicious characters
    if (this.hasSuspiciousCharacters(line)) {
      warnings.push(`Line ${index + 1}: Contains unusual characters`);
    }

    // Check for excessive whitespace
    if (this.hasExcessiveWhitespace(line)) {
      warnings.push(`Line ${index + 1}: Contains excessive whitespace`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  public sanitizeLine(line: string): string {
    if (typeof line !== 'string') {
      return '';
    }

    return line
      .replace(/\r\n/g, '\n')  // Normalize line endings
      .replace(/\r/g, '\n')    // Normalize line endings
      .replace(/\t/g, ' ')     // Replace tabs with spaces
      .replace(/\s+/g, ' ')    // Collapse multiple spaces
      .trim();                 // Remove leading/trailing whitespace
  }

  public validateSessionTitle(title: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof title !== 'string') {
      errors.push('Title must be a string');
      return { isValid: false, errors, warnings };
    }

    if (title.trim().length === 0) {
      errors.push('Title cannot be empty');
    }

    if (title.length > 255) {
      errors.push('Title too long (max 255 characters)');
    }

    if (title.trim() !== title) {
      warnings.push('Title has leading/trailing whitespace');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  public validateSessionDescription(description: string | undefined): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (description === undefined || description === null) {
      return { isValid: true, errors, warnings };
    }

    if (typeof description !== 'string') {
      errors.push('Description must be a string');
      return { isValid: false, errors, warnings };
    }

    if (description.length > 1000) {
      errors.push('Description too long (max 1000 characters)');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private getStrictOptions(): LyricValidationOptions {
    return {
      maxLineLength: 200,
      maxLines: 50,
      allowEmptyLines: false,
      checkEncoding: true
    };
  }

  private isValidUTF8(text: string): boolean {
    try {
      // Check if the string can be encoded and decoded without loss
      const encoded = new TextEncoder().encode(text);
      const decoded = new TextDecoder('utf-8', { fatal: true }).decode(encoded);
      return decoded === text;
    } catch {
      return false;
    }
  }

  private hasSuspiciousCharacters(text: string): boolean {
    // Check for control characters (except common ones like newline, tab)
    const suspiciousPattern = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/;
    return suspiciousPattern.test(text);
  }

  private hasExcessiveWhitespace(text: string): boolean {
    // Check for more than 3 consecutive spaces or more than 2 consecutive newlines
    return /\s{4,}/.test(text) || /\n{3,}/.test(text);
  }
}
