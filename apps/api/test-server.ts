#!/usr/bin/env tsx

import express from 'express';
import { Request, Response } from 'express';
import { logger, requestIdMiddleware, pinoHttpMiddleware } from './src/utils/logging';
import { register, metricsMiddleware } from './src/utils/metrics';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(requestIdMiddleware);
app.use(pinoHttpMiddleware);
app.use(metricsMiddleware);
app.use(express.json());

// Health check endpoint
app.get('/health', async (req: Request, res: Response) => {
  try {
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      requestId: req.requestId
    });
  } catch (error) {
    req.log?.error({ error }, 'Health check failed');
    res.status(500).json({ 
      status: 'error',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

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

// Test endpoint
app.get('/test', (req: Request, res: Response) => {
  req.log?.info('Test endpoint called');
  res.json({ 
    message: 'Test successful',
    requestId: req.requestId,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  logger.info({
    port: PORT,
    healthCheck: `http://localhost:${PORT}/health`,
    metrics: `http://localhost:${PORT}/metrics`,
    test: `http://localhost:${PORT}/test`
  }, 'API server started');
});
