import { z } from 'zod';

// Types for RAG functionality
export interface StructuredFields {
  problemStatement?: string;
  proposedSolution?: string;
  budget?: number;
  timeline?: string;
  expectedOutcomes?: string[];
  riskAssessment?: string;
  organization?: string;
  projectType?: string;
  targetAudience?: string;
  complianceRequirements?: string[];
}

export interface RetrievedChunk {
  id: string;
  content: string;
  documentRef: string;
  similarity: number;
  metadata?: Record<string, any>;
}

export interface InstructionSet {
  id: string;
  name: string;
  description: string;
  style: string;
  voice: string;
  requiredSections: string[];
  complianceNotes: string[];
  examples?: string[];
}

export interface ComplianceNotes {
  regulations: string[];
  requirements: string[];
  standards: string[];
  guidelines: string[];
}

export interface GeneratedDraft {
  sections: Record<string, string>;
  combinedDraft: string;
  retrievedContext: RetrievedChunk[];
  metadata: {
    instructionSetId: string;
    timestamp: Date;
    modelUsed?: string;
  };
}

// Validation schemas
const StructuredFieldsSchema = z.object({
  problemStatement: z.string().optional(),
  proposedSolution: z.string().optional(),
  budget: z.number().optional(),
  timeline: z.string().optional(),
  expectedOutcomes: z.array(z.string()).optional(),
  riskAssessment: z.string().optional(),
  organization: z.string().optional(),
  projectType: z.string().optional(),
  targetAudience: z.string().optional(),
  complianceRequirements: z.array(z.string()).optional(),
});

const RetrievedChunkSchema = z.object({
  id: z.string(),
  content: z.string(),
  documentRef: z.string(),
  similarity: z.number().min(0).max(1),
  metadata: z.record(z.any()).optional(),
});

const InstructionSetSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  style: z.string(),
  voice: z.string(),
  requiredSections: z.array(z.string()),
  complianceNotes: z.array(z.string()),
  examples: z.array(z.string()).optional(),
});

/**
 * Builds a concise search query from user brief and structured fields
 * @param userBrief - The user's brief description of their proposal
 * @param structuredFields - Additional structured field data
 * @returns A concise search string optimized for vector similarity
 */
export function buildQuery(userBrief: string, structuredFields: StructuredFields): string {
  const fields = StructuredFieldsSchema.parse(structuredFields);
  
  const queryParts: string[] = [];
  
  // Add the main user brief
  if (userBrief.trim()) {
    queryParts.push(userBrief.trim());
  }
  
  // Add problem statement if available
  if (fields.problemStatement) {
    queryParts.push(`problem: ${fields.problemStatement}`);
  }
  
  // Add proposed solution if available
  if (fields.proposedSolution) {
    queryParts.push(`solution: ${fields.proposedSolution}`);
  }
  
  // Add project type and organization context
  if (fields.projectType) {
    queryParts.push(`project type: ${fields.projectType}`);
  }
  
  if (fields.organization) {
    queryParts.push(`organization: ${fields.organization}`);
  }
  
  // Add target audience if specified
  if (fields.targetAudience) {
    queryParts.push(`target audience: ${fields.targetAudience}`);
  }
  
  // Add compliance requirements as context
  if (fields.complianceRequirements && fields.complianceRequirements.length > 0) {
    queryParts.push(`compliance: ${fields.complianceRequirements.join(', ')}`);
  }
  
  // Combine and clean up the query
  const query = queryParts.join(' ');
  
  // Remove extra whitespace and limit length for optimal vector search
  return query.replace(/\s+/g, ' ').trim().substring(0, 500);
}

/**
 * Retrieves relevant chunks using cosine similarity over pgvector
 * @param query - The search query string
 * @param k - Number of chunks to retrieve (default: 12)
 * @returns Array of retrieved chunks with document references
 */
