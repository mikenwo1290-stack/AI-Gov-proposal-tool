import { env } from '@gov-proposal-ai/shared';
import { prisma } from '../lib/prisma';
import { GuardrailsPostProcessor } from './guardrailsPostProcessor';
import { GuardrailsReport } from '../types/guardrails';
import { recordRAGLatency, recordLLMTokens, recordLLMCost } from './metrics';

// RAG (Retrieval Augmented Generation) - find relevant chunks
export const findRelevantChunks = async (
  query: string,
  limit: number = 10
): Promise<Array<{ chunk: any; similarity: number }>> => {
  const startTime = Date.now();
  try {
    // Generate embedding for the query
    const queryEmbedding = await generateQueryEmbedding(query);
    
    // Use raw SQL to perform vector similarity search
    const results = await prisma.$queryRaw`
      SELECT 
        c.id,
        c.text,
        c.document_id,
        c.ord,
        1 - (e.vector <=> ${queryEmbedding}::vector) as similarity
      FROM chunks c
      JOIN embeddings e ON c.id = e.chunk_id
      ORDER BY e.vector <=> ${queryEmbedding}::vector
      LIMIT ${limit}
    `;
    
    const duration = (Date.now() - startTime) / 1000;
    recordRAGLatency('find_relevant_chunks', duration);
    
    return results as Array<{ chunk: any; similarity: number }>;
  } catch (error) {
    const duration = (Date.now() - startTime) / 1000;
    recordRAGLatency('find_relevant_chunks_error', duration);
    console.error('Error finding relevant chunks:', error);
    throw new Error('Failed to find relevant chunks');
  }
};

// Generate embedding for query
const generateQueryEmbedding = async (text: string): Promise<number[]> => {
  if (env.EMBEDDINGS_PROVIDER === 'openai') {
    const { OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    
    return response.data[0].embedding;
  } else {
    throw new Error(`Unsupported embeddings provider: ${env.EMBEDDINGS_PROVIDER}`);
  }
};

// Generate proposal draft using LLM
export const generateProposalDraft = async (
  instructionSetId: string,
  userBrief: string,
  relevantChunks: Array<{ chunk: any; similarity: number }>
): Promise<{ draft: string; tokensUsed: number; costCents: number; guardrailsReport?: GuardrailsReport }> => {
  try {
    // Get instruction set
    const instructionSet = await prisma.instructionSet.findUnique({
      where: { id: instructionSetId },
    });
    
    if (!instructionSet) {
      throw new Error('Instruction set not found');
    }
    
    // Prepare context from relevant chunks
    const context = relevantChunks
      .map(({ chunk }) => chunk.text)
      .join('\n\n');
    
    // Prepare the prompt
    const systemPrompt = instructionSet.systemPrompt;
    const userPrompt = `
User Brief: ${userBrief}

Relevant Context from Knowledge Base:
${context}

Please generate a comprehensive government proposal draft based on the user brief and relevant context. Follow the instruction set guidelines and ensure the proposal is professional, compliant, and compelling.
`;
    
    let response: any;
    let tokensUsed = 0;
    let costCents = 0;
    
    if (env.LLM_PROVIDER === 'openai') {
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
      
      response = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      });
      
      tokensUsed = (response.usage?.prompt_tokens || 0) + (response.usage?.completion_tokens || 0);
      costCents = Math.round(tokensUsed * 0.0003); // Approximate cost
      
      // Record metrics
      recordLLMTokens('openai', 'gpt-4-turbo-preview', 'input', response.usage?.prompt_tokens || 0);
      recordLLMTokens('openai', 'gpt-4-turbo-preview', 'output', response.usage?.completion_tokens || 0);
      recordLLMCost('openai', 'gpt-4-turbo-preview', costCents);
      
    } else if (env.LLM_PROVIDER === 'anthropic') {
      const { Anthropic } = await import('@anthropic-ai/sdk');
      const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
      
      response = await anthropic.messages.create({
        model: 'claude-3-sonnet-20240229',
        max_tokens: 4000,
        messages: [
          { role: 'user', content: `${systemPrompt}\n\n${userPrompt}` },
        ],
      });
      
      tokensUsed = (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0);
      costCents = Math.round(tokensUsed * 0.00015); // Approximate cost
      
      // Record metrics
      recordLLMTokens('anthropic', 'claude-3-sonnet-20240229', 'input', response.usage?.input_tokens || 0);
      recordLLMTokens('anthropic', 'claude-3-sonnet-20240229', 'output', response.usage?.output_tokens || 0);
      recordLLMCost('anthropic', 'claude-3-sonnet-20240229', costCents);
      
    } else {
      throw new Error(`Unsupported LLM provider: ${env.LLM_PROVIDER}`);
    }
    
    let draft = response.content?.[0]?.text || response.choices?.[0]?.message?.content || '';
    
    // Process through guardrails post-processor
    let guardrailsReport: GuardrailsReport | undefined;
    if (instructionSet.guardrails && instructionSet.guardrails.length > 0) {
      try {
        const postProcessor = new GuardrailsPostProcessor(instructionSet.guardrails as any);
        guardrailsReport = await postProcessor.processContent(draft);
        
        // Use corrected content if corrections were applied
        if (guardrailsReport.appliedCorrections > 0) {
          draft = guardrailsReport.correctedContent;
        }
      } catch (error) {
        console.error('Error processing guardrails:', error);
        // Continue with original draft if guardrails processing fails
      }
    }
    
    return {
      draft,
      tokensUsed,
      costCents,
      guardrailsReport,
    };
  } catch (error) {
    console.error('Error generating proposal draft:', error);
    throw new Error('Failed to generate proposal draft');
  }
};

// Create generation run record
export const createGenerationRun = async (
  proposalId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  costCents: number,
  prompt: any,
  guardrailsReport?: GuardrailsReport
) => {
  return await prisma.generationRun.create({
    data: {
      proposalId,
      model,
      inputTokens,
      outputTokens,
      costCents,
      prompt,
      meta: {
        guardrailsReport: guardrailsReport ? {
          violations: guardrailsReport.violations,
          summary: guardrailsReport.summary,
          appliedCorrections: guardrailsReport.appliedCorrections,
          timestamp: guardrailsReport.timestamp
        } : undefined
      },
    },
  });
};
