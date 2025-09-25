import { z } from 'zod';

// Base schemas
export const DocumentIdSchema = z.string().cuid();
export const ProposalIdSchema = z.string().cuid();
export const TemplateIdSchema = z.string().cuid();
export const InstructionSetIdSchema = z.string().cuid();

// Upload schemas
export const UploadResponseSchema = z.object({
  documentId: DocumentIdSchema,
  fileName: z.string(),
  fileSize: z.number(),
  mimeType: z.string(),
});

// Ingest schemas
export const IngestRequestSchema = z.object({
  documentId: DocumentIdSchema,
});

export const IngestResponseSchema = z.object({
  documentId: DocumentIdSchema,
  chunksCreated: z.number(),
  embeddingsCreated: z.number(),
  processingTime: z.number(),
});

// Template schemas
export const TemplateSchema = z.object({
  id: TemplateIdSchema,
  name: z.string(),
  description: z.string().nullable(),
  filePath: z.string().nullable(),
  placeholderKeys: z.array(z.string()),
  createdBy: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateTemplateRequestSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const CreateTemplateResponseSchema = z.object({
  template: TemplateSchema,
  placeholderKeys: z.array(z.string()),
});

// Instruction Set schemas
export const InstructionSetSchema = z.object({
  id: InstructionSetIdSchema,
  name: z.string(),
  systemPrompt: z.string(),
  guardrails: z.record(z.any()),
  createdBy: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Proposal schemas
export const ProposalSchema = z.object({
  id: ProposalIdSchema,
  title: z.string(),
  client: z.record(z.any()),
  companyIds: z.record(z.any()),
  submission: z.record(z.any()),
  customFields: z.record(z.any()).nullable(),
  draft: z.string().nullable(),
  status: z.enum(['DRAFT', 'FINAL']),
  templateId: TemplateIdSchema.nullable(),
  createdBy: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const CreateDraftRequestSchema = z.object({
  title: z.string().min(1),
  client: z.record(z.any()),
  companyIds: z.record(z.any()),
  submission: z.record(z.any()),
  customFields: z.record(z.any()).optional(),
  instructionSetId: InstructionSetIdSchema,
  userBrief: z.string().min(1),
});

// Evidence excerpt schema
export const EvidenceExcerptSchema = z.object({
  documentId: DocumentIdSchema,
  ord: z.number(),
  text: z.string(),
  similarity: z.number(),
});

// Structured section schema
export const StructuredSectionSchema = z.object({
  content: z.string(),
  evidenceExcerpts: z.array(EvidenceExcerptSchema),
});

// Structured sections schema
export const StructuredSectionsSchema = z.object({
  executiveSummary: StructuredSectionSchema,
  approach: StructuredSectionSchema,
  management: StructuredSectionSchema,
  pastPerformance: StructuredSectionSchema,
  compliance: StructuredSectionSchema,
  pricing: StructuredSectionSchema,
  risks: StructuredSectionSchema,
  assumptions: StructuredSectionSchema,
  acceptance: StructuredSectionSchema,
});

export const CreateDraftResponseSchema = z.object({
  proposalId: ProposalIdSchema,
  draft: z.string(),
  structuredSections: StructuredSectionsSchema,
  raw: z.string(),
  generationRunId: z.string(),
  tokensUsed: z.number(),
  costCents: z.number(),
});

export const FinalizeRequestSchema = z.object({
  templateId: TemplateIdSchema,
  fieldMap: z.record(z.string()).optional(),
});

export const FinalizeResponseSchema = z.object({
  proposalId: ProposalIdSchema,
  docxPath: z.string(),
  pdfPath: z.string(),
  finalDraft: z.string(),
});

// Error schemas
export const ErrorSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  code: z.string().optional(),
  details: z.record(z.any()).optional(),
});

// Success schemas
export const SuccessSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.record(z.any()).optional(),
});