export async function retrieve(query: string, k: number = 12): Promise<RetrievedChunk[]> {
  // This is a placeholder implementation - in a real system, this would:
  // 1. Generate embeddings for the query using the configured embeddings provider
  // 2. Perform cosine similarity search against pgvector database
  // 3. Return the top-k most similar chunks with metadata
  
  // For now, return mock data that matches the expected interface
  const mockChunks: RetrievedChunk[] = [
    {
      id: 'chunk_1',
      content: 'Government proposals require clear problem statements with quantifiable impact metrics and stakeholder analysis.',
      documentRef: 'gov_proposal_guide_v2.pdf',
      similarity: 0.95,
      metadata: { section: 'problem_statement', page: 12 }
    },
    {
      id: 'chunk_2',
      content: 'Budget justifications must include detailed cost breakdowns, market research, and comparison with similar projects.',
      documentRef: 'budget_guidelines_2024.pdf',
      similarity: 0.89,
      metadata: { section: 'budget', page: 8 }
    },
    {
      id: 'chunk_3',
      content: 'Risk assessment should cover technical, financial, operational, and external risks with mitigation strategies.',
      documentRef: 'risk_management_standards.pdf',
      similarity: 0.87,
      metadata: { section: 'risk_assessment', page: 15 }
    }
  ];
  
  // Validate the mock data
  return mockChunks.map(chunk => RetrievedChunkSchema.parse(chunk));
}

/**
 * Composes a strong system prompt for government proposals with style, voice, and required sections
 * @param instructionSet - The instruction set containing style, voice, and requirements
 * @param complianceNotes - Additional compliance requirements and notes
 * @returns A comprehensive system prompt string
 */
export function composeSystemPrompt(instructionSet: InstructionSet, complianceNotes: ComplianceNotes): string {
  const instructions = InstructionSetSchema.parse(instructionSet);
  
  const systemPrompt = `You are an expert government proposal writer specializing in ${instructions.name}.

STYLE AND VOICE:
${instructions.style}

WRITING VOICE:
${instructions.voice}

REQUIRED SECTIONS:
${instructions.requiredSections.map((section, index) => `${index + 1}. ${section}`).join('\n')}

COMPLIANCE REQUIREMENTS:
${instructions.complianceNotes.map(note => `• ${note}`).join('\n')}

ADDITIONAL COMPLIANCE NOTES:
${complianceNotes.regulations.map(reg => `• Regulation: ${reg}`).join('\n')}
${complianceNotes.requirements.map(req => `• Requirement: ${req}`).join('\n')}
${complianceNotes.standards.map(std => `• Standard: ${std}`).join('\n')}
${complianceNotes.guidelines.map(guideline => `• Guideline: ${guideline}`).join('\n')}

WRITING GUIDELINES:
- Use clear, professional language appropriate for government officials
- Include specific metrics and quantifiable outcomes where possible
- Ensure all claims are supported by evidence or references
- Follow the exact section structure provided
- Maintain consistency in tone and terminology throughout
- Include relevant compliance references where applicable

${instructions.examples ? `EXAMPLES:\n${instructions.examples.map(example => `• ${example}`).join('\n')}` : ''}

Generate comprehensive, well-structured content that meets all requirements and maintains the specified style and voice.`;

  return systemPrompt;
}

/**
 * Composes a minimal user message with context bullets from retrieved snippets
 * @param userBrief - The user's original brief
 * @param fields - Structured field data
 * @param retrievedSnippets - Retrieved chunks for context
 * @returns A concise user prompt with context
 */
export function composeUserPrompt(
  userBrief: string, 
  fields: StructuredFields, 
  retrievedSnippets: RetrievedChunk[]
): string {
  const validatedFields = StructuredFieldsSchema.parse(fields);
  const validatedSnippets = retrievedSnippets.map(snippet => RetrievedChunkSchema.parse(snippet));
  
  const contextBullets: string[] = [];
  
  // Add relevant retrieved snippets as context
  validatedSnippets.forEach((snippet, index) => {
    contextBullets.push(`• ${snippet.content} (Ref: ${snippet.documentRef})`);
  });
  
  // Add structured field information as context
  if (validatedFields.problemStatement) {
    contextBullets.push(`• Problem Statement: ${validatedFields.problemStatement}`);
  }
  
  if (validatedFields.proposedSolution) {
    contextBullets.push(`• Proposed Solution: ${validatedFields.proposedSolution}`);
  }
  
  if (validatedFields.budget) {
    contextBullets.push(`• Budget: $${validatedFields.budget.toLocaleString()}`);
  }
  
  if (validatedFields.timeline) {
    contextBullets.push(`• Timeline: ${validatedFields.timeline}`);
  }
  
  if (validatedFields.expectedOutcomes && validatedFields.expectedOutcomes.length > 0) {
    contextBullets.push(`• Expected Outcomes: ${validatedFields.expectedOutcomes.join(', ')}`);
  }
  
  if (validatedFields.organization) {
    contextBullets.push(`• Organization: ${validatedFields.organization}`);
  }
  
  if (validatedFields.projectType) {
    contextBullets.push(`• Project Type: ${validatedFields.projectType}`);
  }
  
  const userPrompt = `Please generate a comprehensive government proposal based on the following brief:

BRIEF:
${userBrief}

CONTEXT:
${contextBullets.join('\n')}

Please ensure the proposal follows all required sections and compliance requirements as specified in the system prompt.`;

  return userPrompt;
}

