import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { TextExtractor } from './textExtraction';
import { TextChunker } from './chunker';
import { EmbeddingService, EmbeddingProviderFactory } from './embeddings';
import { PgVectorStorage } from './pgVectorStorage';

export interface IngestDocumentJobData {
  documentId: string;
  filePath: string;
  userId: string;
}

export interface IngestDocumentJobResult {
  success: boolean;
  chunksCreated: number;
  embeddingsGenerated: number;
  error?: string;
}

export class IngestionJobRunner {
  private queue: Queue<IngestDocumentJobData, IngestDocumentJobResult>;
  private worker: Worker<IngestDocumentJobData, IngestDocumentJobResult>;
  private textExtractor: TextExtractor;
  private chunker: TextChunker;
  private embeddingService: EmbeddingService;
  private vectorStorage: PgVectorStorage;

  constructor(
    redisConnection: IORedis,
    embeddingProviderType: 'openai' | 'local',
    embeddingConfig: any,
    databaseUrl: string
  ) {
    // Initialize queue
    this.queue = new Queue<IngestDocumentJobData, IngestDocumentJobResult>('ingest-document', {
      connection: redisConnection,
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

    // Initialize worker
    this.worker = new Worker<IngestDocumentJobData, IngestDocumentJobResult>(
      'ingest-document',
      this.processIngestJob.bind(this),
      {
        connection: redisConnection,
        concurrency: 2, // Process up to 2 jobs concurrently
      }
    );

    // Initialize services
    this.textExtractor = new TextExtractor();
    this.chunker = new TextChunker();
    this.embeddingService = new EmbeddingService(
      EmbeddingProviderFactory.createProvider(embeddingProviderType, embeddingConfig)
    );
    this.vectorStorage = new PgVectorStorage(databaseUrl);

    this.setupEventHandlers();
  }

  /**
   * Enqueue a document ingestion job
   */
  async enqueueIngestJob(data: IngestDocumentJobData): Promise<Job<IngestDocumentJobData, IngestDocumentJobResult>> {
    return this.queue.add('ingest-document', data, {
      jobId: `ingest-${data.documentId}`,
    });
  }

  /**
   * Process an ingestion job
   */
  private async processIngestJob(job: Job<IngestDocumentJobData, IngestDocumentJobResult>): Promise<IngestDocumentJobResult> {
    const { documentId, filePath, userId } = job.data;
    
    console.log(`🔄 Processing ingestion job for document ${documentId}`);
    
    try {
      // Step 1: Extract text from document
      console.log(`📄 Extracting text from ${filePath}`);
      const extractedText = await this.textExtractor.extractText(filePath);
      
      if (!extractedText.text.trim()) {
        throw new Error('No text content extracted from document');
      }

      // Step 2: Chunk the text
      console.log(`✂️ Chunking text (${extractedText.metadata.wordCount} words)`);
      const chunks = this.chunker.chunkText(extractedText.text);
      
      if (chunks.length === 0) {
        throw new Error('No chunks created from document text');
      }

      // Step 3: Store chunks in database
      console.log(`💾 Storing ${chunks.length} chunks`);
      const chunkData = chunks.map((chunk, index) => ({
        text: chunk.text,
        ord: index,
      }));
      
      const storedChunks = await this.vectorStorage.storeChunks(documentId, chunkData);

      // Step 4: Generate embeddings for each chunk
      console.log(`🧠 Generating embeddings for ${storedChunks.length} chunks`);
      let embeddingsGenerated = 0;
      
      for (const chunk of storedChunks) {
        try {
          const embedding = await this.embeddingService.generateEmbedding(chunk.text);
          await this.vectorStorage.storeEmbedding(chunk.id, embedding);
          embeddingsGenerated++;
          
          // Update job progress
          const progress = Math.round((embeddingsGenerated / storedChunks.length) * 100);
          await job.updateProgress(progress);
        } catch (error) {
          console.error(`❌ Failed to generate embedding for chunk ${chunk.id}:`, error);
          // Continue with other chunks even if one fails
        }
      }

      const result: IngestDocumentJobResult = {
        success: true,
        chunksCreated: storedChunks.length,
        embeddingsGenerated,
      };

      console.log(`✅ Successfully processed document ${documentId}: ${storedChunks.length} chunks, ${embeddingsGenerated} embeddings`);
      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`❌ Failed to process document ${documentId}:`, errorMessage);
      
      return {
        success: false,
        chunksCreated: 0,
        embeddingsGenerated: 0,
        error: errorMessage,
      };
    }
  }

  /**
   * Setup event handlers for monitoring
   */
  private setupEventHandlers(): void {
    // Queue events
    this.queue.on('waiting', (jobId) => {
      console.log(`⏳ Job ${jobId} is waiting`);
    });

    this.queue.on('active', (job) => {
      console.log(`🔄 Job ${job.id} is now active`);
    });

    this.queue.on('completed', (job, result) => {
      console.log(`✅ Job ${job.id} completed:`, result);
    });

    this.queue.on('failed', (job, err) => {
      console.error(`❌ Job ${job?.id} failed:`, err.message);
    });

    // Worker events
    this.worker.on('ready', () => {
      console.log('🚀 Ingestion worker is ready');
    });

    this.worker.on('error', (err) => {
      console.error('💥 Worker error:', err);
    });

    this.worker.on('stalled', (jobId) => {
      console.warn(`⚠️ Job ${jobId} stalled`);
    });
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  }> {
    const [waiting, active, completed, failed] = await Promise.all([
      this.queue.getWaiting(),
      this.queue.getActive(),
      this.queue.getCompleted(),
      this.queue.getFailed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
    };
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string): Promise<Job<IngestDocumentJobData, IngestDocumentJobResult> | undefined> {
    return this.queue.getJob(jobId);
  }

  /**
   * Cancel a job
   */
  async cancelJob(jobId: string): Promise<boolean> {
    const job = await this.queue.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
    return false;
  }

  /**
   * Initialize the vector storage
   */
  async initialize(): Promise<void> {
    await this.vectorStorage.initialize();
  }

  /**
   * Close the job runner
   */
  async close(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
    await this.vectorStorage.close();
  }
}

/**
 * Simple in-memory job runner for development
 */
export class InMemoryJobRunner {
  private jobs: Map<string, { data: IngestDocumentJobData; status: string; result?: IngestDocumentJobResult }> = new Map();
  private textExtractor: TextExtractor;
  private chunker: TextChunker;
  private embeddingService: EmbeddingService;
  private vectorStorage: PgVectorStorage;

  constructor(
    embeddingProviderType: 'openai' | 'local',
    embeddingConfig: any,
    databaseUrl: string
  ) {
    this.textExtractor = new TextExtractor();
    this.chunker = new TextChunker();
    this.embeddingService = new EmbeddingService(
      EmbeddingProviderFactory.createProvider(embeddingProviderType, embeddingConfig)
    );
    this.vectorStorage = new PgVectorStorage(databaseUrl);
  }

  async enqueueIngestJob(data: IngestDocumentJobData): Promise<string> {
    const jobId = `ingest-${data.documentId}`;
    this.jobs.set(jobId, { data, status: 'pending' });
    
    // Process job asynchronously
    this.processJob(jobId).catch(console.error);
    
    return jobId;
  }

  private async processJob(jobId: string): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;

    job.status = 'processing';
    
    try {
      const { documentId, filePath } = job.data;
      
      // Extract text
      const extractedText = await this.textExtractor.extractText(filePath);
      
      // Chunk text
      const chunks = this.chunker.chunkText(extractedText.text);
      
      // Store chunks
      const chunkData = chunks.map((chunk, index) => ({
        text: chunk.text,
        ord: index,
      }));
      
      const storedChunks = await this.vectorStorage.storeChunks(documentId, chunkData);

      // Generate embeddings
      let embeddingsGenerated = 0;
      for (const chunk of storedChunks) {
        try {
          const embedding = await this.embeddingService.generateEmbedding(chunk.text);
          await this.vectorStorage.storeEmbedding(chunk.id, embedding);
          embeddingsGenerated++;
        } catch (error) {
          console.error(`Failed to generate embedding for chunk ${chunk.id}:`, error);
        }
      }

      job.status = 'completed';
      job.result = {
        success: true,
        chunksCreated: storedChunks.length,
        embeddingsGenerated,
      };
    } catch (error) {
      job.status = 'failed';
      job.result = {
        success: false,
        chunksCreated: 0,
        embeddingsGenerated: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getJob(jobId: string): Promise<{ data: IngestDocumentJobData; status: string; result?: IngestDocumentJobResult } | undefined> {
    return this.jobs.get(jobId);
  }

  async initialize(): Promise<void> {
    await this.vectorStorage.initialize();
  }

  async close(): Promise<void> {
    await this.vectorStorage.close();
  }
}
