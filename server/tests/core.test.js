import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCAGR, computeFinancialRatios, toCrores } from '../src/services/market/ratioEngine.service.js';
import { chunkPages, guessSection } from '../src/services/rag/chunker.service.js';
import { extractJsonObject, stripThinkTags } from '../src/services/rag/reportAnalyzer.service.js';

test('toCrores converts raw INR to Crores accurately', () => {
  assert.equal(toCrores(100000000), 10); // 10 Cr
  assert.equal(toCrores(25500000), 2.55); // 2.55 Cr
  assert.equal(toCrores(null), null);
});

test('computeCAGR calculates multi-year compound growth', () => {
  assert.equal(computeCAGR(100, 121, 2), 10);
  assert.equal(computeCAGR(0, 100, 2), null);
});

test('computeFinancialRatios computes YoY growth, margins, ROCE, and CFO/PAT', () => {
  const snapshot = {
    metrics: { peRatio: 25 },
    annualFinancials: [
      {
        period: 'FY25',
        revenueCr: 1200,
        ebitdaCr: 300,
        ebitCr: 240,
        patCr: 180,
        totalDebtCr: 200,
        cashCr: 50,
        equityCr: 900,
        totalAssetsCr: 1400,
        currentLiabilitiesCr: 200,
        interestExpenseCr: 20,
        cfoCr: 216,
        capexCr: -40,
      },
      {
        period: 'FY24',
        revenueCr: 1000,
        patCr: 150,
      },
    ],
  };

  const ratios = computeFinancialRatios(snapshot);
  assert.equal(ratios.revenueGrowthYoY, 20);
  assert.equal(ratios.patGrowthYoY, 20);
  assert.equal(ratios.operatingMarginPct, 20);
  assert.equal(ratios.netProfitMarginPct, 15);
  assert.equal(ratios.roePct, 20);
  assert.equal(ratios.rocePct, 20); // 240 / (1400 - 200) = 20%
  assert.equal(ratios.interestCoverage, 12);
  assert.equal(ratios.fcfCr, 176);
  assert.equal(ratios.cfoToPatRatio, 1.2);
});

test('chunkPages preserves page numbers and detects Indian report sections', () => {
  const pages = [
    {
      pageNumber: 12,
      text: 'Statement of Profit and Loss for the year ended March 31, 2025.\nRevenue from operations stood at Rs 15,400 Crore while Profit after tax grew 18% YoY.',
    },
  ];
  const chunks = chunkPages(pages);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].pageNumber, 12);
  assert.equal(chunks[0].sectionGuess, 'Profit & Loss Statement');
  assert.equal(guessSection('Independent Auditor Report and CARO annexure'), "Auditor's Report");
});

test('stripThinkTags and extractJsonObject handle Qwen reasoning tags cleanly', () => {
  const raw = `<think>Let me analyze the financial report carefully.</think>\n\`\`\`json\n{"companyName": "TCS", "patCr": 45000}\n\`\`\``;
  assert.equal(stripThinkTags('<think>abc</think>hello'), 'hello');
  const parsed = extractJsonObject(raw);
  assert.equal(parsed.companyName, 'TCS');
  assert.equal(parsed.patCr, 45000);
});
