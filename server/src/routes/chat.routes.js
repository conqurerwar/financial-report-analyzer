import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { Conversation } from '../models/Conversation.js';
import { Report } from '../models/Report.js';
import { runFinancialAgent } from '../services/agent/groqAgent.service.js';

const router = express.Router();
router.use(requireAuth);

router.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .select('title mode reportIds tickers updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .limit(30)
      .lean();
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id', async (req, res, next) => {
  try {
    const conv = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).lean();
    if (!conv) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    res.json({ conversation: conv });
  } catch (err) {
    next(err);
  }
});

router.delete('/conversations/:id', async (req, res, next) => {
  try {
    await Conversation.deleteOne({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.post('/ask', async (req, res, next) => {
  const wantsStream =
    req.query.stream === 'true' ||
    (req.headers.accept || '').includes('text/event-stream');

  try {
    const {
      message,
      conversationId,
      mode = 'general',
      reportIds = [],
      tickers = [],
    } = req.body || {};

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const cleanMessage = String(message).trim();

    let conv = null;
    if (conversationId) {
      conv = await Conversation.findOne({ _id: conversationId, userId: req.user._id });
    }
    if (!conv) {
      conv = await Conversation.create({
        userId: req.user._id,
        title: cleanMessage.slice(0, 60),
        mode,
        reportIds,
        tickers,
        messages: [],
      });
    } else {
      if (reportIds.length) conv.reportIds = reportIds;
      if (tickers.length) conv.tickers = tickers;
      if (mode) conv.mode = mode;
    }

    const resolvedReportIds = conv.reportIds?.length ? conv.reportIds : reportIds;
    const activeReports = resolvedReportIds.length
      ? await Report.find({ _id: { $in: resolvedReportIds }, userId: req.user._id })
          .select('companyName ticker fiscalPeriod pageCount reportType')
          .lean()
      : [];

    const activeTickers = conv.tickers?.length ? conv.tickers : tickers;

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const sendEvent = (event, data) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      try {
        sendEvent('meta', { conversationId: conv._id });

        const result = await runFinancialAgent({
          user: req.user,
          history: conv.messages,
          userMessage: cleanMessage,
          activeReports,
          activeTickers,
          onStatus: (statusText) => sendEvent('status', { text: statusText }),
          onToken: (token) => sendEvent('token', { text: token }),
        });

        conv.messages.push(
          { role: 'user', content: cleanMessage },
          {
            role: 'assistant',
            content: result.answer,
            citations: result.citations,
            toolCalls: result.toolCalls,
          }
        );
        await conv.save();

        sendEvent('done', {
          conversationId: conv._id,
          answer: result.answer,
          citations: result.citations,
          toolCalls: result.toolCalls,
        });
        res.end();
      } catch (streamErr) {
        sendEvent('error', { error: streamErr.message || 'AI Agent error' });
        res.end();
      }
      return;
    }

    // Non-streaming JSON mode
    const result = await runFinancialAgent({
      user: req.user,
      history: conv.messages,
      userMessage: cleanMessage,
      activeReports,
      activeTickers,
    });

    conv.messages.push(
      { role: 'user', content: cleanMessage },
      {
        role: 'assistant',
        content: result.answer,
        citations: result.citations,
        toolCalls: result.toolCalls,
      }
    );
    await conv.save();

    res.json({
      conversationId: conv._id,
      answer: result.answer,
      citations: result.citations,
      toolCalls: result.toolCalls,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
