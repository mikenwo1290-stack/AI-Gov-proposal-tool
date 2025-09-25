export interface TextChunk {
  text: string;
  startIndex: number;
  endIndex: number;
  tokenCount: number;
}

export interface ChunkingOptions {
  maxTokens: number;
  overlapTokens: number;
  minChunkSize: number;
}

export class TextChunker {
  private readonly defaultOptions: ChunkingOptions = {
    maxTokens: 800,
    overlapTokens: 200,
    minChunkSize: 100, // Minimum tokens for a chunk
  };

  /**
   * Split text into chunks with sentence awareness
   */
  chunkText(text: string, options: Partial<ChunkingOptions> = {}): TextChunk[] {
    const opts = { ...this.defaultOptions, ...options };
    
    if (!text.trim()) {
      return [];
    }

    // First, split by sentences
    const sentences = this.splitIntoSentences(text);
    
    if (sentences.length === 0) {
      return [];
    }

    const chunks: TextChunk[] = [];
    let currentChunk = '';
    let currentStartIndex = 0;
    let currentTokenCount = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const sentenceTokens = this.estimateTokenCount(sentence);
      
      // If adding this sentence would exceed max tokens, finalize current chunk
      if (currentTokenCount + sentenceTokens > opts.maxTokens && currentChunk.trim()) {
        chunks.push({
          text: currentChunk.trim(),
          startIndex: currentStartIndex,
          endIndex: currentStartIndex + currentChunk.length,
          tokenCount: currentTokenCount,
        });

        // Start new chunk with overlap
        const overlapText = this.getOverlapText(currentChunk, opts.overlapTokens);
        currentChunk = overlapText + sentence;
        currentStartIndex = this.findTextIndex(text, overlapText);
        currentTokenCount = this.estimateTokenCount(currentChunk);
      } else {
        // Add sentence to current chunk
        if (currentChunk) {
          currentChunk += ' ' + sentence;
        } else {
          currentChunk = sentence;
          currentStartIndex = this.findTextIndex(text, sentence);
        }
        currentTokenCount += sentenceTokens;
      }
    }

    // Add the last chunk if it has content
    if (currentChunk.trim() && currentTokenCount >= opts.minChunkSize) {
      chunks.push({
        text: currentChunk.trim(),
        startIndex: currentStartIndex,
        endIndex: currentStartIndex + currentChunk.length,
        tokenCount: currentTokenCount,
      });
    }

    return chunks;
  }

  /**
   * Split text into sentences using regex
   */
  private splitIntoSentences(text: string): string[] {
    // Split on sentence endings, but be careful with abbreviations
    const sentenceRegex = /(?<=[.!?])\s+(?=[A-Z])/g;
    return text.split(sentenceRegex).map(s => s.trim()).filter(s => s.length > 0);
  }

  /**
   * Estimate token count using a simple approximation
   * This is a rough estimate - for production, consider using tiktoken or similar
   */
  private estimateTokenCount(text: string): number {
    // Rough approximation: 1 token ≈ 4 characters for English text
    // This is conservative and works well for most cases
    return Math.ceil(text.length / 4);
  }

  /**
   * Get overlap text from the end of a chunk
   */
  private getOverlapText(chunk: string, overlapTokens: number): string {
    const words = chunk.split(/\s+/);
    const overlapWords = Math.floor(overlapTokens * 0.8); // Convert tokens to words roughly
    
    if (overlapWords >= words.length) {
      return chunk;
    }
    
    return words.slice(-overlapWords).join(' ');
  }

  /**
   * Find the index of a text snippet within the original text
   */
  private findTextIndex(originalText: string, snippet: string): number {
    const index = originalText.indexOf(snippet);
    return index >= 0 ? index : 0;
  }

  /**
   * Get chunk statistics
   */
  getChunkStats(chunks: TextChunk[]): {
    totalChunks: number;
    averageTokens: number;
    minTokens: number;
    maxTokens: number;
    totalTokens: number;
  } {
    if (chunks.length === 0) {
      return {
        totalChunks: 0,
        averageTokens: 0,
        minTokens: 0,
        maxTokens: 0,
        totalTokens: 0,
      };
    }

    const tokenCounts = chunks.map(chunk => chunk.tokenCount);
    const totalTokens = tokenCounts.reduce((sum, count) => sum + count, 0);

    return {
      totalChunks: chunks.length,
      averageTokens: Math.round(totalTokens / chunks.length),
      minTokens: Math.min(...tokenCounts),
      maxTokens: Math.max(...tokenCounts),
      totalTokens,
    };
  }

  /**
   * Validate chunking options
   */
  validateOptions(options: Partial<ChunkingOptions>): ChunkingOptions {
    const opts = { ...this.defaultOptions, ...options };
    
    if (opts.maxTokens <= 0) {
      throw new Error('maxTokens must be greater than 0');
    }
    
    if (opts.overlapTokens < 0) {
      throw new Error('overlapTokens must be non-negative');
    }
    
    if (opts.overlapTokens >= opts.maxTokens) {
      throw new Error('overlapTokens must be less than maxTokens');
    }
    
    if (opts.minChunkSize < 0) {
      throw new Error('minChunkSize must be non-negative');
    }
    
    return opts;
  }
}
