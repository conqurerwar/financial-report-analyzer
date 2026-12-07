# ArthaAI — Indian Market AI Financial Analyst (MERN + RAG + Groq Cloud)

An AI-powered financial research platform built for the **Indian stock market (NSE / BSE)**.

## Features
- **MongoDB Auth & Watchlist**: JWT + `bcryptjs` authentication, customizable explanation depth (`Beginner`, `Intermediate`, `Pro`), saved Indian stock watchlists, and persistent chat history.
- **Upload Any Financial Report (PDF + Hybrid RAG)**: Extracts text page-by-page (`pdfjs-dist`), chunks with Indian Ind-AS section detection, embeds locally via `@huggingface/transformers` (`BAAI/bge-small-en-v1.5`) into MongoDB (Atlas `$vectorSearch` or built-in cosine + keyword fallback), generates an Executive Brief with Green/Red Flags, and powers page-cited Q&A.
- **Direct Stock Explorer (No Report Needed)**: Pick any NSE/BSE company (`RELIANCE`, `TCS`, `HDFCBANK`, `TATAMOTORS`, `ETERNAL`, etc.), view live quotes in ₹, financials in **₹ Crores**, deterministic ratios (ROE, ROCE, OPM, Debt/Equity, CFO/PAT, CAGR), interactive Recharts, and ask the AI agent to explain everything.
- **Peer & Multi-Stock Comparison**: Compare 2–5 Indian stocks and/or uploaded PDF reports side-by-side with charts and an AI comparative verdict.
- **Groq Cloud Agent**: Uses `qwen/qwen3.8-27b` (primary) and `openai/gpt-oss-20b` (fast/fallback) with multi-step tool calling and SSE streaming.

## Setup

1. **Configure Environment**:
   Copy `.env.example` to `.env` (at root or inside `server/.env`) and add your `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY`.

2. **Install Dependencies**:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

3. **Run in Development**:
   Terminal 1 (Backend on `http://localhost:5000`):
   ```bash
   cd server
   npm run dev
   ```
   Terminal 2 (Frontend on `http://localhost:5173`):
   ```bash
   cd client
   npm run dev
   ```

4. **Run Tests & Build Check**:
   ```bash
   cd server && npm test
   cd ../client && npm run build
   ```
