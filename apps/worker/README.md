# Document Ingestion Module

This module provides a complete document ingestion pipeline for the AI Business Proposal tool, including text extraction, chunking, embedding generation, and vector storage.

## Architecture

The ingestion system consists of several components:

### 1. Text Extraction (`textExtraction.ts`)
- **PDF Support**: Uses `pdf-parse` library to extract text from PDF files
- **DOCX Support**: Uses `mammoth` library to extract text from DOCX files
- **Text Normalization**: Normalizes whitespace and cleans up extracted text
- **Metadata Extraction**: Extracts page count, word count, and other metadata

### 2. Text Chunking (`chunker.ts`)
- **Sentence-Aware Splitting**: Splits text at sentence boundaries to maintain context
- **Configurable Parameters**: 
  - Default: 800 tokens per chunk with 200 token overlap
  - Minimum chunk size: 100 tokens
- **Token Estimation**: Uses a simple approximation (1 token ≈ 4 characters)
- **Overlap Handling**: Maintains context between chunks with configurable overlap

### 3. Embeddings (`embeddings.ts`)
- **Provider Abstraction**: Supports multiple embedding providers
- **OpenAI Provider**: Uses OpenAI's text-embedding-3-small model (1536 dimensions)
- **Local Provider**: Mock embeddings for development/testing
- **Extensible**: Easy to add new providers (e.g., Hugging Face, Cohere)

### 4. Vector Storage (`pgVectorStorage.ts`)
- **PostgreSQL + pgvector**: Stores embeddings in PostgreSQL with pgvector extension
- **Vector Similarity Search**: Supports cosine similarity search
- **Chunk Management**: Stores chunks and their associated embeddings
- **Performance Optimized**: Includes proper indexing for vector operations

### 5. Job Runner (`jobRunner.ts`)
- **BullMQ Integration**: Uses Redis-based job queue for production
- **In-Memory Fallback**: Simple in-memory queue for development
- **Job Processing**: Handles document ingestion jobs asynchronously
- **Error Handling**: Robust error handling with retry logic
- **Progress Tracking**: Real-time progress updates for long-running jobs

## API Endpoints

### POST `/api/ingest/:documentId`
Enqueues a document for ingestion processing.

**Request:**
```json
{
  "documentId": "doc_123"
}
```

**Response:**
```json
{
  "documentId": "doc_123",
  "jobId": "ingest-doc_123",
  "status": "queued",
  "message": "Document ingestion job queued for processing"
}
```

### GET `/api/ingest/:documentId/status`
Gets the status of an ingestion job.

**Response:**
```json
{
  "documentId": "doc_123",
  "jobId": "ingest-doc_123",
  "status": "completed",
  "progress": 100,
  "createdAt": "2024-01-01T00:00:00Z",
  "processedOn": "2024-01-01T00:01:00Z",
  "finishedOn": "2024-01-01T00:02:00Z"
}
```

## Configuration

### Environment Variables

```bash
# Database
DATABASE_URL=postgres://user:pass@localhost:5432/gov_proposal_ai

# Embedding Provider
EMBEDDING_PROVIDER=openai  # or "local"
OPENAI_API_KEY=your_openai_api_key

# Redis (for production)
REDIS_URL=redis://localhost:6379

# Node Environment
NODE_ENV=production  # or "development"
```

### Database Schema

The system uses the existing Prisma schema with these key models:

- **Document**: Stores document metadata and file paths
- **Chunk**: Stores text chunks with ordering
- **Embedding**: Stores vector embeddings linked to chunks

## Usage

### 1. Start the Worker

```bash
cd apps/worker
npm run dev
```

### 2. Upload and Ingest a Document

```bash
# Upload a document
curl -X POST http://localhost:3001/api/upload \
  -F "file=@document.pdf"

# Ingest the document
curl -X POST http://localhost:3001/api/ingest/DOCUMENT_ID

# Check status
curl http://localhost:3001/api/ingest/DOCUMENT_ID/status
```

### 3. Search Similar Chunks

```typescript
import { PgVectorStorage } from './modules/pgVectorStorage';

const storage = new PgVectorStorage(process.env.DATABASE_URL);
await storage.initialize();

// Generate query embedding
const queryEmbedding = await embeddingService.generateEmbedding("search query");

// Find similar chunks
const results = await storage.searchSimilarChunks(queryEmbedding.vector, 10, 0.7);
```

## Development vs Production

### Development Mode
- Uses in-memory job queue (no Redis required)
- Processes jobs synchronously
- Local embedding provider (mock vectors)
- Simplified error handling

### Production Mode
- Uses Redis-based BullMQ queue
- Asynchronous job processing
- Real embedding providers (OpenAI, etc.)
- Robust error handling and retry logic
- Horizontal scaling support

## Performance Considerations

### Chunking Strategy
- **800 tokens**: Good balance between context and processing efficiency
- **200 token overlap**: Maintains context across chunk boundaries
- **Sentence-aware**: Preserves semantic meaning

### Vector Storage
- **pgvector**: Optimized for PostgreSQL with vector operations
- **IVFFlat Index**: Fast approximate nearest neighbor search
- **Batch Processing**: Efficient bulk operations

### Job Processing
- **Concurrency**: Configurable concurrent job processing
- **Retry Logic**: Exponential backoff for failed jobs
- **Progress Tracking**: Real-time progress updates

## Error Handling

The system includes comprehensive error handling:

- **File Format Validation**: Checks supported file types
- **Text Extraction Errors**: Handles corrupted or unsupported files
- **Chunking Errors**: Handles empty or malformed text
- **Embedding Errors**: Handles API failures and rate limits
- **Storage Errors**: Handles database connection issues
- **Job Failures**: Automatic retry with exponential backoff

## Monitoring

### Health Checks
- Worker health check every 5 minutes
- Queue statistics monitoring
- Database connection monitoring

### Logging
- Structured logging with emojis for easy identification
- Progress tracking for long-running jobs
- Error logging with context

## Future Enhancements

- **Additional File Formats**: Support for more document types
- **Advanced Chunking**: Semantic chunking using AI
- **Multiple Embedding Models**: Support for different embedding providers
- **Caching**: Redis-based caching for frequently accessed embeddings
- **Metrics**: Prometheus metrics for monitoring
- **Batch Processing**: Bulk document ingestion
