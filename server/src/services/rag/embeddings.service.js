import { env } from '../../config/env.js';

const VECTOR_DIM = 384;
let extractorPromise = null;
let localModelFailed = false;

/**
 * Deterministic 384-dim signed feature-hashing fallback so RAG continues working
 * even if HuggingFace model weights are unavailable offline.
 */
function lexicalHashEmbedding(text) {
  const vec = new Float32Array(VECTOR_DIM);
  const tokens = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9%.-]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    // Unigram + bigram hash
    const items = i + 1 < tokens.length ? [tok, `${tok}_${tokens[i + 1]}`] : [tok];
    for (const item of items) {
      let h1 = 2166136261;
      let h2 = 0x811c9dc5;
      for (let c = 0; c < item.length; c++) {
        h1 ^= item.charCodeAt(c);
        h1 = Math.imul(h1, 16777619);
        h2 ^= item.charCodeAt(c) + c;
        h2 = Math.imul(h2, 16777619);
      }
      const idx = Math.abs(h1) % VECTOR_DIM;
      const sign = (h2 & 1) === 0 ? 1 : -1;
      vec[idx] += sign;
    }
  }

  // L2 normalize
  let norm = 0;
  for (let i = 0; i < VECTOR_DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  return Array.from(vec, (v) => v / norm);
}

async function getExtractor() {
  if (env.embeddingProvider === 'lexical' || localModelFailed) {
    return null;
  }
  if (!extractorPromise) {
    extractorPromise = (async () => {
      try {
        const { pipeline } = await import('@huggingface/transformers');
        return await pipeline('feature-extraction', env.embeddingModel);
      } catch (err) {
        localModelFailed = true;
        console.warn(
          `[Embeddings] Local transformer unavailable (${err.message}). Using deterministic lexical vector fallback.`
        );
        return null;
      }
    })();
  }
  return extractorPromise;
}

export async function embedText(text) {
  const clean = String(text || '').trim().slice(0, 2000);
  if (!clean) return new Array(VECTOR_DIM).fill(0);

  if (env.hfApiKey) {
    try {
      const resp = await fetch(
        `https://router.huggingface.co/hf-inference/models/${env.embeddingModel}/pipeline/feature-extraction`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.hfApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: clean }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const vec = Array.isArray(data?.[0]) ? data[0] : data;
        if (Array.isArray(vec) && vec.length > 0) return vec;
      }
    } catch {
      // fall through to local/lexical
    }
  }

  const extractor = await getExtractor();
  if (!extractor) {
    return lexicalHashEmbedding(clean);
  }

  try {
    const output = await extractor(clean, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  } catch (err) {
    console.warn(`[Embeddings] Inference fallback triggered: ${err.message}`);
    return lexicalHashEmbedding(clean);
  }
}

export async function embedBatch(texts, batchSize = 8) {
  const results = [];
  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const batchVecs = await Promise.all(slice.map((t) => embedText(t)));
    results.push(...batchVecs);
  }
  return results;
}

export function cosineSimilarity(a = [], b = []) {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
