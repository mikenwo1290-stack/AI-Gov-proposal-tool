import { z } from 'zod';

// Environment validation schema
const envSchema = z.object({
  DATABASE_URL: z.string().url('Invalid database URL'),
  VECTOR_DIM: z.coerce.number().int().positive('Vector dimension must be a positive integer'),
  OPENAI_API_KEY: z.string().min(1, 'OpenAI API key is required'),
  ANTHROPIC_API_KEY: z.string().min(1, 'Anthropic API key is required'),
  EMBEDDINGS_PROVIDER: z.enum(['openai', 'anthropic'], {
    errorMap: () => ({ message: 'Embeddings provider must be either "openai" or "anthropic"' })
  }),
  LLM_PROVIDER: z.enum(['openai', 'anthropic'], {
    errorMap: () => ({ message: 'LLM provider must be either "openai" or "anthropic"' })
  }),
  NEXTAUTH_SECRET: z.string().min(32, 'NextAuth secret must be at least 32 characters'),
  NEXTAUTH_URL: z.string().url('Invalid NextAuth URL'),
  ENCRYPTION_KEY: z.string().length(64, 'Encryption key must be exactly 64 characters (32 bytes hex)'),
  BLOB_STORAGE_DIR: z.string().min(1, 'Blob storage directory is required'),
  // Security settings
  MAX_FILE_SIZE_MB: z.coerce.number().int().positive().default(50),
  ENABLE_VIRUS_SCAN: z.enum(['true', 'false']).transform(val => val === 'true').default('true'),
  BYPASS_VIRUS_SCAN: z.enum(['true', 'false']).transform(val => val === 'true').default('false'),
  CLAMSCAN_PATH: z.string().optional(),
  ALLOWED_MIME_TYPES: z.string().optional().transform(val => 
    val ? val.split(',').map(type => type.trim()) : [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ]
  ),
});

// Parse and validate environment variables
function validateEnv() {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.errors.map(err => 
        `${err.path.join('.')}: ${err.message}`
      ).join('\n');
      
      throw new Error(`Environment validation failed:\n${errorMessages}`);
    }
    throw error;
  }
}

// Export validated environment variables
export const env = validateEnv();

// Export types for TypeScript
export type Env = z.infer<typeof envSchema>;

// Helper functions for environment-specific logic
export const isProduction = () => process.env.NODE_ENV === 'production';
export const isDevelopment = () => process.env.NODE_ENV === 'development';
export const isTest = () => process.env.NODE_ENV === 'test';

// Provider-specific helpers
export const isOpenAIProvider = () => env.LLM_PROVIDER === 'openai';
export const isAnthropicProvider = () => env.LLM_PROVIDER === 'anthropic';
export const isOpenAIEmbeddings = () => env.EMBEDDINGS_PROVIDER === 'openai';
export const isAnthropicEmbeddings = () => env.EMBEDDINGS_PROVIDER === 'anthropic';
