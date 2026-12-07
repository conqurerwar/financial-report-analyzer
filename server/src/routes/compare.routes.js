import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { buildComparisonPayload } from '../services/agent/tools.js';
import { runGroqCompletion, stripThinkTags } from '../services/rag/reportAnalyzer.service.js';
import { env } from '../config/env.js';

const router = express.Router();
router.use(requireAuth);

router.post('/', async (req, res, next) => {
  try {
    const { symbols = [], reportIds = [], includeVerdict = true } = req.body || {};

    if ((!symbols || symbols.length === 0) && (!reportIds || reportIds.length === 0)) {
      return res.status(400).json({ error: 'Select at least 2 stocks or reports to compare.' });
    }

    const { rows, errors } = await buildComparisonPayload({
      symbols,
      reportIds,
      userId: req.user._id,
    });

    if (rows.length < 2) {
      return res.status(400).json({
        error: 'Could not load at least 2 valid companies for comparison.',
        details: errors,
      });
    }

    let aiVerdict = null;
    if (includeVerdict && env.groqApiKey && env.groqApiKey !== 'your_groq_api_key_here') {
      try {
        const compactRows = rows.map((r) => ({
          name: r.name,
          symbol: r.symbol,
          source: r.source,
          priceINR: r.priceINR,
          marketCapCr: r.marketCapCr,
          peRatio: r.peRatio,
          pbRatio: r.pbRatio,
          revenueCr: r.revenueCr,
          patCr: r.patCr,
          revenueGrowthYoY: r.revenueGrowthYoY,
          patGrowthYoY: r.patGrowthYoY,
          operatingMarginPct: r.operatingMarginPct,
          netProfitMarginPct: r.netProfitMarginPct,
          roePct: r.roePct,
          rocePct: r.rocePct,
          debtToEquity: r.debtToEquity,
          cfoCr: r.cfoCr,
          fcfCr: r.fcfCr,
        }));

        const completion = await runGroqCompletion({
          messages: [
            {
              role: 'system',
              content:
                'You are an Indian Stock Market Equity Research Analyst. Compare the companies objectively in clear Markdown with sections: 1) Quick Winner Summary, 2) Growth & Profitability, 3) Balance Sheet & Cash Flow Safety, 4) Valuation Comfort, 5) Who Should Look At Which. Use ₹ Cr. End with a 1-line educational disclaimer.',
            },
            {
              role: 'user',
              content: `Compare these Indian companies using only the verified data below:\n${JSON.stringify(
                compactRows,
                null,
                2
              )}`,
            },
          ],
          temperature: 0.25,
          maxTokens: 1600,
        });

        aiVerdict = stripThinkTags(completion.choices?.[0]?.message?.content || '');
      } catch (aiErr) {
        aiVerdict = `AI comparison summary unavailable: ${aiErr.message}`;
      }
    }

    res.json({ comparison: rows, errors, aiVerdict });
  } catch (err) {
    next(err);
  }
});

export default router;
