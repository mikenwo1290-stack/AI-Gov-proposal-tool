export interface EmbeddingProvider {
  generateEmbedding(text: string): Promise<number[]>;
  getDimensions(): number;
  getName(): string;
}

export interface EmbeddingResult {
  vector: number[];
  provider: string;
  model?: string;
  dimensions: number;
  generatedAt: Date;
}

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private client: any;
  private model: string;
  private dimensions: number;

  constructor(apiKey: string, model: string = 'text-embedding-3-small') {
    // Import OpenAI dynamically to avoid issues if not installed
    try {
      const { OpenAI } = require('openai');
      this.client = new OpenAI({ apiKey });
    } catch (error) {
      throw new Error('OpenAI package not found. Please install: npm install openai');
    }
    
    this.model = model;
    this.dimensions = this.getModelDimensions(model);
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      throw new Error(`OpenAI embedding generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getDimensions(): number {
    return this.dimensions;
  }

  getName(): string {
    return 'openai';
  }

  private getModelDimensions(model: string): number {
    // OpenAI embedding model dimensions
    const modelDimensions: Record<string, number> = {
      'text-embedding-3-small': 1536,
      'text-embedding-3-large': 3072,
      'text-embedding-ada-002': 1536,
    };

    return modelDimensions[model] || 1536;
  }
}

export class LocalEmbeddingProvider implements EmbeddingProvider {
  private dimensions: number;

  constructor(dimensions: number = 1536) {
    this.dimensions = dimensions;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    // Generate a mock embedding vector for development/testing
    // In production, you might use a local model like sentence-transformers
    const vector = new Array(this.dimensions);
    
    // Create a deterministic "embedding" based on text hash
    const hash = this.simpleHash(text);
    
    for (let i = 0; i < this.dimensions; i++) {
      // Generate pseudo-random values based on hash and position
      const seed = hash + i;
      vector[i] = Math.sin(seed) * 0.5; // Normalize to [-0.5, 0.5]
    }

    // Normalize the vector
    const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
    return vector.map(val => val / magnitude);
  }

  getDimensions(): number {
    return this.dimensions;
  }

  getName(): string {
    return 'local';
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}

export class EmbeddingService {
  private provider: EmbeddingProvider;

  constructor(provider: EmbeddingProvider) {
    this.provider = provider;
  }

  async generateEmbedding(text: string): Promise<EmbeddingResult> {
    const vector = await this.provider.generateEmbedding(text);
    
    return {
      vector,
      provider: this.provider.getName(),
      model: this.provider.getName() === 'openai' ? (this.provider as OpenAIEmbeddingProvider)['model'] : undefined,
      dimensions: this.provider.getDimensions(),
      generatedAt: new Date(),
    };
  }

  getProvider(): EmbeddingProvider {
    return this.provider;
  }

  getDimensions(): number {
    return this.provider.getDimensions();
  }
}

export class EmbeddingProviderFactory {
  static createProvider(type: 'openai' | 'local', config: any): EmbeddingProvider {
    switch (type) {
      case 'openai':
        if (!config.apiKey) {
          throw new Error('OpenAI API key is required');
        }
        return new OpenAIEmbeddingProvider(config.apiKey, config.model);
      
      case 'local':
        return new LocalEmbeddingProvider(config.dimensions);
      
      default:
        throw new Error(`Unsupported embedding provider: ${type}`);
    }
  }
}
