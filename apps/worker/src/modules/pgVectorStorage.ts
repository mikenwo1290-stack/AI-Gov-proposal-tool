import { Pool, PoolClient } from 'pg';
import { EmbeddingResult } from './embeddings';

export interface StoredChunk {
  id: string;
  documentId: string;
  ord: number;
  text: string;
  embeddingId?: string;
  createdAt: Date;
}

export interface StoredEmbedding {
  id: string;
  chunkId: string;
  vector: number[];
  provider: string;
  model?: string;
  dimensions: number;
  createdAt: Date;
}

export class PgVectorStorage {
  private pool: Pool;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  /**
   * Initialize pgvector extension and create necessary tables
   */
  async initialize(): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      // Enable pgvector extension
      await client.query('CREATE EXTENSION IF NOT EXISTS vector');
      
      // Create embeddings table if it doesn't exist
      await client.query(`
        CREATE TABLE IF NOT EXISTS embeddings (
          id TEXT PRIMARY KEY,
          chunk_id TEXT UNIQUE NOT NULL,
          vector vector(1536) NOT NULL,
          provider TEXT NOT NULL,
          model TEXT,
          dimensions INTEGER NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);

      // Create index for vector similarity search
      await client.query(`
        CREATE INDEX IF NOT EXISTS embeddings_vector_idx 
        ON embeddings USING ivfflat (vector vector_cosine_ops)
        WITH (lists = 100)
      `);

      console.log('✅ PgVector storage initialized');
    } catch (error) {
      console.error('❌ Failed to initialize PgVector storage:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Store chunks for a document
   */
  async storeChunks(documentId: string, chunks: Array<{ text: string; ord: number }>): Promise<StoredChunk[]> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const storedChunks: StoredChunk[] = [];
      
      for (const chunk of chunks) {
        const result = await client.query(`
          INSERT INTO chunks (id, document_id, ord, text, created_at)
          VALUES ($1, $2, $3, $4, NOW())
          RETURNING id, document_id, ord, text, created_at
        `, [
          this.generateId(),
          documentId,
          chunk.ord,
          chunk.text
        ]);
        
        storedChunks.push({
          id: result.rows[0].id,
          documentId: result.rows[0].document_id,
          ord: result.rows[0].ord,
          text: result.rows[0].text,
          createdAt: result.rows[0].created_at,
        });
      }
      
      await client.query('COMMIT');
      return storedChunks;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Store embedding for a chunk
   */
  async storeEmbedding(chunkId: string, embedding: EmbeddingResult): Promise<StoredEmbedding> {
    const client = await this.pool.connect();
    
    try {
      const embeddingId = this.generateId();
      
      const result = await client.query(`
        INSERT INTO embeddings (id, chunk_id, vector, provider, model, dimensions, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        RETURNING id, chunk_id, provider, model, dimensions, created_at
      `, [
        embeddingId,
        chunkId,
        `[${embedding.vector.join(',')}]`, // Convert array to PostgreSQL array format
        embedding.provider,
        embedding.model,
        embedding.dimensions
      ]);
      
      // Update chunk with embedding reference
      await client.query(`
        UPDATE chunks SET embedding_id = $1 WHERE id = $2
      `, [embeddingId, chunkId]);
      
      return {
        id: result.rows[0].id,
        chunkId: result.rows[0].chunk_id,
        vector: embedding.vector,
        provider: result.rows[0].provider,
        model: result.rows[0].model,
        dimensions: result.rows[0].dimensions,
        createdAt: result.rows[0].created_at,
      };
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Search for similar chunks using vector similarity
   */
  async searchSimilarChunks(
    queryVector: number[],
    limit: number = 10,
    threshold: number = 0.7
  ): Promise<Array<StoredChunk & { similarity: number; embedding: StoredEmbedding }>> {
    const client = await this.pool.connect();
    
    try {
      const result = await client.query(`
        SELECT 
          c.id,
          c.document_id,
          c.ord,
          c.text,
          c.created_at,
          e.id as embedding_id,
          e.provider,
          e.model,
          e.dimensions,
          e.created_at as embedding_created_at,
          1 - (e.vector <=> $1) as similarity
        FROM chunks c
        JOIN embeddings e ON c.id = e.chunk_id
        WHERE 1 - (e.vector <=> $1) > $2
        ORDER BY e.vector <=> $1
        LIMIT $3
      `, [
        `[${queryVector.join(',')}]`,
        threshold,
        limit
      ]);
      
      return result.rows.map(row => ({
        id: row.id,
        documentId: row.document_id,
        ord: row.ord,
        text: row.text,
        embeddingId: row.embedding_id,
        createdAt: row.created_at,
        similarity: parseFloat(row.similarity),
        embedding: {
          id: row.embedding_id,
          chunkId: row.id,
          vector: queryVector, // We don't retrieve the full vector for search results
          provider: row.provider,
          model: row.model,
          dimensions: row.dimensions,
          createdAt: row.embedding_created_at,
        }
      }));
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get chunks for a document
   */
  async getChunksByDocument(documentId: string): Promise<StoredChunk[]> {
    const client = await this.pool.connect();
    
    try {
      const result = await client.query(`
        SELECT id, document_id, ord, text, embedding_id, created_at
        FROM chunks
        WHERE document_id = $1
        ORDER BY ord
      `, [documentId]);
      
      return result.rows.map(row => ({
        id: row.id,
        documentId: row.document_id,
        ord: row.ord,
        text: row.text,
        embeddingId: row.embedding_id,
        createdAt: row.created_at,
      }));
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Delete chunks and embeddings for a document
   */
  async deleteDocumentChunks(documentId: string): Promise<void> {
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get chunk IDs first
      const chunksResult = await client.query(`
        SELECT id FROM chunks WHERE document_id = $1
      `, [documentId]);
      
      const chunkIds = chunksResult.rows.map(row => row.id);
      
      if (chunkIds.length > 0) {
        // Delete embeddings first (due to foreign key constraint)
        await client.query(`
          DELETE FROM embeddings WHERE chunk_id = ANY($1)
        `, [chunkIds]);
        
        // Delete chunks
        await client.query(`
          DELETE FROM chunks WHERE document_id = $1
        `, [documentId]);
      }
      
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get storage statistics
   */
  async getStats(): Promise<{
    totalChunks: number;
    totalEmbeddings: number;
    documentsWithEmbeddings: number;
  }> {
    const client = await this.pool.connect();
    
    try {
      const [chunksResult, embeddingsResult, docsResult] = await Promise.all([
        client.query('SELECT COUNT(*) as count FROM chunks'),
        client.query('SELECT COUNT(*) as count FROM embeddings'),
        client.query(`
          SELECT COUNT(DISTINCT document_id) as count 
          FROM chunks c 
          JOIN embeddings e ON c.id = e.chunk_id
        `)
      ]);
      
      return {
        totalChunks: parseInt(chunksResult.rows[0].count),
        totalEmbeddings: parseInt(embeddingsResult.rows[0].count),
        documentsWithEmbeddings: parseInt(docsResult.rows[0].count),
      };
    } catch (error) {
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Close the database connection pool
   */
  async close(): Promise<void> {
    await this.pool.end();
  }

  private generateId(): string {
    return `chunk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
