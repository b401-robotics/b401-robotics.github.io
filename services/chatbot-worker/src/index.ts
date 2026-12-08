import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { validateWithGeminiGuardrails } from "./guardrails";
import {
  searchRelevantChunks,
  retrieveCandidates,
  type KnowledgeChunk,
} from "./vectorSearch";
import { rrfRerank, llmRerank } from "./rerank";
import { askGemini, askGeminiStream } from "./gemini";
import { askWorkersAI, askWorkersAIStream, type WorkersAIBinding } from "./workersAI";

type Bindings = {
  GEMINI_API_KEY?: string;
  MAX_PROMPT_LENGTH?: string;
  CHAT_RATE_LIMITER?: RateLimit;
  RERANK_MODE?: string;
  RERANK_CANDIDATES?: string;
  AI?: WorkersAIBinding;
};

const app = new Hono<{ Bindings: Bindings }>();

// Enable CORS - restrict to lab domain and local dev ports
function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  if (origin === "https://b401-robotics.github.io") return true;
  try {
    const url = new URL(origin);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(
  "*",
  cors({
    origin: (origin) => (isAllowedOrigin(origin) ? origin : ""),
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/", (c) => {
  return c.json({
    service: "B401 Robotics Laboratory Chatbot Service",
    status: "online",
  });
});

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

app.post("/api/chat", async (c) => {
  try {
    if (c.env?.CHAT_RATE_LIMITER) {
      const ip =
        c.req.header("CF-Connecting-IP") ||
        c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ||
        "unknown";
      const { success } = await c.env.CHAT_RATE_LIMITER.limit({ key: ip });
      console.log("RL_DEBUG", {
        success,
        ip,
        colo: c.req.raw.cf?.colo,
        ray: c.req.header("CF-Ray"),
      });
      if (!success) {
        return c.json(
          { error: "Too many requests. Please wait a minute and try again." },
          429
        );
      }
    }

    const body = await c.req.json().catch(() => null);
    if (!body || typeof body.prompt !== "string") {
      return c.json(
        { error: "Invalid request payload. Please provide a 'prompt' string." },
        400
      );
    }

    const prompt = body.prompt.trim();
    const maxLen = Number(c.env?.MAX_PROMPT_LENGTH) || 500;

    if (!prompt) {
      return c.json({ error: "Prompt cannot be empty." }, 400);
    }

    if (prompt.length > maxLen) {
      return c.json(
        { error: `Prompt length exceeds maximum allowed limit of ${maxLen} characters.` },
        400
      );
    }

    // 1. Guardrail inspection (TypeSafe Jev + Local heuristics)
    const guardrail = await validateWithGeminiGuardrails(prompt, c.env?.GEMINI_API_KEY, maxLen);
    if (!guardrail.passed) {
      if (guardrail.unavailable) {
        return c.json(
          { error: guardrail.reason || "Service temporarily unavailable." },
          503
        );
      }
      return c.json({
        answer:
          guardrail.reason || "Please only ask topics related to this Laboratory.",
        flagged: true,
        sources: [],
      });
    }

    // 2. Retrieval + Reranking
    const rerankMode = (c.env?.RERANK_MODE || "rrf").toLowerCase();
    const candidateCount = Math.max(
      6,
      Math.min(50, Number(c.env?.RERANK_CANDIDATES) || 20)
    );
    const deadlineMs = Date.now() + 18000;

    let relevantChunks: KnowledgeChunk[];
    if (rerankMode === "off") {
      // Legacy path: single-method retrieval (embedding if available, else keyword)
      relevantChunks = await searchRelevantChunks(prompt, 6, c.env?.GEMINI_API_KEY);
    } else {
      const candidates = await retrieveCandidates(
        prompt,
        candidateCount,
        c.env?.GEMINI_API_KEY
      );
      if (rerankMode === "llm") {
        relevantChunks = await llmRerank(
          prompt,
          candidates,
          6,
          c.env?.GEMINI_API_KEY,
          deadlineMs
        );
      } else {
        relevantChunks = rrfRerank(candidates, 6);
      }
    }

    const sourcesPayload = relevantChunks.map((chunk) => ({
      id: chunk.id,
      title: chunk.title,
      category: chunk.category,
    }));

    // 3a. Streaming path — SSE (opt-in via ?stream=1 or Accept: text/event-stream).
    const wantsStream =
      c.req.query("stream") === "1" ||
      (c.req.header("Accept") || "").includes("text/event-stream");

    if (wantsStream) {
      c.header("Cache-Control", "no-cache, no-transform");
      c.header("X-Accel-Buffering", "no");

      return streamSSE(c, async (stream) => {
        let modelUsed = "unknown";
        let committed = false;

        try {
          await stream.writeSSE({
            event: "meta",
            data: JSON.stringify({ sources: sourcesPayload }),
          });

          // Phase 1: Gemini streaming (round-robin model rotation preserved).
          for await (const chunk of askGeminiStream(
            prompt,
            relevantChunks,
            c.env?.GEMINI_API_KEY,
            deadlineMs
          )) {
            if (chunk.delta) {
              committed = true;
              modelUsed = chunk.model || modelUsed;
              await stream.writeSSE({
                event: "delta",
                data: JSON.stringify({ text: chunk.delta }),
              });
            }
            if (chunk.done) {
              await stream.writeSSE({
                event: "done",
                data: JSON.stringify({ model: modelUsed }),
              });
              return;
            }
            if (chunk.error) break;
          }

          // Phase 2: Workers AI streaming — only if Gemini produced nothing.
          // Once a token was emitted, we cannot switch providers seamlessly.
          if (!committed) {
            for await (const chunk of askWorkersAIStream(
              prompt,
              relevantChunks,
              c.env?.AI,
              deadlineMs
            )) {
              if (chunk.delta) {
                committed = true;
                modelUsed = chunk.model || modelUsed;
                await stream.writeSSE({
                  event: "delta",
                  data: JSON.stringify({ text: chunk.delta }),
                });
              }
              if (chunk.done) {
                await stream.writeSSE({
                  event: "done",
                  data: JSON.stringify({ model: modelUsed }),
                });
                return;
              }
              if (chunk.error) break;
            }
          }

          // Phase 3: Buffered safety net — if both streaming providers
          // produced zero tokens, fall back to the non-streaming path and
          // emit the entire answer as a single delta. This guarantees SSE
          // callers always get an answer while the buffered path still
          // works, even if an upstream changes its stream wire format.
          if (!committed) {
            const buffered =
              (await askGemini(
                prompt,
                relevantChunks,
                c.env?.GEMINI_API_KEY,
                deadlineMs
              )) ||
              (await askWorkersAI(
                prompt,
                relevantChunks,
                c.env?.AI,
                deadlineMs
              ));
            if (buffered) {
              committed = true;
              modelUsed = buffered.modelUsed;
              await stream.writeSSE({
                event: "delta",
                data: JSON.stringify({ text: buffered.answer }),
              });
              await stream.writeSSE({
                event: "done",
                data: JSON.stringify({ model: modelUsed }),
              });
              return;
            }
          }

          // Phase 4: Give up.
          if (committed) {
            await stream.writeSSE({
              event: "done",
              data: JSON.stringify({ model: modelUsed, partial: true }),
            });
          } else {
            await stream.writeSSE({
              event: "error",
              data: JSON.stringify({
                message:
                  "All AI services are temporarily busy. Please try again in a few moments.",
              }),
            });
          }
        } catch (streamErr) {
          const msg =
            streamErr instanceof Error ? streamErr.message : "Stream error";
          console.error("SSE stream error:", streamErr);
          try {
            await stream.writeSSE({
              event: "error",
              data: JSON.stringify({ message: msg }),
            });
          } catch {
            // client already disconnected
          }
        }
      });
    }

    // 3b. Legacy buffered JSON path (backward compatibility).
    let result = await askGemini(prompt, relevantChunks, c.env?.GEMINI_API_KEY, deadlineMs);

    if (!result) {
      result = await askWorkersAI(prompt, relevantChunks, c.env?.AI, deadlineMs);
    }

    if (!result) {
      result = {
        answer:
          "All AI services are temporarily busy. Please try again in a few moments.",
        modelUsed: "service-fallback",
      };
    }

    return c.json({
      answer: result.answer,
      model: result.modelUsed,
      sources: sourcesPayload,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal Server Error";
    console.error("Chatbot worker error:", err);
    return c.json({ error: message }, 500);
  }
});

export default app;