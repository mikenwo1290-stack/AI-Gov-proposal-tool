"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAnthropicEmbeddings = exports.isOpenAIEmbeddings = exports.isAnthropicProvider = exports.isOpenAIProvider = exports.isTest = exports.isDevelopment = exports.isProduction = exports.env = void 0;
const zod_1 = require("zod");
// Environment validation schema
const envSchema = zod_1.z.object({
    DATABASE_URL: zod_1.z.string().url('Invalid database URL'),
    VECTOR_DIM: zod_1.z.coerce.number().int().positive('Vector dimension must be a positive integer'),
    OPENAI_API_KEY: zod_1.z.string().min(1, 'OpenAI API key is required'),
    ANTHROPIC_API_KEY: zod_1.z.string().min(1, 'Anthropic API key is required'),
    EMBEDDINGS_PROVIDER: zod_1.z.enum(['openai', 'anthropic'], {
        errorMap: () => ({ message: 'Embeddings provider must be either "openai" or "anthropic"' })
    }),
    LLM_PROVIDER: zod_1.z.enum(['openai', 'anthropic'], {
        errorMap: () => ({ message: 'LLM provider must be either "openai" or "anthropic"' })
    }),
    NEXTAUTH_SECRET: zod_1.z.string().min(32, 'NextAuth secret must be at least 32 characters'),
    NEXTAUTH_URL: zod_1.z.string().url('Invalid NextAuth URL'),
    ENCRYPTION_KEY: zod_1.z.string().length(64, 'Encryption key must be exactly 64 characters (32 bytes hex)'),
    BLOB_STORAGE_DIR: zod_1.z.string().min(1, 'Blob storage directory is required'),
});
// Parse and validate environment variables
function validateEnv() {
    try {
        return envSchema.parse(process.env);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            const errorMessages = error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join('\n');
            throw new Error(`Environment validation failed:\n${errorMessages}`);
        }
        throw error;
    }
}
// Export validated environment variables
exports.env = validateEnv();
// Helper functions for environment-specific logic
const isProduction = () => process.env.NODE_ENV === 'production';
exports.isProduction = isProduction;
const isDevelopment = () => process.env.NODE_ENV === 'development';
exports.isDevelopment = isDevelopment;
const isTest = () => process.env.NODE_ENV === 'test';
exports.isTest = isTest;
// Provider-specific helpers
const isOpenAIProvider = () => exports.env.LLM_PROVIDER === 'openai';
exports.isOpenAIProvider = isOpenAIProvider;
const isAnthropicProvider = () => exports.env.LLM_PROVIDER === 'anthropic';
exports.isAnthropicProvider = isAnthropicProvider;
const isOpenAIEmbeddings = () => exports.env.EMBEDDINGS_PROVIDER === 'openai';
exports.isOpenAIEmbeddings = isOpenAIEmbeddings;
const isAnthropicEmbeddings = () => exports.env.EMBEDDINGS_PROVIDER === 'anthropic';
exports.isAnthropicEmbeddings = isAnthropicEmbeddings;
