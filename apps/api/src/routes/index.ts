import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { upload, processDocumentIngestion, processSecureFileUpload } from '../utils/fileProcessing';
import { 
  extractPlaceholderKeys, 
  validateTemplatePlaceholders, 
  generateTemplateFiles,
  type PlaceholderKey,
  type TemplateValidation,
  type TemplateData
} from '../utils/templateProcessing';
import { proposalFieldValidator } from '../utils/proposalFieldValidator';
import { findRelevantChunks, generateProposalDraft, createGenerationRun } from '../utils/aiGeneration';
import { DraftParser } from '../utils/draftParser';
import { ProposalDraftEnhancer } from '../utils/proposalDraftEnhancer';
import { env } from '@gov-proposal-ai/shared';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { generateToken, verifyToken } from './auth';
import { testFillTemplate } from './testFill';

// Initialize job queue for ingestion
let ingestionQueue: Queue | null = null;

async function initializeIngestionQueue(): Promise<void> {
  if (process.env.REDIS_URL) {
    const redis = new IORedis(process.env.REDIS_URL);
    ingestionQueue = new Queue('ingest-document', {
      connection: redis,
      defaultJobOptions: {
        removeOnComplete: 10,
        removeOnFail: 5,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    });
    console.log('✅ Ingestion queue initialized with Redis');
  } else {
    console.log('⚠️ No Redis URL provided, ingestion jobs will be processed synchronously');
  }
}

// Initialize queue on module load
initializeIngestionQueue().catch(console.error);

// POST /upload - Upload file with enhanced security
export const uploadFile = async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Process file with security validation and encryption
    const secureResult = await processSecureFileUpload(
      file.path,
      file.originalname,
      file.mimetype,
      file.size
    );
    
    if (!secureResult.success) {
      return res.status(400).json({ 
        error: 'File validation failed', 
        details: secureResult.errors 
      });
    }
    
    // Calculate file checksum for deduplication
    const crypto = require('crypto');
    const fs = require('fs');
    const fileBuffer = fs.readFileSync(secureResult.encryptedFilePath!);
    const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    
    // Create document record with encrypted filename
    const document = await prisma.document.create({
      data: {
        ownerId: req.user?.id || 'system',
        sourceType: 'UPLOAD',
        filename: secureResult.sanitizedFilename, // Store sanitized original name
        filePath: secureResult.encryptedFilePath, // Store encrypted file path
        mime: file.mimetype,
        checksum,
      },
    });
    
    res.json({
      documentId: document.id,
      fileName: secureResult.sanitizedFilename,
      fileSize: file.size,
      mimeType: file.mimetype,
      checksum,
      encryptedFilename: secureResult.encryptedFilename,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
};

// POST /ingest/:documentId - Ingest document
export const ingestDocument = async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    
    // Get document from database
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    if (!document.filePath) {
      return res.status(400).json({ error: 'Document has no file path' });
    }
    
    // Check if document is already being processed or has been processed
    const existingChunks = await prisma.chunk.findMany({
      where: { documentId },
    });
    
    if (existingChunks.length > 0) {
      return res.status(400).json({ 
        error: 'Document already processed',
        chunksCount: existingChunks.length 
      });
    }
    
    // Use job queue if available, otherwise process synchronously
    if (ingestionQueue) {
      // Enqueue job for background processing
      const job = await ingestionQueue.add('ingest-document', {
        documentId,
        filePath: document.filePath,
        userId: document.ownerId,
      }, {
        jobId: `ingest-${documentId}`,
      });
      
      res.json({
        documentId,
        jobId: job.id,
        status: 'queued',
        message: 'Document ingestion job queued for processing',
      });
    } else {
      // Fallback to synchronous processing
      console.log('⚠️ Processing document synchronously (no Redis queue available)');
      const startTime = Date.now();
      
      const result = await processDocumentIngestion(documentId);
      const processingTime = Date.now() - startTime;
      
      res.json({
        documentId,
        chunksCreated: result.chunksCreated,
        embeddingsCreated: result.embeddingsCreated,
        processingTime,
        status: 'completed',
      });
    }
  } catch (error) {
    console.error('Ingest error:', error);
    res.status(500).json({ error: 'Failed to ingest document' });
  }
};

