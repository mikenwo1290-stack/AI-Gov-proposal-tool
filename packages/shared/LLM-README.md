# LLM Provider Interface

A provider-agnostic interface for Large Language Model (LLM) operations supporting OpenAI and Anthropic APIs.

## Features

- **Provider Agnostic**: Supports both OpenAI and Anthropic APIs via environment configuration
- **Token Counting**: Accurate token counting using tiktoken for OpenAI models
- **Rate Limiting**: Built-in exponential backoff retry logic for rate limit handling
- **Cost Tracking**: Automatic cost calculation and usage logging
- **Type Safety**: Full TypeScript support with comprehensive type definitions

## Configuration

Set the following environment variables:

```bash
# Provider selection
LLM_PROVIDER=openai  # or 'anthropic'
EMBEDDINGS_PROVIDER=openai  # or 'anthropic'

# API Keys
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
```

## Usage

### Basic Text Generation

```typescript
import { llm, type ChatMessage } from '@gov-proposal-ai/shared';

const messages: ChatMessage[] = [
  { role: 'user', content: 'Write a brief summary of AI in government.' }
];

const result = await llm.generateText({
  model: 'gpt-3.5-turbo', // or 'claude-3-haiku'
  system: 'You are a helpful assistant.',
  messages,
  temperature: 0.7,
  maxTokens: 200
});

console.log(result.text);
console.log('Tokens used:', result.usage);
console.log('Cost:', result.cost);
```

### Text Embeddings

```typescript
const texts = [
  'Government proposal for AI implementation',
  'Budget allocation for technology upgrades'
];

const result = await llm.embedTexts({
  model: 'text-embedding-3-small',
  texts
});

console.log('Embeddings:', result.embeddings);
console.log('Usage:', result.usage);
```

### Usage Statistics

```typescript
// Get total cost across all operations
const totalCost = llm.getTotalCost();

// Get total tokens used
const totalTokens = llm.getTotalTokens();

// Get all generation runs
const runs = llm.getGenerationRuns();

// Clear history
llm.clearHistory();
```

## API Reference

### `generateText(options: GenerateTextOptions): Promise<GenerateTextResult>`

Generates text using the configured LLM provider.

**Options:**
- `model: string` - Model name (e.g., 'gpt-3.5-turbo', 'claude-3-haiku')
- `system?: string` - System prompt
- `messages: ChatMessage[]` - Conversation messages
- `temperature?: number` - Randomness (0-1)
- `maxTokens?: number` - Maximum tokens to generate
- `topP?: number` - Nucleus sampling parameter
- `frequencyPenalty?: number` - Frequency penalty (OpenAI only)
- `presencePenalty?: number` - Presence penalty (OpenAI only)

**Returns:**
- `text: string` - Generated text
- `usage: { inputTokens, outputTokens, totalTokens }` - Token usage
- `cost: number` - Estimated cost
- `generationRun: GenerationRun` - Detailed run information

### `embedTexts(options: EmbedTextsOptions): Promise<EmbedTextsResult>`

Generates embeddings for multiple texts.

**Options:**
- `model: string` - Embedding model name
- `texts: string[]` - Texts to embed

**Returns:**
- `embeddings: number[][]` - Array of embedding vectors
- `usage: { inputTokens, totalTokens }` - Token usage
- `cost: number` - Estimated cost
- `generationRun: GenerationRun` - Detailed run information

## Supported Models

### OpenAI Models
- **Text Generation**: gpt-4, gpt-4-turbo, gpt-3.5-turbo
- **Embeddings**: text-embedding-3-small, text-embedding-3-large, text-embedding-ada-002

### Anthropic Models
- **Text Generation**: claude-3-opus, claude-3-sonnet, claude-3-haiku
- **Embeddings**: Not directly supported (placeholder implementation)

## Rate Limiting

The interface automatically handles rate limits with exponential backoff:

- **Max Retries**: 5 attempts
- **Base Delay**: 1 second
- **Max Delay**: 30 seconds
- **Backoff Multiplier**: 2x

## Cost Calculation

Approximate costs per 1K tokens (as of 2024):

| Model | Input Cost | Output Cost |
|-------|------------|-------------|
| gpt-4 | $0.03 | $0.06 |
| gpt-4-turbo | $0.01 | $0.03 |
| gpt-3.5-turbo | $0.0015 | $0.002 |
| claude-3-opus | $0.015 | $0.075 |
| claude-3-sonnet | $0.003 | $0.015 |
| claude-3-haiku | $0.00025 | $0.00125 |

## Error Handling

The interface provides comprehensive error handling:

- **Rate Limit Errors**: Automatic retry with exponential backoff
- **Authentication Errors**: Clear error messages for invalid API keys
- **Model Errors**: Specific error handling for unsupported models
- **Network Errors**: Retry logic for transient network issues

## Type Definitions

```typescript
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GenerationRun {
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
```

## Examples

See `src/llm-example.ts` for comprehensive usage examples including:
- Basic text generation
- Multi-turn conversations
- Embedding generation
- Rate limit handling
- Usage statistics