/**
 * Generates a complete draft proposal using the RAG pipeline
 * @param params - Parameters for draft generation
 * @returns Generated draft with structured sections and combined text
 */
export async function generateDraft({
  instructionSetId,
  fields,
  userBrief
}: {
  instructionSetId: string;
  fields: StructuredFields;
  userBrief: string;
}): Promise<GeneratedDraft> {
  // Validate inputs
  const validatedFields = StructuredFieldsSchema.parse(fields);
  
  // Step 1: Build search query
  const query = buildQuery(userBrief, validatedFields);
  
  // Step 2: Retrieve relevant chunks
  const retrievedChunks = await retrieve(query, 12);
  
  // Step 3: Get instruction set (placeholder - would come from database)
  const instructionSet: InstructionSet = {
    id: instructionSetId,
    name: 'Government Proposal Generator',
    description: 'Generates comprehensive government proposals following federal guidelines',
    style: 'Professional, clear, and authoritative tone suitable for government officials. Use active voice and specific, measurable language.',
    voice: 'Confident and knowledgeable, demonstrating expertise while remaining accessible to diverse stakeholders.',
    requiredSections: [
      'Executive Summary',
      'Problem Statement',
      'Proposed Solution',
      'Budget and Justification',
      'Timeline and Milestones',
      'Expected Outcomes',
      'Risk Assessment',
      'Compliance and Regulatory Considerations'
    ],
    complianceNotes: [
      'Follow federal acquisition regulations (FAR)',
      'Include required certifications and assurances',
      'Ensure accessibility compliance (Section 508)',
      'Address data security and privacy requirements'
    ],
    examples: [
      'Successful proposal that secured $2M funding for digital infrastructure',
      'Compliance-focused proposal that passed all regulatory reviews'
    ]
  };
  
  // Step 4: Compose compliance notes (placeholder - would come from database)
  const complianceNotes: ComplianceNotes = {
    regulations: ['Federal Acquisition Regulation (FAR)', 'Americans with Disabilities Act (ADA)'],
    requirements: ['Section 508 compliance', 'Data security standards'],
    standards: ['NIST Cybersecurity Framework', 'ISO 27001'],
    guidelines: ['OMB Circular A-11', 'GSA Acquisition Manual']
  };
  
  // Step 5: Compose system and user prompts
  const systemPrompt = composeSystemPrompt(instructionSet, complianceNotes);
  const userPrompt = composeUserPrompt(userBrief, validatedFields, retrievedChunks);
  
  // Step 6: Call LLM adapter (placeholder - would integrate with actual LLM)
  const mockSections = {
    'Executive Summary': 'This proposal outlines a comprehensive solution to address the identified challenges through innovative approaches and proven methodologies.',
    'Problem Statement': validatedFields.problemStatement || 'The problem statement will be developed based on the provided brief and context.',
    'Proposed Solution': validatedFields.proposedSolution || 'The proposed solution will be detailed based on the requirements and constraints.',
    'Budget and Justification': `Total budget: $${validatedFields.budget?.toLocaleString() || 'TBD'}. Detailed justification will be provided for all budget items.`,
    'Timeline and Milestones': validatedFields.timeline || 'Project timeline will be established based on scope and requirements.',
    'Expected Outcomes': validatedFields.expectedOutcomes?.join(', ') || 'Specific outcomes will be defined based on project objectives.',
    'Risk Assessment': validatedFields.riskAssessment || 'Comprehensive risk assessment will be conducted covering all project aspects.',
    'Compliance and Regulatory Considerations': 'All applicable regulations and compliance requirements will be addressed.'
  };
  
  const combinedDraft = Object.entries(mockSections)
    .map(([section, content]) => `## ${section}\n\n${content}`)
    .join('\n\n');
  
  return {
    sections: mockSections,
    combinedDraft,
    retrievedContext: retrievedChunks,
    metadata: {
      instructionSetId,
      timestamp: new Date(),
      modelUsed: 'mock-llm'
    }
  };
}
