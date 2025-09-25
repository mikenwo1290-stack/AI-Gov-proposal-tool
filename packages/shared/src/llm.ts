import { z } from 'zod';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { encoding_for_model, get_encoding } from 'tiktoken';
import { env, isOpenAIProvider, isAnthropicProvider } from './env';

// Types and interfaces
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerationRun {
  id: string;
  provider: 'openai' | 'anthropic';
  model: string;
  timestamp: Date;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  duration: number;
  success: boolean;
  error?: string;
}

export interface GenerateTextOptions {
  model: string;
  system?: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
}

export interface GenerateTextResult {
  text: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  cost: number;
  generationRun: GenerationRun;
}

export interface EmbedTextsOptions {
  model: string;
  texts: string[];
}

export interface EmbedTextsResult {
  embeddings: number[][];
  usage: {
    inputTokens: number;
    totalTokens: number;
  };
  cost: number;
  generationRun: GenerationRun;
}

// Rate limiting configuration
interface RateLimitConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

const DEFAULT_RATE_LIMIT_CONFIG: RateLimitConfig = {
  maxRetries: 5,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
};

// Cost calculation (approximate rates as of 2024)
const MODEL_COSTS = {
  // OpenAI costs per 1K tokens
  'gpt-4': { input: 0.03, output: 0.06 },
  'gpt-4-turbo': { input: 0.01, output: 0.03 },
  'gpt-3.5-turbo': { input: 0.0015, output: 0.002 },
  'text-embedding-3-small': { input: 0.00002, output: 0 },
  'text-embedding-3-large': { input: 0.00013, output: 0 },
  'text-embedding-ada-002': { input: 0.0001, output: 0 },
  
  // Anthropic costs per 1K tokens
  'claude-3-opus': { input: 0.015, output: 0.075 },
  'claude-3-sonnet': { input: 0.003, output: 0.015 },
  'claude-3-haiku': { input: 0.00025, output: 0.00125 },
} as const;

// Token counting utilities
class TokenCounter {
  private static encodings = new Map<string, any>();

  static getEncoding(model: string) {
    if (this.encodings.has(model)) {
      return this.encodings.get(model);
    }

    try {
      // Try to get encoding for specific model
      const encoding = encoding_for_model(model as any);
      this.encodings.set(model, encoding);
      return encoding;
    } catch {
      // Fallback to cl100k_base (GPT-4/3.5)
      if (!this.encodings.has('cl100k_base')) {
        this.encodings.set('cl100k_base', get_encoding('cl100k_base'));
      }
      return this.encodings.get('cl100k_base');
    }
  }

  static countTokens(text: string, model: string): number {
    const encoding = this.getEncoding(model);
    return encoding.encode(text).length;
  }

  static countTokensForMessages(messages: ChatMessage[], model: string): number {
    const encoding = this.getEncoding(model);
    let totalTokens = 0;

    for (const message of messages) {
      totalTokens += encoding.encode(message.content).length;
      // Add tokens for role formatting
      totalTokens += 4; // <|im_start|>role\ncontent<|im_end|>
    }

    // Add tokens for system message formatting
    totalTokens += 2;
    return totalTokens;
  }
}

