# B401 Lab Chatbot — API & Backend Setup Guide

This guide explains how to configure, run locally, and deploy the B401 Laboratory internal Q&A Chatbot backend on **Cloudflare Workers** (100% Free Tier, zero maintenance cost).

---

## 1. Prerequisites & API Keys

### 1.1 Google AI Studio API Key (Primary Provider)

1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Sign in with your Google account.
3. Click **"Get API key"** and create a key (Free Tier).
4. Save this key as `GEMINI_API_KEY`.
   > The backend prioritizes Google Gemini models (`gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.6-flash` → `gemini-3.1-flash-lite`) within a shared 18-second deadline. If all Gemini models are unavailable or rate-limited, the worker falls back to **Cloudflare Workers AI** (binding `AI`) as a cross-provider fallback before returning a polite temporary-busy message. Workers AI requires no extra API key — the binding is declared in `wrangler.jsonc` under `"ai": { "binding": "AI" }`.

### 1.2 Guardrails via Gemini Decision 1 (Included with `GEMINI_API_KEY`)

No additional API key is required. The worker screens every prompt through Google's **`gemini-decision-1`** — a non-generative closed-set classifier (0 output tokens) — using the same `GEMINI_API_KEY` already configured for generation. Three `noul` questions are evaluated in one call: `is_injection`, `is_related`, and `is_polite`.

   > _Note:_ If `GEMINI_API_KEY` is omitted, the worker falls back to the built-in local heuristic regex filters only. Free-tier limits for `gemini-decision-1`: **200 RPM / 50,000 TPM / 10,000 RPD** — roughly 20× the previous TypeSafe Jev quota.

---

## 2. Knowledge Base Generation

The knowledge base extracts all lab contents from `src/contents/` into granular per-item chunks (theses, projects, achievements, facilities, people, practicums, research areas).

To refresh or regenerate the knowledge base whenever you update website contents:

```bash
bun run sync:knowledge
```

This outputs:

- Clean per-item knowledge chunks in `services/chatbot-worker/src/knowledge.json`
- Content Editor (`bun run tools/content-editor`) also calls this automatically whenever a section is saved.

---

## 3. Local Development & Testing

You can run the backend worker locally on your machine without deploying:

### 3.1 Install Dependencies

```bash
cd services/chatbot-worker
bun install
```

### 3.2 Configure Local Environment Variables

Create a file named `services/chatbot-worker/.dev.vars` (this file is ignored by git):

```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 3.3 Start the Worker Local Server

```bash
bun run dev
```

The worker starts at `http://127.0.0.1:8787`.

### 3.4 Test with `curl`

```bash
curl -X POST http://127.0.0.1:8787/api/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What research areas does B401 lab focus on?"}'
```

Expected JSON response:

```json
{
  "answer": "B401 Laboratory focuses on Autonomous Systems & Robotics, Embedded Systems & IoT, and Intelligent Systems...",
  "model": "gemini-3.5-flash-lite",
  "sources": [
    {
      "id": "research-areas",
      "title": "Research Focus & Areas of Expertise",
      "category": "Research"
    }
  ]
}
```

---

## 4. Deploying to Cloudflare Workers (Free Tier)

Cloudflare Workers provides 100,000 requests per day for free with a hard daily quota cutoff (it will never charge your credit card).

### 4.1 Login to Cloudflare

From `services/chatbot-worker`:

```bash
bunx wrangler login
```

A browser window will open to authorize the Wrangler CLI with your Cloudflare account.

### 4.2 Set Production Secrets

Store your API keys encrypted in Cloudflare's secret manager:

```bash
bunx wrangler secret put GEMINI_API_KEY
# Paste your Gemini API key when prompted.
# This single key powers both gemini-3.x generation
# and the gemini-decision-1 guardrail classifier.
```

### 4.3 Deploy

Whenever lab content is modified, always regenerate the knowledge base first so the deployed worker bundles the latest chunks:

```bash
# 1. Regenerate knowledge chunks from src/contents/
bun run sync:knowledge

# 2. Commit updated knowledge
git add services/chatbot-worker/src/knowledge.json
git commit -m "sync chatbot knowledge base"

# 3. Deploy worker to Cloudflare
cd services/chatbot-worker
bunx wrangler deploy
```

