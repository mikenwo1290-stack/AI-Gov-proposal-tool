// Example usage of the LLM provider-agnostic interface
import { llm, type ChatMessage } from './llm';

async function exampleUsage() {
  try {
    // Example 1: Generate text with system prompt and messages
    const messages: ChatMessage[] = [
      { role: 'user', content: 'Write a brief summary of artificial intelligence in government applications.' }
    ];

    const textResult = await llm.generateText({
      model: 'gpt-3.5-turbo', // or 'claude-3-haiku' for Anthropic
      system: 'You are a helpful assistant that writes clear, professional summaries.',
      messages,
      temperature: 0.7,
      maxTokens: 200
    });

    console.log('Generated text:', textResult.text);
    console.log('Token usage:', textResult.usage);
    console.log('Cost:', textResult.cost);
    console.log('Generation run:', textResult.generationRun);

    // Example 2: Generate embeddings for multiple texts
    const texts = [
      'Government proposal for AI implementation',
      'Budget allocation for technology upgrades',
      'Risk assessment for digital transformation'
    ];

    const embeddingResult = await llm.embedTexts({
      model: 'text-embedding-3-small', // OpenAI embeddings model
      texts
    });

    console.log('Embeddings:', embeddingResult.embeddings);
    console.log('Embedding usage:', embeddingResult.usage);
    console.log('Embedding cost:', embeddingResult.cost);

    // Example 3: Check overall usage statistics
    console.log('Total cost so far:', llm.getTotalCost());
    console.log('Total tokens used:', llm.getTotalTokens());
    console.log('All generation runs:', llm.getGenerationRuns());

  } catch (error) {
    console.error('Error:', error);
  }
}

// Example of conversation with multiple messages
async function conversationExample() {
  const conversation: ChatMessage[] = [
    { role: 'user', content: 'What are the key components of a government proposal?' },
    { role: 'assistant', content: 'A government proposal typically includes an executive summary, problem statement, proposed solution, budget, timeline, and risk assessment.' },
    { role: 'user', content: 'Can you elaborate on the budget section?' }
  ];

  const result = await llm.generateText({
    model: 'gpt-3.5-turbo',
    system: 'You are an expert in government proposal writing.',
    messages: conversation,
    temperature: 0.5
  });

  console.log('Conversation response:', result.text);
}

// Example of error handling with rate limits
async function rateLimitExample() {
  try {
    // This would trigger rate limiting if you make many requests quickly
    const promises = Array(10).fill(null).map(async (_, i) => {
      return llm.generateText({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: `Request ${i + 1}` }],
        temperature: 0.7
      });
    });

    const results = await Promise.all(promises);
    console.log('All requests completed:', results.length);
  } catch (error) {
    console.error('Rate limit or other error:', error);
  }
}

export { exampleUsage, conversationExample, rateLimitExample };
