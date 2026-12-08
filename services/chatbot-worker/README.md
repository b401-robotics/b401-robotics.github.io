# B401 Chatbot Worker

Cloudflare Worker backend service for the B401 Robotics Laboratory AI Assistant.

- Built with [Hono](https://hono.dev/)
- 100% Free Tier on Cloudflare Workers
- Zero external vector database cost (in-memory hybrid retrieval: Gemini embeddings + TF-IDF fallback)
- RRF rerank by default (`RERANK_MODE=rrf`, `RERANK_CANDIDATES=20` → top-6); optional `llm` rerank via Gemini (6 s timeout, auto-falls back to RRF)
- Gemini Decision 1 guardrails (`gemini-decision-1`) for prompt safety — the same `GEMINI_API_KEY` drives both classification and generation
- Google AI Studio (Gemini) provider (`gemini-3.5-flash-lite`, `gemini-3.6-flash`, `gemini-3.1-flash-lite`, 10 s per model, `thinkingLevel: "minimal"` to disable extended reasoning for low latency) with **Cloudflare Workers AI** (`AI` binding) as cross-provider fallback (`@cf/meta/llama-3.1-8b-instruct` → `@cf/qwen/qwen1.5-14b-chat-awq`, 8 s per model, shared 18 s deadline)
- Rate limited to 30 requests / 60 s per IP via the `CHAT_RATE_LIMITER` binding in `wrangler.jsonc`
- Round-robin model selection (per-isolate cursor) across the Gemini pool (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.1-flash-lite`) and the Workers AI fallback pool (`@cf/meta/llama-3.1-8b-instruct` ↔ `@cf/qwen/qwen1.5-14b-chat-awq`). Each request starts the model waterfall from the next slot in the rotation so load is distributed across the per-model quotas, while waterfall fallback to the remaining models is preserved on failure
- **SSE streaming** on `POST /api/chat?stream=1` (or `Accept: text/event-stream`): deltas are emitted per token as `event: delta` frames, preceded by `event: meta` (`{ sources }`) and terminated by `event: done` (`{ model, partial? }`) or `event: error`. Gemini→Gemini waterfall runs *inside* the stream until the first token is committed; if all Gemini models fail **before** any token, the request falls back to Workers AI streaming. Once tokens have been emitted, mid-stream errors close with `done` (`partial: true`) — no seamless provider switch. Legacy buffered JSON remains the default when the query param / header is absent (backward compatible).

For full setup, local testing, and deployment instructions, see the complete guide:
👉 **[CHATBOT_SETUP.md](../../CHATBOT_SETUP.md)**

## Quick Start

```bash
# 1. Install dependencies
bun install

# 2. Configure local secrets in .dev.vars
echo "GEMINI_API_KEY=your_gemini_key_here" >> .dev.vars

# 3. Start local development server
bun run dev

# 4. Deploy to Cloudflare Workers
bunx wrangler secret put GEMINI_API_KEY
bun run deploy