Upon successful deployment, Wrangler will print your public worker URL:

```text
Uploaded b401-chatbot (1.80 sec)
Deployed b401-chatbot triggers (0.35 sec)
  https://b401-chatbot.<your-subdomain>.workers.dev
```

---

## 5. Connecting the Website Frontend

In the project root (`/`), configure the environment variable to connect the frontend to your deployed worker:

### 5.1 Create `.env.local` in project root:

```env
VITE_CHATBOT_API_URL=https://b401-chatbot.<your-subdomain>.workers.dev/api/chat
```

_(During local development, you can point it to `http://127.0.0.1:8787/api/chat`)_

### 5.2 Build the Frontend

```bash
bun run build
```

The Chatbot component on the Home tab will automatically send requests to your configured endpoint.

---

## 6. Architecture & Safety Summary

```
User Question (Max 500 chars)
  │
  ▼
[ChatbotSection.tsx] (Home Tab UI)
  │ POST /api/chat
  ▼
[Cloudflare Worker] (services/chatbot-worker)
  │
  ├─► 0. Rate Limiter: 15 requests / 60s per IP (CHAT_RATE_LIMITER binding)
  │
  ├─► 1. Guardrails Check: Local regex screen + Gemini Decision 1
  │      (`gemini-decision-1`: is_injection, is_related, is_polite)
  │      (Rejects malicious or off-topic prompts, and prompts > 500 chars)
  │
  ├─► 2. Hybrid Retrieval + Rerank  (RERANK_MODE, default `rrf`)
  │      Retrieve RERANK_CANDIDATES (default 20) candidates via:
  │        - Primary:  Gemini embedding (gemini-embedding-2) + in-memory flat cosine scan
  │        - Fallback: TF-IDF keyword search + bilingual aliases + typo tolerance
  │      Then rerank down to top-6 via:
  │        - `rrf`  : Reciprocal Rank Fusion (default)
  │        - `llm`  : LLM-based rerank via Gemini (rerank.ts → llmRerank)
  │        - `off`  : skip rerank (legacy single-method path, top-6)
  │
  └─► 3. LLM Generation (cross-provider fallback, 18s shared deadline)
         Primary:  Google Gemini model waterfall
                   3.5-flash-lite -> flash-lite-latest -> 3.6-flash -> 3.1-flash-lite
         Fallback: Cloudflare Workers AI (`AI` binding) via askWorkersAI
                   Model waterfall: @cf/meta/llama-3.1-8b-instruct -> @cf/qwen/qwen1.5-14b-chat-awq
                   (8s per model, shares the same 18s deadline)
         Last:     Static temporary-busy notice (model: "service-fallback")

### 6.1 Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service info (`{service, status}`) |
| `GET` | `/health` | Health probe (`{"status":"ok"}`) |
| `POST` | `/api/chat` | Main chatbot endpoint (JSON `{prompt}`) |

### 6.2 Access Control & Limits

- **Rerank tunables (from `wrangler.jsonc`):** `RERANK_MODE` accepts `rrf` (default), `llm`, or `off`. `RERANK_CANDIDATES` (default `20`) is clamped to the range 6–50 by `index.ts:123-126`. `llm` mode uses `rerank.ts → llmRerank` with a 6 s per-request timeout and automatically falls back to `rrfRerank` on any failure.
- **Workers AI fallback:** implemented in `workersAI.ts` with model waterfall `@cf/meta/llama-3.1-8b-instruct` → `@cf/qwen/qwen1.5-14b-chat-awq`, 8 s per model, sharing the same 18 s deadline as Gemini.
- **CORS allowlist:** only `https://b401-robotics.github.io` plus `localhost` / `127.0.0.1` origins are permitted (see `index.ts`).
- **Rate limiting:** the `CHAT_RATE_LIMITER` binding in `wrangler.jsonc` limits each IP to **15 requests per 60 seconds**; excess requests receive HTTP `429`.
- **Prompt size:** prompts longer than `MAX_PROMPT_LENGTH` (default `500`, set in `wrangler.jsonc` `vars`) are rejected with HTTP `400`.
```
