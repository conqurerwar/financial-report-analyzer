import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, experienceLevel } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      experienceLevel: ['beginner', 'intermediate', 'pro'].includes(experienceLevel)
        ? experienceLevel
        : 'beginner',
      watchlist: [
        { symbol: 'RELIANCE.NS', name: 'Reliance Industries Ltd' },
        { symbol: 'TCS.NS', name: 'Tata Consultancy Services Ltd' },
        { symbol: 'HDFCBANK.NS', name: 'HDFC Bank Ltd' },
      ],
    });

    const token = signToken(user._id);
    res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.patch('/preferences', requireAuth, async (req, res, next) => {
  try {
    const { experienceLevel, name } = req.body || {};
    if (experienceLevel && ['beginner', 'intermediate', 'pro'].includes(experienceLevel)) {
      req.user.experienceLevel = experienceLevel;
    }
    if (name && String(name).trim()) {
      req.user.name = String(name).trim().slice(0, 80);
    }
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/watchlist', requireAuth, async (req, res, next) => {
  try {
    const { symbol, name } = req.body || {};
    if (!symbol) {
      return res.status(400).json({ error: 'Stock symbol is required.' });
    }
    const cleanSymbol = String(symbol).toUpperCase().trim();
    const exists = req.user.watchlist.some((w) => w.symbol === cleanSymbol);
    if (!exists) {
      req.user.watchlist.push({
        symbol: cleanSymbol,
        name: String(name || cleanSymbol).trim(),
      });
      await req.user.save();
    }
    res.json({ watchlist: req.user.watchlist });
  } catch (err) {
    next(err);
  }
});

router.delete('/watchlist/:symbol', requireAuth, async (req, res, next) => {
  try {
    const target = String(req.params.symbol || '').toUpperCase().trim();
    req.user.watchlist = req.user.watchlist.filter((w) => w.symbol !== target);
    await req.user.save();
    res.json({ watchlist: req.user.watchlist });
  } catch (err) {
    next(err);
  }
});

export default router;