// GET /ingest/:documentId/status - Get ingestion job status
export const getIngestionStatus = async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    
    if (!ingestionQueue) {
      return res.status(503).json({ error: 'Job queue not available' });
    }
    
    const jobId = `ingest-${documentId}`;
    const job = await ingestionQueue.getJob(jobId);
    
    if (!job) {
      // Check if document has been processed (chunks exist)
      const chunks = await prisma.chunk.findMany({
        where: { documentId },
        include: { embedding: true },
      });
      
      if (chunks.length > 0) {
        return res.json({
          documentId,
          status: 'completed',
          chunksCount: chunks.length,
          embeddingsCount: chunks.filter(c => c.embedding).length,
        });
      }
      
      return res.status(404).json({ error: 'Job not found' });
    }
    
    const state = await job.getState();
    const progress = job.progress;
    
    res.json({
      documentId,
      jobId: job.id,
      status: state,
      progress: typeof progress === 'number' ? progress : 0,
      createdAt: new Date(job.timestamp),
      processedOn: job.processedOn ? new Date(job.processedOn) : null,
      finishedOn: job.finishedOn ? new Date(job.finishedOn) : null,
      failedReason: job.failedReason,
    });
  } catch (error) {
    console.error('Get ingestion status error:', error);
    res.status(500).json({ error: 'Failed to get ingestion status' });
  }
};

// GET /templates - List templates
export const getTemplates = async (req: Request, res: Response) => {
  try {
    const templates = await prisma.template.findMany({
      include: {
        creator: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: { proposals: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json({ templates });
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
};

// POST /templates - Create template
export const createTemplate = async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({ error: 'No template file uploaded' });
    }
    
    // Extract placeholder keys using new template engine
    const placeholderKeys: PlaceholderKey[] = await extractPlaceholderKeys(file.path);
    
    // Create template record
    const template = await prisma.template.create({
      data: {
        name,
        description,
        filePath: file.path,
        placeholderKeys: placeholderKeys as any, // Store as JSON
        createdBy: req.user?.id || 'system',
      },
    });
    
    res.json({
      template,
      placeholderKeys,
    });
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
};

// GET /instructions - List instruction sets
export const getInstructionSets = async (req: Request, res: Response) => {
  try {
    const instructionSets = await prisma.instructionSet.findMany({
      include: {
        creator: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json({ instructionSets });
  } catch (error) {
    console.error('Get instruction sets error:', error);
    res.status(500).json({ error: 'Failed to fetch instruction sets' });
  }
};

// POST /draft - Create proposal draft
export const createDraft = async (req: Request, res: Response) => {
  try {
    const { title, client, companyIds, submission, customFields, instructionSetId, userBrief } = req.body;
    
    // Find relevant chunks using RAG
    const relevantChunks = await findRelevantChunks(userBrief, 10);
    
    // Generate proposal draft
    const { draft, tokensUsed, costCents, guardrailsReport } = await generateProposalDraft(
      instructionSetId,
      userBrief,
      relevantChunks
    );
    
    // Parse draft into structured sections with evidence excerpts
    const { structuredSections, raw } = DraftParser.parseDraftIntoStructuredSections(draft, relevantChunks);
    
    // Create proposal record
    const proposal = await prisma.proposal.create({
      data: {
        title,
        client,
        companyIds,
        submission,
        customFields,
        draft,
        createdBy: req.user?.id || 'system',
      },
    });
    
    // Enhance proposal with past performance data
    console.log('🔍 Enhancing proposal with past performance data...');
    await ProposalDraftEnhancer.enhanceProposalWithPastPerformance(proposal.id, {
      title,
      client,
      companyIds,
      submission,
      customFields,
    });
    
    // Create generation run record
    const generationRun = await createGenerationRun(
      proposal.id,
      env.LLM_PROVIDER === 'openai' ? 'gpt-4-turbo-preview' : 'claude-3-sonnet-20240229',
      Math.floor(tokensUsed * 0.7), // Approximate input tokens
      Math.floor(tokensUsed * 0.3), // Approximate output tokens
      costCents,
      { userBrief, relevantChunks: relevantChunks.length },
      guardrailsReport
    );
    
    res.json({
      proposalId: proposal.id,
      draft,
      structuredSections,
      raw,
      generationRunId: generationRun.id,
      tokensUsed,
      costCents,
    });
  } catch (error) {
    console.error('Create draft error:', error);
    res.status(500).json({ error: 'Failed to create proposal draft' });
  }
};

// GET /proposals/:id/past-performance - Get past performance data for a proposal
export const getProposalPastPerformance = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const pastPerformance = await ProposalDraftEnhancer.getProposalPastPerformance(id);
    
    res.json({ pastPerformance });
  } catch (error) {
    console.error('Get past performance error:', error);
    res.status(500).json({ error: 'Failed to fetch past performance data' });
  }
};

// GET /past-performance/search - Search past performance by agency
export const searchPastPerformance = async (req: Request, res: Response) => {
  try {
    const { agency } = req.query;
    
    if (!agency || typeof agency !== 'string') {
      return res.status(400).json({ error: 'Agency parameter is required' });
    }
    
    const pastPerformance = await prisma.pastPerformance.findMany({
      where: {
        agency: {
          contains: agency,
          mode: 'insensitive',
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 10,
    });
    
    res.json({ pastPerformance });
  } catch (error) {
    console.error('Search past performance error:', error);
    res.status(500).json({ error: 'Failed to search past performance data' });
  }
};

// POST /finalize/:proposalId - Finalize proposal
export const finalizeProposal = async (req: Request, res: Response) => {
  try {
    const { proposalId } = req.params;
    const { templateId, fieldMap = {} }: { templateId: string; fieldMap: TemplateData } = req.body;
    
    // Get proposal
    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId },
    });
    
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }
    
    // Get template
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });
    
    if (!template || !template.filePath) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    // Validate placeholders using new template engine
    const validation: TemplateValidation = await validateTemplatePlaceholders(
      templateId,
      proposal,
      fieldMap
    );
    
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Template validation failed',
        missing: validation.missing,
        unused: validation.unused,
        warnings: validation.warnings,
      });
    }
    
    // Generate files using new template engine
    const outputDir = env.BLOB_STORAGE_DIR;
    const filename = `proposal-${proposalId}`;
    
    const generatedFiles = await generateTemplateFiles(
      templateId,
      proposal,
      fieldMap,
      outputDir,
      filename
    );
    
    // Update proposal
    await prisma.proposal.update({
      where: { id: proposalId },
      data: {
        status: 'FINAL',
        templateId,
        draft: proposal.draft, // Keep original draft
      },
    });
    
    res.json({
      proposalId,
      docxPath: generatedFiles.docxPath,
      pdfPath: generatedFiles.pdfPath,
      docxSize: generatedFiles.docxSize,
      pdfSize: generatedFiles.pdfSize,
      validation,
    });
  } catch (error) {
    console.error('Finalize proposal error:', error);
    res.status(500).json({ error: 'Failed to finalize proposal' });
  }
};

