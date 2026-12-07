import express from 'express';
import {
  fetchIndianStockSnapshot,
  searchIndianStocks,
} from '../services/market/indianMarket.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

// Public search endpoint for quick NSE/BSE autocomplete
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '');
    const results = await searchIndianStocks(q);
    res.json({ stocks: results });
  } catch (err) {
    next(err);
  }
});

// Protected stock snapshot endpoint (fetches live NSE/BSE fundamentals + ratios)
router.get('/:symbol', requireAuth, async (req, res, next) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const snapshot = await fetchIndianStockSnapshot(req.params.symbol, { forceRefresh });
    res.json({ stock: snapshot });
  } catch (err) {
    next(err);
  }
});

export default router;
