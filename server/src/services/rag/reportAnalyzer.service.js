import { env } from '../../config/env.js';
import { getGroqClient } from '../../config/groq.js';
import { retrieveReportChunks } from './retriever.service.js';

export function stripThinkTags(text = '') {
  return String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export function extractJsonObject(rawText = '') {
  const cleaned = stripThinkTags(rawText);
  const fenced = cleaned.match(/```json\s*([\s\S]*?)```/i) || cleaned.match(/```\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Model response did not contain a valid JSON object.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

export async function runGroqCompletion({ messages, temperature = 0.2, maxTokens = 2400, useFast = false }) {
  const groq = getGroqClient();
  const primary = useFast ? env.groqFastModel : env.groqPrimaryModel;
  const fallback = useFast ? env.groqPrimaryModel : env.groqFastModel;

  try {
    return await groq.chat.completions.create({
      model: primary,
      messages,
      temperature,
      max_tokens: maxTokens,
    });
  } catch (err) {
    if (fallback && fallback !== primary) {
      console.warn(`[Groq] Primary model (${primary}) failed (${err.message}); falling back to ${fallback}`);
      return await groq.chat.completions.create({
        model: fallback,
        messages,
        temperature,
        max_tokens: maxTokens,
      });
    }
    throw err;
  }
}

export async function generateReportExecutiveBrief({ report, firstChunks = [] }) {
  if (!env.groqApiKey || env.groqApiKey === 'your_groq_api_key_here') {
    return {
      metadata: {},
      extractedMetrics: {},
      executiveSummary: {
        businessOverview: 'Report text has been indexed into RAG chunks.',
        healthVerdict: 'Pending AI Key',
        financialHealthScore: null,
        plainEnglishTakeaway:
          'PDF chunks and vector embeddings are ready. Add your GROQ_API_KEY in .env to unlock automated AI executive briefs and chat explanations.',
        keyNumbers: [],
        greenFlags: [],
        redFlags: [],
        bullCase: [],
        bearCase: [],
      },
    };
  }

  // Gather targeted sections via RAG + initial pages
  const [pnlChunks, balanceChunks, riskChunks] = await Promise.all([
    retrieveReportChunks({
      reportId: report._id,
      userId: report.userId,
      query: 'Revenue from operations EBITDA Profit After Tax PAT EPS margins growth',
      topK: 4,
    }),
    retrieveReportChunks({
      reportId: report._id,
      userId: report.userId,
      query: 'Balance sheet total debt borrowings cash flow operating activities equity',
      topK: 4,
    }),
    retrieveReportChunks({
      reportId: report._id,
      userId: report.userId,
      query: 'Auditor report emphasis of matter contingent liabilities risks challenges outlook',
      topK: 4,
    }),
  ]);

  const seen = new Set();
  const contextChunks = [];
  for (const ch of [...firstChunks.slice(0, 3), ...pnlChunks, ...balanceChunks, ...riskChunks]) {
    if (seen.has(ch.chunkIndex)) continue;
    seen.add(ch.chunkIndex);
    contextChunks.push(ch);
  }

  const contextText = contextChunks
    .slice(0, 12)
    .map((c) => `[Page ${c.pageNumber} | ${c.sectionGuess}]\n${c.content}`)
    .join('\n\n---\n\n');

  const prompt = `You are a senior SEBI-aware Indian Equity Research Analyst.
Analyze the following excerpts from an Indian company's financial report and return ONLY a valid JSON object (no extra commentary).
Convert amounts to ₹ Crores where applicable (note: 100 Lakhs = 1 Crore, 10 Million = 1 Crore). If a metric is missing in the excerpts, set it to null—never invent numbers.

Return this exact JSON schema:
{
  "companyName": "string",
  "ticker": "NSE symbol with .NS if identifiable else empty string",
  "reportType": "annual | quarterly | investor_presentation | drhp | other",
  "fiscalPeriod": "e.g. FY25 or Q3 FY26",
  "extractedMetrics": {
    "revenueCr": number | null,
    "ebitdaCr": number | null,
    "patCr": number | null,
    "opmPct": number | null,
    "npmPct": number | null,
    "totalDebtCr": number | null,
    "cashCr": number | null,
    "cfoCr": number | null,
    "eps": number | null,
    "roePct": number | null,
    "debtToEquity": number | null,
    "revenueGrowthYoYPct": number | null,
    "patGrowthYoYPct": number | null
  },
  "executiveSummary": {
    "businessOverview": "2-3 sentence overview of what the company does",
    "financialHealthScore": number (1 to 10),
    "healthVerdict": "Strong | Moderate | Watchlist | Weak",
    "plainEnglishTakeaway": "4-5 sentences explaining the report clearly for a retail investor in India",
    "keyNumbers": [
      { "label": "Revenue / PAT / Debt / etc.", "value": "e.g. ₹12,450 Cr (+14% YoY)", "commentary": "1 short line" }
    ],
    "greenFlags": ["bullet 1", "bullet 2"],
    "redFlags": ["bullet 1", "bullet 2"],
    "bullCase": ["bullet 1", "bullet 2"],
    "bearCase": ["bullet 1", "bullet 2"]
  }
}

EXCERPTS:
${contextText}`;

  const completion = await runGroqCompletion({
    messages: [
      {
        role: 'system',
        content: 'You extract accurate structured financial insights from Indian corporate reports and output strict JSON only.',
      },
      { role: 'user', content: prompt },
    ],
    temperature: 0.15,
    maxTokens: 2600,
  });

  const raw = completion.choices?.[0]?.message?.content || '{}';
  const parsed = extractJsonObject(raw);

  return {
    metadata: {
      companyName: parsed.companyName || report.companyName,
      ticker: parsed.ticker || report.ticker,
      reportType: parsed.reportType || report.reportType,
      fiscalPeriod: parsed.fiscalPeriod || report.fiscalPeriod,
    },
    extractedMetrics: parsed.extractedMetrics || {},
    executiveSummary: parsed.executiveSummary || null,
  };
}
