import type { KnowledgeChunk } from "./vectorSearch";
import { SYSTEM_INSTRUCTION } from "./gemini";

// Minimal structural type so we don't need to import @cloudflare/workers-types
// into this module (the binding is provided by wrangler at runtime).
export interface WorkersAIBinding {
  run: (
    model: string,
    input: {
      messages: Array<{ role: string; content: string }>;
      max_tokens?: number;
      temperature?: number;
    }
  ) => Promise<{ response?: string }>;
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

      const text = response?.response?.trim();
      if (text) {
        return { answer: text, modelUsed: model };
      }
    } catch (err) {
      console.warn(`Workers AI ${model} failed:`, err);
    }
  }

  return null;
}