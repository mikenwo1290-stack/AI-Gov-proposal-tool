# Gov Proposal AI

AI-powered government proposal generation tool with document ingestion, template management, and automated draft creation.

## Prerequisites

- **Node.js** 18+ and **pnpm** 8+
- **Docker** and **Docker Compose**
- **PostgreSQL** with pgvector extension
- **OpenAI API key** or **Anthropic API key**

## One-Command Start for Dev

```bash
# Clone and setup
git clone <repo-url> && cd gov-proposal-ai
pnpm install

# Start all services (database, API, web)
pnpm dev
```

This starts:
- PostgreSQL with pgvector on port 5432
- Redis on port 6379  
- ClamAV antivirus on port 3310
- API server on port 3001
- Web interface on port 3000

## Environment Setup

Copy environment files and configure:

```bash
# Root environment
cp env.example .env
# Edit .env with your API keys and database URL

# Web environment  
cp apps/web/env.example apps/web/.env.local
# Edit with your NextAuth secret and API URL
```

Required environment variables:
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`
- `DATABASE_URL=postgres://postgres:postgres@localhost:5432/gov_proposal_ai`
- `NEXTAUTH_SECRET` (generate with `openssl rand -base64 32`)

## Ingest First Documents

1. **Upload documents**: Go to http://localhost:3000/upload
2. **Drag & drop** PDF/DOCX files (up to 50MB)
3. **Click "Ingest"** to process documents into searchable chunks
4. **Monitor progress** as documents are chunked and embedded

Documents are automatically:
- Virus scanned with ClamAV
- Text extracted and chunked
- Vector embeddings generated
- Stored securely with encryption

## Generate First Draft

1. **Create proposal**: Go to http://localhost:3000/new
2. **Fill basics**: Title, client info, submission date
3. **Add brief**: Project description and requirements
4. **Choose instruction set**: Select AI generation rules
5. **Generate draft**: AI creates proposal using RAG from your documents
6. **Edit sections**: Regenerate individual sections as needed

The AI will:
- Search your document library for relevant content
- Generate proposal sections based on instruction sets
- Apply guardrails for compliance and formatting
- Show retrieved evidence alongside generated content

## Finalize with Template

1. **Upload template**: Go to http://localhost:3000/templates
2. **Upload DOCX** template with placeholders like `{{company_name}}`
3. **Auto-detect placeholders** and map to proposal fields
4. **Generate final document**: Convert draft to DOCX/PDF
5. **Download** completed proposal

Templates support:
- Automatic placeholder detection
- Field mapping interface
- Coverage badges showing completion
- Test document generation

## Troubleshooting

### pgvector Issues

**Problem**: Database connection fails or vector operations error
```bash
# Check if pgvector extension is installed
docker exec -it gov-proposal-ai-db psql -U postgres -d gov_proposal_ai -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Reset database if needed
docker compose down -v
docker compose up -d db
pnpm --filter @gov-proposal-ai/api db:push
```

**Problem**: Vector dimension mismatch
- Ensure `VECTOR_DIM=1536` in your `.env` file
- Regenerate embeddings after dimension changes

### Playwright Issues

**Problem**: Tests fail to start browsers
```bash
# Install Playwright browsers
cd apps/api
npx playwright install

# Install system dependencies (Linux)
npx playwright install-deps
```

**Problem**: Tests timeout or fail
```bash
# Run with debug mode
pnpm --filter @gov-proposal-ai/api test:e2e:debug

# Check if services are running
curl http://localhost:3000/health
curl http://localhost:3001/health
```

**Problem**: Database not ready for tests
```bash
# Wait for database health check
docker compose logs db | grep "ready to accept connections"

# Run database migrations
pnpm --filter @gov-proposal-ai/api db:migrate
```

### General Issues

**Problem**: Port conflicts
```bash
# Check what's using ports
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001

# Kill conflicting processes or change ports in docker-compose.yml
```

**Problem**: File upload fails
- Check file size limits (default 50MB)
- Verify MIME type is allowed (PDF, DOCX)
- Ensure ClamAV is running: `docker compose logs clamav`

**Problem**: AI generation fails
- Verify API keys are set correctly
- Check API rate limits and quotas
- Review instruction set configuration

## Architecture

- **Web**: Next.js 14 frontend with Tailwind CSS
- **API**: Express.js with Prisma ORM and PostgreSQL
- **Worker**: Background job processing with BullMQ
- **Database**: PostgreSQL with pgvector for embeddings
- **Storage**: Encrypted file storage with virus scanning
- **AI**: OpenAI/Anthropic integration for embeddings and generation

## Key Features

- **Document Ingestion**: PDF/DOCX upload with automatic chunking and embedding
- **Template Management**: DOCX template upload with placeholder detection
- **AI Draft Generation**: RAG-powered proposal creation using your document library
- **Security**: AES-256 encryption, virus scanning, comprehensive validation
- **Real-time Processing**: Background jobs with Redis queue management
- **Comprehensive Testing**: E2E tests with Playwright across multiple browsers