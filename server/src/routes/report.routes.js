import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth } from '../middleware/auth.middleware.js';
import { uploadPdf } from '../middleware/upload.middleware.js';
import { Report } from '../models/Report.js';
import { ReportChunk } from '../models/ReportChunk.js';
import { extractPdfPages } from '../services/rag/pdfParser.service.js';
import { chunkPages } from '../services/rag/chunker.service.js';
import { embedBatch } from '../services/rag/embeddings.service.js';
import { generateReportExecutiveBrief } from '../services/rag/reportAnalyzer.service.js';
import { normalizeIndianSymbol } from '../services/market/indianMarket.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.resolve(__dirname, '../../uploads');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const reports = await Report.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ reports });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!report) {
      return res.status(404).json({ error: 'Financial report not found.' });
    }
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/upload', uploadPdf.single('file'), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please select a PDF financial report to upload.' });
  }

  const { companyName, ticker, reportType, fiscalPeriod } = req.body || {};
  let resolvedTicker = '';
  if (ticker) {
    resolvedTicker = (await normalizeIndianSymbol(ticker)) || String(ticker).toUpperCase().trim();
  }

  const report = await Report.create({
    userId: req.user._id,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    fileSize: req.file.size,
    companyName: companyName ? String(companyName).trim() : req.file.originalname.replace(/\.pdf$/i, ''),
    ticker: resolvedTicker,
    reportType: ['annual', 'quarterly', 'investor_presentation', 'drhp', 'other'].includes(reportType)
      ? reportType
      : 'other',
    fiscalPeriod: fiscalPeriod ? String(fiscalPeriod).trim() : '',
    status: 'processing',
  });

  try {
    const parsed = await extractPdfPages(req.file.path);
    if (!parsed.pages.length || parsed.totalCharacters < 100) {
      throw new Error(
        'Could not extract readable text from this PDF. It may be a scanned image-only PDF.'
      );
    }

    const rawChunks = chunkPages(parsed.pages);
    // Cap super-huge 400-page annual reports to top 350 chunks to keep latency snappy in dev
    const cappedChunks = rawChunks.slice(0, 350);
    const embeddings = await embedBatch(cappedChunks.map((c) => c.content));

    const chunkDocs = cappedChunks.map((c, idx) => ({
      reportId: report._id,
      userId: req.user._id,
      chunkIndex: c.chunkIndex,
      pageNumber: c.pageNumber,
      sectionGuess: c.sectionGuess,
      content: c.content,
      keywords: c.keywords,
      embedding: embeddings[idx] || [],
    }));

    await ReportChunk.insertMany(chunkDocs);

    report.pageCount = parsed.pageCount;
    report.chunkCount = chunkDocs.length;

    try {
      const brief = await generateReportExecutiveBrief({
        report,
        firstChunks: chunkDocs.slice(0, 4),
      });
      if (!companyName && brief.metadata?.companyName) {
        report.companyName = brief.metadata.companyName;
      }
      if (!resolvedTicker && brief.metadata?.ticker) {
        report.ticker = brief.metadata.ticker;
      }
      if (report.reportType === 'other' && brief.metadata?.reportType) {
        report.reportType = brief.metadata.reportType;
      }
      if (!fiscalPeriod && brief.metadata?.fiscalPeriod) {
        report.fiscalPeriod = brief.metadata.fiscalPeriod;
      }
      report.extractedMetrics = brief.extractedMetrics || {};
      report.executiveSummary = brief.executiveSummary || null;
    } catch (aiErr) {
      console.warn(`[ReportAnalyzer] Executive brief generation skipped: ${aiErr.message}`);
      report.executiveSummary = {
        businessOverview: 'Report text indexed into RAG successfully.',
        healthVerdict: 'Indexed',
        financialHealthScore: null,
        plainEnglishTakeaway: `Automated brief unavailable (${aiErr.message}), but you can chat with the AI Analyst to inspect every page of this report.`,
        keyNumbers: [],
        greenFlags: [],
        redFlags: [],
        bullCase: [],
        bearCase: [],
      };
    }

    report.status = 'ready';
    await report.save();

    res.status(201).json({ report });
  } catch (err) {
    report.status = 'failed';
    report.errorMessage = err.message;
    await report.save().catch(() => {});
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const report = await Report.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!report) {
      return res.status(404).json({ error: 'Financial report not found.' });
    }
    await ReportChunk.deleteMany({ reportId: report._id });
    const filePath = path.join(uploadDir, report.fileName);
    await fs.unlink(filePath).catch(() => {});
    res.json({ deleted: true, id: report._id });
  } catch (err) {
    next(err);
  }
});

export default router;
