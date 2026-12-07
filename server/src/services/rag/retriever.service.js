import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { ReportChunk } from '../../models/ReportChunk.js';
import { extractKeywords } from './chunker.service.js';
import { cosineSimilarity, embedText } from './embeddings.service.js';

function keywordOverlapScore(queryTokens, chunk) {
  if (!queryTokens.length) return 0;
  const hay = `${chunk.sectionGuess || ''} ${chunk.content || ''}`.toLowerCase();
  let hits = 0;
  for (const tok of queryTokens) {
    if (hay.includes(tok)) hits++;
  }
  return hits / queryTokens.length;
}

/**
 * Hybrid RAG retriever: uses MongoDB Atlas $vectorSearch when configured,
 * otherwise runs in-app cosine similarity + keyword boost over the report's chunks.
 */
export async function retrieveReportChunks({ reportId, userId, query, topK = 6 }) {
  const queryEmbedding = await embedText(query);
  const queryTokens = extractKeywords(query, 12);

  if (env.useAtlasVectorSearch) {
    try {
      const pipeline = [
        {
          $vectorSearch: {
            index: 'report_vector_index',
            path: 'embedding',
            queryVector: queryEmbedding,
            numCandidates: Math.max(topK * 10, 50),
            limit: topK,
            filter: {
              reportId: new mongoose.Types.ObjectId(reportId),
              ...(userId ? { userId: new mongoose.Types.ObjectId(userId) } : {}),
            },
          },
        },
        {
          $project: {
            chunkIndex: 1,
            pageNumber: 1,
            sectionGuess: 1,
            content: 1,
            score: { $meta: 'vectorSearchScore' },
          },
        },
      ];
      const atlasResults = await ReportChunk.aggregate(pipeline);
      if (atlasResults.length > 0) {
        return atlasResults;
      }
    } catch (err) {
      console.warn(`[Retriever] Atlas $vectorSearch failed, using local fallback: ${err.message}`);
    }
  }

  const filter = { reportId };
  if (userId) filter.userId = userId;

  const chunks = await ReportChunk.find(filter)
    .select('chunkIndex pageNumber sectionGuess content embedding keywords')
    .lean();

  const scored = chunks.map((chunk) => {
    const vecScore = cosineSimilarity(queryEmbedding, chunk.embedding || []);
    const kwScore = keywordOverlapScore(queryTokens, chunk);
    const hybridScore = 0.72 * vecScore + 0.28 * kwScore;
    return {
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber,
      sectionGuess: chunk.sectionGuess,
      content: chunk.content,
      score: Number(hybridScore.toFixed(4)),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}