// GET /proposals/:id - Get proposal
export const getProposal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const proposal = await prisma.proposal.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, name: true, email: true },
        },
        template: {
          select: { id: true, name: true },
        },
        generationRuns: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
    
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }
    
    res.json({ proposal });
  } catch (error) {
    console.error('Get proposal error:', error);
    res.status(500).json({ error: 'Failed to fetch proposal' });
  }
};

// POST /templates/:templateId/validate - Validate template placeholders
export const validateTemplate = async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { proposalData, fieldMap = {} }: { proposalData: any; fieldMap: TemplateData } = req.body;
    
    const validation: TemplateValidation = await validateTemplatePlaceholders(
      templateId,
      proposalData,
      fieldMap
    );
    
    res.json({
      templateId,
      validation,
    });
  } catch (error) {
    console.error('Validate template error:', error);
    res.status(500).json({ error: 'Failed to validate template' });
  }
};

// POST /proposals/:proposalId/validate-fields - Validate proposal fields against template placeholders
export const validateProposalFields = async (req: Request, res: Response) => {
  try {
    const { proposalId } = req.params;
    const { templateId, actorId = 'system' } = req.body;
    
    // Get proposal data
    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId }
    });
    
    if (!proposal) {
      return res.status(404).json({ error: 'Proposal not found' });
    }
    
    // Use templateId from proposal if not provided in request
    const targetTemplateId = templateId || proposal.templateId;
    
    if (!targetTemplateId) {
      return res.status(400).json({ error: 'Template ID is required' });
    }
    
    // Validate proposal fields
    const validationResult = await proposalFieldValidator.validateProposalFields(
      targetTemplateId,
      proposal,
      actorId
    );
    
    res.json({
      proposalId,
      templateId: targetTemplateId,
      validation: validationResult,
    });
  } catch (error) {
    console.error('Validate proposal fields error:', error);
    res.status(500).json({ error: 'Failed to validate proposal fields' });
  }
};

// GET /proposals/:proposalId/validation-history - Get validation history for a proposal
export const getProposalValidationHistory = async (req: Request, res: Response) => {
  try {
    const { proposalId } = req.params;
    
    const validationHistory = await proposalFieldValidator.getValidationHistory(proposalId);
    
    res.json({
      proposalId,
      validationHistory,
    });
  } catch (error) {
    console.error('Get proposal validation history error:', error);
    res.status(500).json({ error: 'Failed to fetch validation history' });
  }
};

// GET /templates/:templateId/placeholders - Get template placeholder keys
export const getTemplatePlaceholders = async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });
    
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    const placeholderKeys = template.placeholderKeys as PlaceholderKey[];
    
    res.json({
      templateId,
      placeholderKeys,
    });
  } catch (error) {
    console.error('Get template placeholders error:', error);
    res.status(500).json({ error: 'Failed to fetch template placeholders' });
  }
};

// Export test fill function
export { testFillTemplate };

