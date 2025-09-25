# Gov Proposal AI API

A comprehensive Express API for AI-powered government proposal generation and management.

## Features

- **Document Upload & Processing**: Upload PDF/DOCX files and extract text with chunking and embeddings
- **Template Management**: Upload DOCX templates with automatic placeholder detection
- **AI-Powered Draft Generation**: Generate proposal drafts using RAG (Retrieval Augmented Generation)
- **Document Finalization**: Convert drafts to final DOCX and PDF formats
- **OpenAPI Documentation**: Fully documented API with Swagger UI
- **Request Validation**: Zod-based request/response validation
- **API Key Authentication**: Secure API access (placeholder implementation)
- **🔒 Enhanced Security**: AES-256 encrypted file storage, virus scanning, and comprehensive validation

## API Endpoints

### Document Management
- `POST /api/upload` - Upload PDF or DOCX files
- `POST /api/ingest/:documentId` - Process uploaded documents (extract text, chunk, embed)

### Template Management
- `GET /api/templates` - List all templates
- `POST /api/templates` - Upload DOCX template with placeholder detection

### Instruction Sets
- `GET /api/instructions` - List available instruction sets for AI generation

### Proposal Management
- `POST /api/draft` - Generate AI-powered proposal draft
- `POST /api/finalize/:proposalId` - Convert draft to final DOCX/PDF
- `GET /api/proposals/:id` - Retrieve specific proposal

### Health & Documentation
- `GET /health` - API health check
- `GET /api/docs` - Swagger UI documentation
- `GET /api/openapi.json` - OpenAPI specification

## Authentication

All API endpoints (except health check and docs) require an API key in the `X-API-Key` header.

## Request/Response Validation

All endpoints use Zod schemas for request validation and OpenAPI documentation generation.

## File Storage

Uploaded files are stored securely with multiple layers of protection:

- **Encrypted Storage**: All filenames are encrypted using AES-256-GCM
- **Virus Scanning**: Files are scanned using ClamAV antivirus engine
- **Size Limits**: Configurable file size restrictions (default: 50MB)
- **MIME Validation**: Strict allowlist of permitted file types
- **Filename Sanitization**: Automatic removal of dangerous characters

See [SECURITY.md](./SECURITY.md) for detailed security documentation.

## Security Testing

Test the security features using the provided test script:

```bash
# Run security tests
pnpm ts-node scripts/test-security.ts
```

This will test:
- AES-256 filename encryption/decryption
- File sanitization and validation
- MIME type and size validation
- Complete file processing pipeline

## Development

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start
```

## Environment Variables

See `env.example` for required environment variables including:
- Database connection
- AI provider API keys (OpenAI/Anthropic)
- File storage directory
- Authentication secrets

## Database

Uses Prisma ORM with PostgreSQL and pgvector for vector similarity search.

## AI Integration

Supports both OpenAI and Anthropic for:
- Text embeddings (OpenAI text-embedding-3-small)
- LLM generation (GPT-4 Turbo or Claude 3 Sonnet)
- RAG-based proposal generation
