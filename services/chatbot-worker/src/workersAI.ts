import type { KnowledgeChunk } from "./vectorSearch";
import { SYSTEM_INSTRUCTION, type StreamChunk } from "./gemini";

// Minimal structural type so we don't need to import @cloudflare/workers-types
// into this module (the binding is provided by wrangler at runtime).
// `stream: true` makes `run` return a `ReadableStream` of SSE-encoded chunks
// instead of the buffered `{ response }` object.
export interface WorkersAIBinding {
  run: (
    model: string,
    input: {
      messages: Array<{ role: string; content: string }>;
      max_tokens?: number;
      temperature?: number;
      stream?: boolean;
    }
  ) => Promise<{ response?: string } | ReadableStream<Uint8Array>>;
}

// Two small, cheap models. Llama 3.1 8B first (better instruction-following),
// Qwen as the last resort. Both fit well within the 10k Neurons/day free tier.
const FALLBACK_MODELS = [
  "@cf/meta/llama-3.1-8b-instruct",
  "@cf/qwen/qwen1.5-14b-chat-awq",
];

// Per-isolate round-robin cursor for the Workers AI fallback pool. Mirrors
// the Gemini rotation above so that, when the Gemini path fails, consecutive
// fallback calls also alternate between Llama and Qwen.
let fallbackRoundRobinCursor = 0;

function rotatedFallbackOrder(): string[] {
  const n = FALLBACK_MODELS.length;
  const start = fallbackRoundRobinCursor % n;
  fallbackRoundRobinCursor = (fallbackRoundRobinCursor + 1) % n;
  return [
    ...FALLBACK_MODELS.slice(start),
    ...FALLBACK_MODELS.slice(0, start),
  ];
}

/**
 * Cross-provider fallback used only when every Gemini model has failed
 * (rate limit, outage, or exhausted deadline). The guardrail step already ran
 * upstream in index.ts, so the prompt reaching this function has passed the
 * same screening as the Gemini path.
 */
export async function askWorkersAI(
  prompt: string,
  contextChunks: KnowledgeChunk[],
  ai: WorkersAIBinding | undefined,
  deadlineMs?: number
): Promise<{ answer: string; modelUsed: string } | null> {
  if (!ai) return null;

  const contextText = contextChunks
    .map((c, i) => `=== [SOURCE ${i + 1}: ${c.title} (${c.category})] ===\n${c.content}`)
    .join("\n\n");

  const userContent = `Lab Documentation Context:\n${contextText}\n\nUser Question:\n${prompt}`;

  for (const model of rotatedFallbackOrder()) {
    const remaining = deadlineMs !== undefined ? deadlineMs - Date.now() : 8000;
    if (remaining <= 1000) break;

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Workers AI timeout")), Math.min(8000, remaining))
      );

      const response = await Promise.race([
        ai.run(model, {
          messages: [
            { role: "system", content: SYSTEM_INSTRUCTION },
            { role: "user", content: userContent },
          ],
          max_tokens: 800,
          temperature: 0.3,
        }),
        timeoutPromise,
      ]);

      // Non-streaming call: narrow the union return type.
      const text = (response as { response?: string } | null)?.response?.trim();
      if (text) {
        return { answer: text, modelUsed: model };
      }
    } catch (err) {
      console.warn(`Workers AI ${model} failed:`, err);
    }
  }

  return null;
}

/**
 * Streaming variant of askWorkersAI using `stream: true`. Mirrors
 * askGeminiStream: commits to the first model that emits at least one token,
 * yields `{ error }` only if no model produced output.
 */
export async function* askWorkersAIStream(
  prompt: string,
  contextChunks: KnowledgeChunk[],
  ai: WorkersAIBinding | undefined,
  deadlineMs?: number
): AsyncGenerator<StreamChunk, void, unknown> {
  if (!ai) {
    yield { error: "Workers AI binding not configured" };
    return;
  }

  const contextText = contextChunks
    .map((c, i) => `=== [SOURCE ${i + 1}: ${c.title} (${c.category})] ===\n${c.content}`)
    .join("\n\n");

  const userContent = `Lab Documentation Context:\n${contextText}\n\nUser Question:\n${prompt}`;

  let lastError = "All Workers AI models failed.";

  for (const model of rotatedFallbackOrder()) {
    const remaining = deadlineMs !== undefined ? deadlineMs - Date.now() : 8000;
    if (remaining <= 1000) break;

    try {
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Workers AI timeout")),
          Math.min(8000, remaining)
        )
      );

      const response = await Promise.race([
        ai.run(model, {
          messages: [
            { role: "system", content: SYSTEM_INSTRUCTION },
            { role: "user", content: userContent },
          ],
          max_tokens: 800,
          temperature: 0.3,
          stream: true,
        }),
        timeoutPromise,
      ]);

      // Some Workers AI providers may ignore `stream: true` and return the
      // whole object. Handle gracefully by yielding it as a single chunk.
      const isReadableStream =
        response != null &&
        typeof response === "object" &&
        typeof (response as ReadableStream<Uint8Array>).getReader === "function";

      if (!isReadableStream) {
        const text = (response as { response?: string } | null)?.response?.trim();
        if (text) {
          yield { delta: text, model };
          yield { done: true, model };
          return;
        }
        lastError = `Non-stream response on ${model}`;
        continue;
      }

      const reader = (response as ReadableStream<Uint8Array>).getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let sawAnyToken = false;
      let rawBytes = 0;
      let rawSample = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          rawBytes += chunk.length;
          if (rawSample.length < 500) {
            rawSample += chunk.slice(0, 500 - rawSample.length);
          }
          buffer += chunk;

          // Accept both LF and CRLF SSE separators (same rationale as
          // the Gemini parser — some upstreams emit CRLF).
          while (true) {
            const crlfIdx = buffer.indexOf("\r\n\r\n");
            const lfIdx = buffer.indexOf("\n\n");
            if (crlfIdx === -1 && lfIdx === -1) break;
            const useCrlf = crlfIdx !== -1 && (lfIdx === -1 || crlfIdx < lfIdx);
            const sepIdx = useCrlf ? crlfIdx : lfIdx;
            const sepLen = useCrlf ? 4 : 2;
            const block = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + sepLen);

            for (const line of block.split(/\r?\n/)) {
              if (!line.startsWith("data:")) continue;
              const payload = line.slice(5).trim();
              if (!payload) continue;
              try {
                const json = JSON.parse(payload) as { response?: string };
                if (json.response) {
                  sawAnyToken = true;
                  yield { delta: json.response, model };
                }
              } catch {
                // ignore unparseable chunks
              }
            }
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`Workers AI stream ${model} mid-stream error:`, msg);
        lastError = msg;
      } finally {
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
      }

      if (sawAnyToken) {
        yield { done: true, model };
        return;
      }
      const snippet = rawSample.slice(0, 300).replace(/\s+/g, " ");
      console.warn(
        `Workers AI stream ${model}: 0 tokens after ${rawBytes} bytes. Sample: ${snippet}`
      );
      lastError = `Empty stream on ${model}`;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Workers AI stream ${model} failed:`, msg);
      lastError = msg;
    }
  }

  yield { error: lastError };
}