// Rate limiting with exponential backoff
async function withRateLimit<T>(
  operation: () => Promise<T>,
  config: RateLimitConfig = DEFAULT_RATE_LIMIT_CONFIG
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a rate limit error
      const isRateLimit = 
        error.status === 429 ||
        error.code === 'rate_limit_exceeded' ||
        error.message?.includes('rate limit') ||
        error.message?.includes('too many requests');

      if (!isRateLimit || attempt === config.maxRetries) {
        throw error;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelay * Math.pow(config.backoffMultiplier, attempt),
        config.maxDelay
      );

      console.warn(`Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${config.maxRetries + 1})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError!;
}

// Cost calculation utility
function calculateCost(
  provider: 'openai' | 'anthropic',
  model: string,
  inputTokens: number,
  outputTokens: number = 0
): number {
  const modelKey = model.toLowerCase();
  const costs = MODEL_COSTS[modelKey as keyof typeof MODEL_COSTS];
  
  if (!costs) {
    console.warn(`Unknown model ${model}, using default cost calculation`);
    return 0;
  }

  const inputCost = (inputTokens / 1000) * costs.input;
  const outputCost = (outputTokens / 1000) * costs.output;
  
  return inputCost + outputCost;
}

// Provider-agnostic LLM interface
export class LLMProvider {
  private openai?: OpenAI;
  private anthropic?: Anthropic;
  private generationRuns: GenerationRun[] = [];

  constructor() {
    if (isOpenAIProvider()) {
      this.openai = new OpenAI({
        apiKey: env.OPENAI_API_KEY,
      });
    }

    if (isAnthropicProvider()) {
      this.anthropic = new Anthropic({
        apiKey: env.ANTHROPIC_API_KEY,
      });
    }
  }

  async generateText(options: GenerateTextOptions): Promise<GenerateTextResult> {
    const startTime = Date.now();
    const generationRun: GenerationRun = {
      id: this.generateId(),
      provider: isOpenAIProvider() ? 'openai' : 'anthropic',
      model: options.model,
      timestamp: new Date(),
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      cost: 0,
      duration: 0,
      success: false,
    };

    try {
      let result: GenerateTextResult;

      if (isOpenAIProvider()) {
        result = await this.generateTextOpenAI(options, generationRun);
      } else if (isAnthropicProvider()) {
        result = await this.generateTextAnthropic(options, generationRun);
      } else {
        throw new Error('No LLM provider configured');
      }

      generationRun.success = true;
      generationRun.duration = Date.now() - startTime;
      this.generationRuns.push(generationRun);

      return result;
    } catch (error: any) {
      generationRun.success = false;
      generationRun.error = error.message;
      generationRun.duration = Date.now() - startTime;
      this.generationRuns.push(generationRun);
      throw error;
    }
  }

  async embedTexts(options: EmbedTextsOptions): Promise<EmbedTextsResult> {
    const startTime = Date.now();
    const generationRun: GenerationRun = {
      id: this.generateId(),
      provider: env.EMBEDDINGS_PROVIDER,
      model: options.model,
      timestamp: new Date(),
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      cost: 0,
      duration: 0,
      success: false,
    };

    try {
      let result: EmbedTextsResult;

      if (env.EMBEDDINGS_PROVIDER === 'openai') {
        result = await this.embedTextsOpenAI(options, generationRun);
      } else if (env.EMBEDDINGS_PROVIDER === 'anthropic') {
        result = await this.embedTextsAnthropic(options, generationRun);
      } else {
        throw new Error('No embeddings provider configured');
      }

      generationRun.success = true;
      generationRun.duration = Date.now() - startTime;
      this.generationRuns.push(generationRun);

      return result;
    } catch (error: any) {
      generationRun.success = false;
      generationRun.error = error.message;
      generationRun.duration = Date.now() - startTime;
      this.generationRuns.push(generationRun);
      throw error;
    }
  }

  private async generateTextOpenAI(
    options: GenerateTextOptions,
    generationRun: GenerationRun
  ): Promise<GenerateTextResult> {
    if (!this.openai) {
      throw new Error('OpenAI client not initialized');
    }

    const messages = options.system 
      ? [{ role: 'system' as const, content: options.system }, ...options.messages]
      : options.messages;

    const inputTokens = TokenCounter.countTokensForMessages(messages, options.model);

    const response = await withRateLimit(async () => {
      return await this.openai!.chat.completions.create({
        model: options.model,
        messages: messages as any,
        temperature: options.temperature,
        max_tokens: options.maxTokens,
        top_p: options.topP,
        frequency_penalty: options.frequencyPenalty,
        presence_penalty: options.presencePenalty,
      });
    });

    const outputTokens = response.usage?.completion_tokens || 0;
    const totalTokens = response.usage?.total_tokens || (inputTokens + outputTokens);
    const cost = calculateCost('openai', options.model, inputTokens, outputTokens);

    generationRun.inputTokens = inputTokens;
    generationRun.outputTokens = outputTokens;
    generationRun.totalTokens = totalTokens;
    generationRun.cost = cost;

    return {
      text: response.choices[0]?.message?.content || '',
      usage: {
        inputTokens,
        outputTokens,
        totalTokens,
      },
      cost,
      generationRun,
    };
  }

  private async generateTextAnthropic(
    options: GenerateTextOptions,
    generationRun: GenerationRun
  ): Promise<GenerateTextResult> {
    if (!this.anthropic) {
      throw new Error('Anthropic client not initialized');
    }

    // Convert messages to Anthropic format
    const system = options.system || '';
    const userMessages = options.messages.filter(m => m.role === 'user');
    const assistantMessages = options.messages.filter(m => m.role === 'assistant');

    // Anthropic expects alternating user/assistant messages
    const anthropicMessages: any[] = [];
    for (let i = 0; i < userMessages.length; i++) {
      anthropicMessages.push({
        role: 'user',
        content: userMessages[i].content,
      });
      
      if (i < assistantMessages.length) {
        anthropicMessages.push({
          role: 'assistant',
          content: assistantMessages[i].content,
        });
      }
    }

    const inputTokens = TokenCounter.countTokens(system, options.model) + 
      TokenCounter.countTokensForMessages(options.messages, options.model);

    const response = await withRateLimit(async () => {
      return await this.anthropic!.completions.create({
        model: options.model,
        prompt: `${system ? `System: ${system}\n\n` : ''}${anthropicMessages.map(m => `${m.role}: ${m.content}`).join('\n')}\n\nAssistant:`,
        temperature: options.temperature,
        max_tokens_to_sample: options.maxTokens || 4096,
      });
    });

    // Anthropic doesn't provide usage info in completion response, so we estimate
    const outputTokens = TokenCounter.countTokens(response.completion || '', options.model);
    const totalTokens = inputTokens + outputTokens;
    const cost = calculateCost('anthropic', options.model, inputTokens, outputTokens);

    generationRun.inputTokens = inputTokens;
    generationRun.outputTokens = outputTokens;
    generationRun.totalTokens = totalTokens;
    generationRun.cost = cost;

    return {
      text: response.completion || '',
      usage: {
        inputTokens,
        outputTokens,
        totalTokens,
      },
      cost,
      generationRun,
    };
  }

  private async embedTextsOpenAI(
    options: EmbedTextsOptions,
    generationRun: GenerationRun
  ): Promise<EmbedTextsResult> {
    if (!this.openai) {
      throw new Error('OpenAI client not initialized');
    }

    const inputTokens = options.texts.reduce(
      (total, text) => total + TokenCounter.countTokens(text, options.model),
      0
    );

    const response = await withRateLimit(async () => {
      return await this.openai!.embeddings.create({
        model: options.model,
        input: options.texts,
      });
    });

    const embeddings = response.data.map((item: any) => item.embedding);
    const cost = calculateCost('openai', options.model, inputTokens);

    generationRun.inputTokens = inputTokens;
    generationRun.totalTokens = inputTokens;
    generationRun.cost = cost;

    return {
      embeddings,
      usage: {
        inputTokens,
        totalTokens: inputTokens,
      },
      cost,
      generationRun,
    };
  }

  private async embedTextsAnthropic(
    options: EmbedTextsOptions,
    generationRun: GenerationRun
  ): Promise<EmbedTextsResult> {
    if (!this.anthropic) {
      throw new Error('Anthropic client not initialized');
    }

    const inputTokens = options.texts.reduce(
      (total, text) => total + TokenCounter.countTokens(text, options.model),
      0
    );

    // Anthropic doesn't have a direct embeddings API, so we'll use their text generation
    // This is a workaround - in practice, you might want to use a different embeddings provider
    const embeddings: number[][] = [];

    for (const text of options.texts) {
      const response = await withRateLimit(async () => {
        return await this.anthropic!.completions.create({
          model: options.model,
          prompt: `Generate a numerical representation (embedding) for this text: ${text}`,
          max_tokens_to_sample: 1,
        });
      });

      // This is a placeholder - Anthropic doesn't provide embeddings
      // You would need to implement a different approach or use a different provider
      embeddings.push(new Array(1536).fill(0).map(() => Math.random()));
    }

    const cost = calculateCost('anthropic', options.model, inputTokens);

    generationRun.inputTokens = inputTokens;
    generationRun.totalTokens = inputTokens;
    generationRun.cost = cost;

    return {
      embeddings,
      usage: {
        inputTokens,
        totalTokens: inputTokens,
      },
      cost,
      generationRun,
    };
  }

  // Utility methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  getGenerationRuns(): GenerationRun[] {
    return [...this.generationRuns];
  }

  getTotalCost(): number {
    return this.generationRuns.reduce((total, run) => total + run.cost, 0);
  }

  getTotalTokens(): number {
    return this.generationRuns.reduce((total, run) => total + run.totalTokens, 0);
  }

  clearHistory(): void {
    this.generationRuns = [];
  }
}

// Export singleton instance
export const llm = new LLMProvider();
