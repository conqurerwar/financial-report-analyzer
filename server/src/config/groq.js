import Groq from 'groq-sdk';
import { env } from './env.js';

let groqClient = null;

export function getGroqClient() {
  if (!env.groqApiKey || env.groqApiKey === 'your_groq_api_key_here') {
    const err = new Error(
      'GROQ_API_KEY is not configured. Add your Groq Cloud API key to .env to enable AI analysis.'
    );
    err.statusCode = 503;
    throw err;
  }
  if (!groqClient) {
    groqClient = new Groq({ apiKey: env.groqApiKey });
  }
  return groqClient;
}
