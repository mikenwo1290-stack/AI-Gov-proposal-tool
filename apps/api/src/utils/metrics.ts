import { register, Counter, Histogram, Gauge } from 'prom-client';
import { Request, Response, NextFunction } from 'express';

// Create custom metrics
export const httpRequestCounter = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
});

export const ragLatencyHistogram = new Histogram({
  name: 'rag_latency_seconds',
  help: 'RAG (Retrieval-Augmented Generation) latency in seconds',
  labelNames: ['operation'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
});

export const llmTokensCounter = new Counter({
  name: 'llm_tokens_total',
  help: 'Total number of LLM tokens used',
  labelNames: ['provider', 'model', 'type'], // type: 'input' or 'output'
});

export const llmCostCounter = new Counter({
  name: 'llm_cost_total',
  help: 'Total LLM cost in cents',
  labelNames: ['provider', 'model'],
});

export const activeConnectionsGauge = new Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
});

export const documentProcessingCounter = new Counter({
  name: 'document_processing_total',
  help: 'Total number of documents processed',
  labelNames: ['status'], // status: 'success' or 'error'
});

export const embeddingsGeneratedCounter = new Counter({
  name: 'embeddings_generated_total',
  help: 'Total number of embeddings generated',
  labelNames: ['provider'],
});

// Metrics middleware
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = (req as any).route?.path || req.path;
    
    httpRequestCounter
      .labels(req.method, route, res.statusCode.toString())
      .inc();
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode.toString())
      .observe(duration);
  });
  
  next();
};

// Helper functions for recording metrics
export const recordRAGLatency = (operation: string, duration: number) => {
  ragLatencyHistogram.labels(operation).observe(duration);
};

export const recordLLMTokens = (provider: string, model: string, type: 'input' | 'output', tokens: number) => {
  llmTokensCounter.labels(provider, model, type).inc(tokens);
};

export const recordLLMCost = (provider: string, model: string, costCents: number) => {
  llmCostCounter.labels(provider, model).inc(costCents);
};

export const recordDocumentProcessing = (status: 'success' | 'error') => {
  documentProcessingCounter.labels(status).inc();
};

export const recordEmbeddingsGenerated = (provider: string, count: number) => {
  embeddingsGeneratedCounter.labels(provider).inc(count);
};

export { register };
