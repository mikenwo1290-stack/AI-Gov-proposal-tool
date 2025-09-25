import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export interface ExtractedText {
  text: string;
  metadata: {
    pageCount?: number;
    wordCount: number;
    extractedAt: Date;
  };
}

export class TextExtractor {
  /**
   * Extract text from a file based on its extension
   */
  async extractText(filePath: string): Promise<ExtractedText> {
    const ext = path.extname(filePath).toLowerCase();
    
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    switch (ext) {
      case '.pdf':
        return this.extractFromPdf(filePath);
      case '.docx':
        return this.extractFromDocx(filePath);
      case '.doc':
        // For .doc files, we'll treat them as unsupported for now
        // In production, you might want to use a library like 'antiword' or convert to docx first
        throw new Error('DOC files are not supported. Please convert to DOCX format.');
      default:
        throw new Error(`Unsupported file type: ${ext}`);
    }
  }

  /**
   * Extract text from PDF using pdf-parse
   */
  private async extractFromPdf(filePath: string): Promise<ExtractedText> {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      
      const normalizedText = this.normalizeWhitespace(pdfData.text);
      
      return {
        text: normalizedText,
        metadata: {
          pageCount: pdfData.numpages,
          wordCount: this.countWords(normalizedText),
          extractedAt: new Date(),
        },
      };
    } catch (error) {
      throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from DOCX using mammoth
   */
  private async extractFromDocx(filePath: string): Promise<ExtractedText> {
    try {
      const result = await mammoth.extractRawText({ path: filePath });
      
      if (result.messages.length > 0) {
        console.warn('Mammoth extraction warnings:', result.messages);
      }
      
      const normalizedText = this.normalizeWhitespace(result.value);
      
      return {
        text: normalizedText,
        metadata: {
          wordCount: this.countWords(normalizedText),
          extractedAt: new Date(),
        },
      };
    } catch (error) {
      throw new Error(`Failed to extract text from DOCX: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Normalize whitespace in text
   * - Replace multiple spaces with single space
   * - Replace multiple newlines with single newline
   * - Trim leading/trailing whitespace
   */
  private normalizeWhitespace(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
      .replace(/\n\s*\n/g, '\n') // Replace multiple newlines with single newline
      .trim(); // Remove leading/trailing whitespace
  }

  /**
   * Count words in text (simple word count)
   */
  private countWords(text: string): number {
    return text.split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Get file info without extracting text
   */
  getFileInfo(filePath: string): { size: number; extension: string; mimeType?: string } {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const stats = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    
    let mimeType: string | undefined;
    switch (ext) {
      case '.pdf':
        mimeType = 'application/pdf';
        break;
      case '.docx':
        mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        break;
      case '.doc':
        mimeType = 'application/msword';
        break;
    }

    return {
      size: stats.size,
      extension: ext,
      mimeType,
    };
  }
}
