import { createOpenApiDocument } from 'zod-to-openapi';
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import {
  UploadResponseSchema,
  IngestRequestSchema,
  IngestResponseSchema,
  TemplateSchema,
  CreateTemplateRequestSchema,
  CreateTemplateResponseSchema,
  InstructionSetSchema,
  ProposalSchema,
  CreateDraftRequestSchema,
  CreateDraftResponseSchema,
  FinalizeRequestSchema,
  FinalizeResponseSchema,
  ErrorSchema,
  SuccessSchema,
} from '../schemas';

// Create OpenAPI document
export const openApiDocument = createOpenApiDocument({
  openapi: '3.0.0',
  info: {
    title: 'Gov Proposal AI API',
    version: '1.0.0',
    description: 'API for AI-powered government proposal generation and management',
  },
  servers: [
    {
      url: 'http://localhost:3001',
      description: 'Development server',
    },
  ],
  paths: {
    '/upload': {
      post: {
        summary: 'Upload document',
        description: 'Upload a PDF or DOCX document for processing',
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'PDF or DOCX file to upload',
                  },
                },
                required: ['file'],
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'File uploaded successfully',
            content: {
              'application/json': {
                schema: UploadResponseSchema,
              },
            },
          },
          '400': {
            description: 'Bad request',
            content: {
              'application/json': {
                schema: ErrorSchema,
              },
            },
          },
        },
        tags: ['Documents'],
      },
    },
    '/ingest/{documentId}': {
      post: {
        summary: 'Ingest document',
        description: 'Extract text, chunk it, and generate embeddings for a document',
        parameters: [
          {
            name: 'documentId',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Document ingested successfully',
            content: {
              'application/json': {
                schema: IngestResponseSchema,
              },
            },
          },
          '404': {
            description: 'Document not found',
            content: {
              'application/json': {
                schema: ErrorSchema,
              },
            },
          },
        },
        tags: ['Documents'],
      },
    },
    '/templates': {
      get: {
        summary: 'List templates',
        description: 'Get all available document templates',
        responses: {
          '200': {
            description: 'Templates retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    templates: {
                      type: 'array',
                      items: TemplateSchema,
                    },
                  },
                },
              },
            },
          },
        },
        tags: ['Templates'],
      },
      post: {
        summary: 'Create template',
        description: 'Upload a DOCX template and extract placeholder keys',
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: {
                    type: 'string',
                    format: 'binary',
                    description: 'DOCX template file',
                  },
                  name: {
                    type: 'string',
                    description: 'Template name',
                  },
                  description: {
                    type: 'string',
                    description: 'Template description',
                  },
                },
                required: ['file', 'name'],
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Template created successfully',
            content: {
              'application/json': {
                schema: CreateTemplateResponseSchema,
              },
            },
          },
        },
        tags: ['Templates'],
      },
    },
    '/instructions': {
      get: {
        summary: 'List instruction sets',
        description: 'Get all available instruction sets for AI generation',
        responses: {
          '200': {
            description: 'Instruction sets retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    instructionSets: {
                      type: 'array',
                      items: InstructionSetSchema,
                    },
                  },
                },
              },
            },
          },
        },
        tags: ['Instructions'],
      },
    },
    '/draft': {
      post: {
        summary: 'Create proposal draft',
        description: 'Generate a proposal draft using AI and RAG',
        requestBody: {
          content: {
            'application/json': {
              schema: CreateDraftRequestSchema,
            },
          },
        },
        responses: {
          '200': {
            description: 'Draft created successfully',
            content: {
              'application/json': {
                schema: CreateDraftResponseSchema,
              },
            },
          },
        },
        tags: ['Proposals'],
      },
    },
    '/finalize/{proposalId}': {
      post: {
        summary: 'Finalize proposal',
        description: 'Generate final DOCX and PDF versions of a proposal',
        parameters: [
          {
            name: 'proposalId',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: FinalizeRequestSchema,
            },
          },
        },
        responses: {
          '200': {
            description: 'Proposal finalized successfully',
            content: {
              'application/json': {
                schema: FinalizeResponseSchema,
              },
            },
          },
        },
        tags: ['Proposals'],
      },
    },
    '/proposals/{id}': {
      get: {
        summary: 'Get proposal',
        description: 'Retrieve a specific proposal by ID',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Proposal retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    proposal: ProposalSchema,
                  },
                },
              },
            },
          },
          '404': {
            description: 'Proposal not found',
            content: {
              'application/json': {
                schema: ErrorSchema,
              },
            },
          },
        },
        tags: ['Proposals'],
      },
    },
  },
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
      },
    },
  },
  security: [
    {
      ApiKeyAuth: [],
    },
  ],
});

// Create Swagger UI router
export const swaggerRouter = Router();
swaggerRouter.use('/docs', swaggerUi.serve);
swaggerRouter.get('/docs', swaggerUi.setup(openApiDocument));
swaggerRouter.get('/openapi.json', (req, res) => {
  res.json(openApiDocument);
});
