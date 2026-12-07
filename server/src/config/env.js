import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from server/.env first, then workspace root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/indian_fin_analyst',
  useAtlasVectorSearch: process.env.USE_ATLAS_VECTOR_SEARCH === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev_indian_fin_analyst_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqPrimaryModel: process.env.GROQ_PRIMARY_MODEL || 'qwen/qwen3.8-27b',
  groqFastModel: process.env.GROQ_FAST_MODEL || 'openai/gpt-oss-20b',
  embeddingProvider: process.env.EMBEDDING_PROVIDER || 'local',
  embeddingModel: process.env.EMBEDDING_MODEL || 'BAAI/bge-small-en-v1.5',
  hfApiKey: process.env.HF_API_KEY || '',
};
