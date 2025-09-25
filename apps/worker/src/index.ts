import { env } from '@gov-proposal-ai/shared';
import { IngestionJobRunner, InMemoryJobRunner } from './modules/jobRunner';
import IORedis from 'ioredis';

// Job runner instance
let jobRunner: IngestionJobRunner | InMemoryJobRunner;

// Initialize job runner based on environment
async function initializeJobRunner(): Promise<void> {
  const embeddingProvider = (process.env.EMBEDDING_PROVIDER as 'openai' | 'local') || 'local';
  
  const embeddingConfig = embeddingProvider === 'openai' 
    ? { apiKey: process.env.OPENAI_API_KEY, model: 'text-embedding-3-small' }
    : { dimensions: 1536 };

  // Use Redis-based job runner in production, in-memory for development
  if (process.env.NODE_ENV === 'production' && process.env.REDIS_URL) {
    const redis = new IORedis(process.env.REDIS_URL);
    jobRunner = new IngestionJobRunner(redis, embeddingProvider, embeddingConfig, env.DATABASE_URL);
  } else {
    console.log('🔧 Using in-memory job runner for development');
    jobRunner = new InMemoryJobRunner(embeddingProvider, embeddingConfig, env.DATABASE_URL);
  }

  await jobRunner.initialize();
  console.log(`✅ Job runner initialized with ${embeddingProvider} embeddings`);
}

// Health check function
async function healthCheck(): Promise<void> {
  try {
    if ('getQueueStats' in jobRunner) {
      const stats = await jobRunner.getQueueStats();
      console.log(`💚 Worker health check - Queue stats:`, stats);
    } else {
      console.log('💚 Worker health check - In-memory runner active');
    }
  } catch (error) {
    console.error('❌ Health check failed:', error);
  }
}

// Main worker function
async function startWorker(): Promise<void> {
  console.log('🚀 Starting gov-proposal-ai worker...');
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Database: ${env.DATABASE_URL.split('@')[1] || 'localhost'}`);
  
  // Initialize job runner
  await initializeJobRunner();
  
  // Setup health check interval
  setInterval(healthCheck, 5 * 60 * 1000); // Every 5 minutes
  
  console.log('✅ Worker started successfully');
  console.log('🔄 Job runner active and ready to process ingestion jobs');
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT, shutting down gracefully...');
  if (jobRunner) {
    await jobRunner.close();
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
  if (jobRunner) {
    await jobRunner.close();
  }
  process.exit(0);
});

// Start the worker
startWorker().catch(error => {
  console.error('💥 Failed to start worker:', error);
  process.exit(1);
});
