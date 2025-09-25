import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { Request, Response } from 'express';
import { env } from '@gov-proposal-ai/shared';
import { prisma } from './lib/prisma';
import { authenticateApiKey, errorHandler, notFoundHandler, asyncHandler, validateRequest, authenticateJWT, requireAdmin, requireEditor, requireViewer } from './middleware';
import { upload } from './utils/fileProcessing';
import { logger, requestIdMiddleware, pinoHttpMiddleware } from './utils/logging';
import { register, metricsMiddleware } from './utils/metrics';
import {
  uploadFile,
  ingestDocument,
  getIngestionStatus,
  getTemplates,
  createTemplate,
  getInstructionSets,
  createDraft,
  finalizeProposal,
  getProposal,
  validateProposalFields,
  getProposalValidationHistory,
  getProposalPastPerformance,
  searchPastPerformance,
  testFillTemplate,
} from './routes';
import { generateToken, verifyToken } from './routes/auth';
import { swaggerRouter } from './docs/openapi';
import { z } from 'zod';
import { 
  DocumentIdSchema, 
  ProposalIdSchema, 
  CreateDraftRequestSchema, 
  FinalizeRequestSchema 
} from './schemas';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: env.NEXTAUTH_URL,
  credentials: true,
}));

// Request ID and logging middleware (before other middleware)
app.use(requestIdMiddleware);
app.use(pinoHttpMiddleware);

// Metrics middleware
app.use(metricsMiddleware);

// Morgan logging (keep for compatibility, but pino will be primary)
app.use(morgan('combined'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API Documentation
app.use('/api', swaggerRouter);

// Health check endpoint
app.get('/health', asyncHandler(async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: 'connected',
      requestId: req.requestId
    });
  } catch (error) {
    req.log?.error({ error }, 'Health check failed');
    res.status(500).json({ 
      status: 'error',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      requestId: req.requestId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}));

// Metrics endpoint for Prometheus scraping
app.get('/metrics', async (req: Request, res: Response) => {
  try {
    res.set('Content-Type', register.contentType);
    const metrics = await register.metrics();
    res.end(metrics);
  } catch (error) {
    req.log?.error({ error }, 'Failed to generate metrics');
    res.status(500).end('Failed to generate metrics');
  }
});

// Auth routes (no API key required)
app.post('/api/auth/token', asyncHandler(generateToken));
app.get('/api/auth/verify', asyncHandler(verifyToken));

// API Routes with authentication
app.use('/api', authenticateApiKey);

// File upload route (requires viewer role)
app.post('/api/upload', authenticateJWT, requireViewer, upload.single('file'), asyncHandler(uploadFile));

// Document ingestion routes (requires viewer role)
app.post('/api/ingest/:documentId', 
  authenticateJWT,
  requireViewer,
  validateRequest({ params: z.object({ documentId: DocumentIdSchema }) }),
  asyncHandler(ingestDocument)
);
app.get('/api/ingest/:documentId/status', 
  authenticateJWT,
  requireViewer,
  validateRequest({ params: z.object({ documentId: DocumentIdSchema }) }),
  asyncHandler(getIngestionStatus)
);

// Template routes (admin can create, all can view)
app.get('/api/templates', authenticateJWT, requireViewer, asyncHandler(getTemplates));
app.post('/api/templates', authenticateJWT, requireAdmin, upload.single('file'), asyncHandler(createTemplate));
app.post('/api/templates/test-fill', authenticateJWT, requireEditor, asyncHandler(testFillTemplate));

// Instruction set routes (admin can create, all can view)
app.get('/api/instructions', authenticateJWT, requireViewer, asyncHandler(getInstructionSets));

// Proposal routes (requires editor role)
app.post('/api/draft', 
  authenticateJWT,
  requireEditor,
  validateRequest({ body: CreateDraftRequestSchema }),
  asyncHandler(createDraft)
);
app.post('/api/finalize/:proposalId', 
  authenticateJWT,
  requireEditor,
  validateRequest({ 
    params: z.object({ proposalId: ProposalIdSchema }),
    body: FinalizeRequestSchema 
  }),
  asyncHandler(finalizeProposal)
);
app.get('/api/proposals/:id', 
  authenticateJWT,
  requireViewer,
  validateRequest({ params: z.object({ id: ProposalIdSchema }) }),
  asyncHandler(getProposal)
);

// Past performance routes (requires viewer role)
app.get('/api/proposals/:id/past-performance', 
  authenticateJWT,
  requireViewer,
  validateRequest({ params: z.object({ id: ProposalIdSchema }) }),
  asyncHandler(getProposalPastPerformance)
);
app.get('/api/past-performance/search', 
  authenticateJWT,
  requireViewer,
  asyncHandler(searchPastPerformance)
);

// Proposal validation routes (requires editor role)
app.post('/api/proposals/:proposalId/validate-fields', 
  authenticateJWT,
  requireEditor,
  validateRequest({ params: z.object({ proposalId: ProposalIdSchema }) }),
  asyncHandler(validateProposalFields)
);
app.get('/api/proposals/:proposalId/validation-history', 
  authenticateJWT,
  requireViewer,
  validateRequest({ params: z.object({ proposalId: ProposalIdSchema }) }),
  asyncHandler(getProposalValidationHistory)
);

// Legacy API routes for backward compatibility (requires authentication)
app.get('/api/proposals', authenticateJWT, requireViewer, asyncHandler(async (req: Request, res: Response) => {
  const proposals = await prisma.proposal.findMany({
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      },
      template: {
        select: { id: true, name: true }
      },
      _count: {
        select: { generationRuns: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
  
  res.json({ proposals });
}));

app.post('/api/proposals', authenticateJWT, requireEditor, asyncHandler(async (req: Request, res: Response) => {
  const { title, client, companyIds, submission, customFields, templateId, createdBy } = req.body;
  
  const proposal = await prisma.proposal.create({
    data: {
      title,
      client,
      companyIds,
      submission,
      customFields,
      templateId,
      createdBy: (req as any).user?.id || createdBy, // Use authenticated user ID
    },
    include: {
      creator: {
        select: { id: true, name: true, email: true }
      },
      template: {
        select: { id: true, name: true }
      }
    }
  });
  
  res.status(201).json({ proposal });
}));

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use(notFoundHandler);

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

app.listen(PORT, () => {
  logger.info({
    port: PORT,
    healthCheck: `http://localhost:${PORT}/health`,
    metrics: `http://localhost:${PORT}/metrics`,
    apiDocs: `http://localhost:${PORT}/api/docs`,
    database: env.DATABASE_URL.split('@')[1] || 'localhost'
  }, 'API server started');
});
