import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { env } from '@gov-proposal-ai/shared';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import { prisma } from '../lib/prisma';
import { recordDocumentProcessing, recordEmbeddingsGenerated } from './metrics';
import { PastPerformanceExtractor } from './pastPerformanceExtractor';
import { SecureFileStorage, FileSanitizer } from './fileSecurity';

// Ensure blob storage directory exists
const ensureBlobDir = async () => {
  try {
    await fs.access(env.BLOB_STORAGE_DIR);
  } catch {
    await fs.mkdir(env.BLOB_STORAGE_DIR, { recursive: true });
  }
};

// Configure multer for file uploads with enhanced security
export const upload = multer({
  storage: multer.diskStorage({
    destination: async (req, file, cb) => {
      await ensureBlobDir();
      cb(null, env.BLOB_STORAGE_DIR);
    },
    filename: (req, file, cb) => {
      // Generate temporary filename for initial upload
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname);
      cb(null, `temp-${file.fieldname}-${uniqueSuffix}${ext}`);
    },
  }),
  fileFilter: (req, file, cb) => {
    // Use environment-configured MIME types
    if (env.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type '${file.mimetype}' is not allowed. Allowed types: ${env.ALLOWED_MIME_TYPES.join(', ')}`));
    }
  },
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024, // Use environment-configured size limit
  },
});

// Process uploaded file with security validation and encryption
export const processSecureFileUpload = async (
  tempFilePath: string, 
  originalFilename: string, 
  mimeType: string, 
  fileSize: number
): Promise<{
  success: boolean;
  encryptedFilePath?: string;
  encryptedFilename?: string;
  sanitizedFilename?: string;
  errors: string[];
}> => {
  try {
    // Store file securely with validation and encryption
    const result = await SecureFileStorage.storeFile(tempFilePath, originalFilename, mimeType, fileSize);
    
    if (!result.success) {
      // Clean up temporary file on failure
      try {
        await fs.unlink(tempFilePath);
      } catch (cleanupError) {
        console.error('Failed to clean up temporary file:', cleanupError);
      }
    }
    
    return result;
  } catch (error) {
    console.error('Error processing secure file upload:', error);
    return {
      success: false,
      errors: [error instanceof Error ? error.message : 'Unknown error']
    };
  }
};

// Extract text from uploaded file
export const extractTextFromFile = async (filePath: string, mimeType: string): Promise<string> => {
  try {
    if (mimeType === 'application/pdf') {
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text;
    } else if (mimeType.includes('wordprocessingml') || mimeType.includes('msword')) {
      const dataBuffer = await fs.readFile(filePath);
      const result = await mammoth.extractRawText({ buffer: dataBuffer });
      return result.value;
    } else {
      throw new Error(`Unsupported file type: ${mimeType}`);
    }
  } catch (error) {
    console.error('Error extracting text:', error);
    throw new Error('Failed to extract text from file');
  }
};

// Chunk text into smaller pieces
export const chunkText = (text: string, chunkSize: number = 1000, overlap: number = 200): string[] => {
  const chunks: string[] = [];
  let start = 0;
  
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    let chunk = text.slice(start, end);
    
    // Try to break at sentence boundaries
    if (end < text.length) {
      const lastSentence = chunk.lastIndexOf('.');
      const lastNewline = chunk.lastIndexOf('\n');
      const breakPoint = Math.max(lastSentence, lastNewline);
      
      if (breakPoint > start + chunkSize * 0.5) {
        chunk = text.slice(start, start + breakPoint + 1);
      }
    }
    
    chunks.push(chunk.trim());
    start += chunk.length - overlap;
  }
  
  return chunks.filter(chunk => chunk.length > 0);
};

// Generate embeddings using OpenAI or Anthropic
export const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    if (env.EMBEDDINGS_PROVIDER === 'openai') {
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
      
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
      });
      
      return response.data[0].embedding;
    } else if (env.EMBEDDINGS_PROVIDER === 'anthropic') {
      // Anthropic doesn't have embeddings API, fallback to OpenAI
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
      
      const response = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text,
      });
      
      return response.data[0].embedding;
    } else {
      throw new Error(`Unsupported embeddings provider: ${env.EMBEDDINGS_PROVIDER}`);
    }
  } catch (error) {
    console.error('Error generating embedding:', error);
    throw new Error('Failed to generate embedding');
  }
};

// Retrieve file securely using encrypted filename
export const retrieveSecureFile = async (encryptedFilePath: string): Promise<{
  success: boolean;
  filePath: string;
  originalFilename: string;
  error?: string;
}> => {
  try {
    // For now, we'll use the encrypted file path directly
    // In a more sophisticated implementation, you might want to decrypt the path
    await fs.access(encryptedFilePath);
    
    return {
      success: true,
      filePath: encryptedFilePath,
      originalFilename: path.basename(encryptedFilePath)
    };
  } catch (error) {
    console.error('Error retrieving secure file:', error);
    return {
      success: false,
      filePath: '',
      originalFilename: '',
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

// Process document ingestion with secure file handling
export const processDocumentIngestion = async (documentId: string) => {
  try {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });
    
    if (!document) {
      throw new Error('Document not found');
    }
    
    if (!document.filePath) {
      throw new Error('Document file path not found');
    }
    
    // Retrieve file securely
    const fileResult = await retrieveSecureFile(document.filePath);
    if (!fileResult.success) {
      throw new Error(`Failed to retrieve file: ${fileResult.error}`);
    }
    
    // Extract text
    const text = await extractTextFromFile(fileResult.filePath, document.mime || '');
    
    // Update document with extracted text
    await prisma.document.update({
      where: { id: documentId },
      data: { text },
    });
    
    // Extract past performance data
    console.log('🔍 Extracting past performance data...');
    const pastPerformanceData = await PastPerformanceExtractor.extractPastPerformance(text, documentId);
    console.log(`📊 Extracted ${pastPerformanceData.length} past performance entries`);
    
    // Chunk the text
    const chunks = chunkText(text);
    
    // Create chunks and embeddings
    let chunksCreated = 0;
    let embeddingsCreated = 0;
    
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Create chunk
      const createdChunk = await prisma.chunk.create({
        data: {
          documentId,
          ord: i,
          text: chunk,
        },
      });
      
      chunksCreated++;
      
      // Generate embedding
      const embedding = await generateEmbedding(chunk);
      
      // Store embedding
      await prisma.embedding.create({
        data: {
          chunkId: createdChunk.id,
          vector: `[${embedding.join(',')}]`, // Convert to string format for pgvector
        },
      });
      
      embeddingsCreated++;
    }
    
    // Record metrics
    recordDocumentProcessing('success');
    recordEmbeddingsGenerated(env.EMBEDDINGS_PROVIDER || 'unknown', embeddingsCreated);
    
    return {
      chunksCreated,
      embeddingsCreated,
      totalTextLength: text.length,
      pastPerformanceExtracted: pastPerformanceData.length,
    };
  } catch (error) {
    recordDocumentProcessing('error');
    throw error;
  }
};
