// Types
export interface Proposal {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
  content: ProposalContent;
}

export interface ProposalContent {
  executiveSummary: string;
  problemStatement: string;
  proposedSolution: string;
  budget: BudgetItem[];
  timeline: TimelineItem[];
  expectedOutcomes: string[];
  riskAssessment: string;
}

export interface BudgetItem {
  category: string;
  description: string;
  amount: number;
  justification: string;
}

export interface TimelineItem {
  phase: string;
  description: string;
  startDate: Date;
  endDate: Date;
  deliverables: string[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'reviewer';
  organization: string;
}

// Utils
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};

// Environment configuration
export { env, isProduction, isDevelopment, isTest, isOpenAIProvider, isAnthropicProvider, isOpenAIEmbeddings, isAnthropicEmbeddings } from './env';

// RAG module
export { 
  buildQuery, 
  retrieve, 
  composeSystemPrompt, 
  composeUserPrompt, 
  generateDraft,
  type StructuredFields,
  type RetrievedChunk,
  type InstructionSet,
  type ComplianceNotes,
  type GeneratedDraft
} from './rag';

// LLM module
export {
  llm,
  LLMProvider,
  type ChatMessage,
  type GenerationRun,
  type GenerateTextOptions,
  type GenerateTextResult,
  type EmbedTextsOptions,
  type EmbedTextsResult
} from './llm';

// Prompt Templates
export const PROMPT_TEMPLATES = {
  EXECUTIVE_SUMMARY: `
Write a compelling executive summary for a government proposal with the following details:
- Problem: {problemStatement}
- Solution: {proposedSolution}
- Budget: {budget}
- Timeline: {timeline}

The executive summary should be:
- 2-3 paragraphs maximum
- Clear and concise
- Highlight the key benefits and impact
- Professional tone suitable for government officials
`,

  PROBLEM_STATEMENT: `
Develop a comprehensive problem statement for a government proposal based on:
- Current situation: {currentSituation}
- Challenges faced: {challenges}
- Impact on stakeholders: {impact}
- Data/evidence: {evidence}

The problem statement should:
- Clearly define the problem
- Quantify the impact where possible
- Reference relevant data or studies
- Be specific and actionable
`,

  SOLUTION_DESCRIPTION: `
Create a detailed solution description for a government proposal including:
- Proposed approach: {approach}
- Key components: {components}
- Implementation strategy: {strategy}
- Expected outcomes: {outcomes}

The solution should:
- Address all aspects of the problem
- Be realistic and achievable
- Include specific deliverables
- Demonstrate innovation where applicable
`,

  BUDGET_JUSTIFICATION: `
Provide detailed budget justification for the following items:
- Budget items: {budgetItems}
- Market rates: {marketRates}
- Previous similar projects: {similarProjects}

Each budget item should include:
- Detailed cost breakdown
- Market research supporting the cost
- Comparison with similar projects
- Clear justification for necessity
`,

  RISK_ASSESSMENT: `
Conduct a comprehensive risk assessment for a government proposal covering:
- Project scope: {scope}
- Timeline: {timeline}
- Resources: {resources}
- External factors: {externalFactors}

For each identified risk, provide:
- Risk description
- Likelihood (Low/Medium/High)
- Impact (Low/Medium/High)
- Mitigation strategies
- Contingency plans
`
} as const;

