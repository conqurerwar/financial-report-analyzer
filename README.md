# ArthaAI — Indian Market AI Financial Analyst (MERN + RAG + Groq Cloud)

An AI-powered financial research platform built for the **Indian stock market (NSE / BSE)**.

## Features
- **MongoDB Auth & Watchlist**: JWT + `bcryptjs` authentication, customizable explanation depth (`Beginner`, `Intermediate`, `Pro`), saved Indian stock watchlists, and persistent chat history.
- **Upload Any Financial Report (PDF + Hybrid RAG)**: Extracts text page-by-page (`pdfjs-dist`), chunks with Indian Ind-AS section detection, embeds into MongoDB (Atlas `$vectorSearch` or built-in cosine + keyword fallback), generates an Executive Brief with Green/Red Flags, and powers page-cited Q&A.
- **Direct Stock Explorer (No Report Needed)**: Pick any NSE/BSE company (`RELIANCE`, `TCS`, `HDFCBANK`, `TATAMOTORS`, `ETERNAL`, etc.), view live quotes in ₹, financials in **₹ Crores**, deterministic ratios (ROE, ROCE, OPM, Debt/Equity, CFO/PAT, CAGR), interactive Recharts, and ask the AI agent to explain everything.
- **Peer & Multi-Stock Comparison**: Compare 2–5 Indian stocks and/or uploaded PDF reports side-by-side with charts and an AI comparative verdict.
- **Groq Cloud Agent**: Uses `qwen/qwen3.8-27b` (primary) and `openai/gpt-oss-20b` (fast/fallback) with multi-step tool calling and SSE streaming.

---

## Local Development

1. **Configure Environment**:
   Copy `.env.example` to `.env` and set your `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY`.
2. **Install & Run**:
   ```bash
   cd server && npm install --omit=optional && npm run dev
   ```
   ```bash
   cd client && npm install && npm run dev
   ```
3. **Run Tests & Build Check**:
   ```bash
   cd server && npm test
   cd ../client && npm run build
   ```

---

## Cloud Deployment (Render Backend + Vercel Frontend)

### Step 1: Allow Cloud Access in MongoDB Atlas
1. Open **MongoDB Atlas** -> **Network Access** -> **Add IP Address**.
2. Choose **Allow Access from Anywhere (`0.0.0.0/0`)** so your cloud server can connect.

### Step 2: Deploy Backend on Render (`server/`)
1. Go to [Render](https://render.com) -> **New +** -> **Web Service** -> connect `conqurerwar/financial-report-analyzer` (or use `render.yaml` Blueprint).
2. Configure:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
3. Add Environment Variables:
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = any long random secret
   - `GROQ_API_KEY` = your Groq Cloud API key
   - `GROQ_PRIMARY_MODEL` = `qwen/qwen3.8-27b`
   - `GROQ_FAST_MODEL` = `openai/gpt-oss-20b`
   - `CLIENT_URL` = your Vercel URL (e.g. `https://your-app.vercel.app`) — you can add it right after Step 3!
4. Deploy and copy your Render URL (e.g. `https://artha-ai-api.onrender.com`). Verify `https://artha-ai-api.onrender.com/api/health`.

### Step 3: Deploy Frontend on Vercel (`client/`)
1. Go to [Vercel](https://vercel.com) -> **Add New Project** -> import `conqurerwar/financial-report-analyzer`.
2. Configure:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_URL` = your Render backend URL (e.g. `https://artha-ai-api.onrender.com`)
4. Deploy! Then copy your Vercel URL and set `CLIENT_URL` in Render to match it.
