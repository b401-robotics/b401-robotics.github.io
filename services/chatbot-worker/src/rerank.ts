import type { KnowledgeChunk, RankedCandidate } from "./vectorSearch";

const RRF_K = 60;

// Single-model waterfall for reranking keeps latency low; the heavier
// generation waterfall lives in gemini.ts.
const RERANK_MODEL_CANDIDATES = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
];

/**
 * Reciprocal Rank Fusion: score = sum(1 / (k + rank)) over every retrieval
 * method that surfaced the candidate. Cheap, deterministic, no extra API
 * calls, and typically lifts Recall@6 versus picking a single method.
 */
export function rrfRerank(
  candidates: RankedCandidate[],
  topK: number = 6,
  k: number = RRF_K
): KnowledgeChunk[] {
  const scored = candidates.map((c) => {
    let score = 0;
    if (c.embeddingRank > 0) score += 1 / (k + c.embeddingRank);
    if (c.keywordRank > 0) score += 1 / (k + c.keywordRank);
    return { chunk: c.chunk, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.chunk);
}

function preview(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : flat.slice(0, max - 1) + "…";
}

/**
 * LLM listwise rerank using Gemini. Sends the query plus the candidate pool
 * (id + title + short preview) and asks the model for a ranked list of the
 * top-K indices. Falls back to rrfRerank on any failure (parse error,
 * HTTP error, deadline exceeded). The user prompt is only ever compared to
 * previews — full chunk content is never sent to the reranker.
 */
export async function llmRerank(
  query: string,
  candidates: RankedCandidate[],
  topK: number = 6,
  apiKey?: string,
  deadlineMs?: number
): Promise<KnowledgeChunk[]> {
  const trimmedKey = apiKey?.trim();
  if (!trimmedKey || candidates.length <= topK) {
    return rrfRerank(candidates, topK);
  }

  const listing = candidates
    .map((c, i) => {
      const n = i + 1;
      return `[${n}] id=${c.chunk.id} | title=${c.chunk.title} | category=${c.chunk.category}\n${preview(c.chunk.content)}`;
    })
    .join("\n\n");

  const rerankPrompt = `You are a retrieval reranker for a robotics laboratory Q&A system. Select the ${topK} most relevant document chunks that would help answer the user's question.

User question: "${query}"

Candidate chunks:
${listing}

Respond with ONLY a JSON array of exactly ${topK} candidate indices (1-based), ordered from most relevant to least relevant. Example: [3, 7, 1, 15, 2, 9]. No prose, no code fence.`;

  for (const model of RERANK_MODEL_CANDIDATES) {
    const remaining = deadlineMs !== undefined ? deadlineMs - Date.now() : 8000;
    if (remaining <= 800) break;

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": trimmedKey,
        },
        signal: AbortSignal.timeout(Math.min(6000, remaining)),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: rerankPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 200,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errBody = (await res.text().catch(() => "")).slice(0, 200);
        console.warn(`Reranker ${model} HTTP ${res.status}: ${errBody}`);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim();
      if (!text) continue;

      let indices: number[] | null = null;
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          indices = parsed.filter((n): n is number => typeof n === "number");
        }
      } catch {
        const m = text.match(/\[[\d,\s]+\]/);
        if (m) {
          try {
            const arr = JSON.parse(m[0]);
            if (Array.isArray(arr)) {
              indices = arr.filter(
                (n: unknown): n is number => typeof n === "number"
              );
            }
          } catch {
            // ignore malformed JSON
          }
        }
      }

      if (indices && indices.length > 0) {
        const picked: KnowledgeChunk[] = [];
        const seen = new Set<number>();
        for (const idx of indices) {
          if (idx < 1 || idx > candidates.length) continue;
          if (seen.has(idx)) continue;
          seen.add(idx);
          picked.push(candidates[idx - 1]!.chunk);
          if (picked.length >= topK) break;
        }
        if (picked.length > 0) {
          if (picked.length < topK) {
            const fallback = rrfRerank(candidates, topK);
            for (const chunk of fallback) {
              if (picked.length >= topK) break;
              if (!picked.some((p) => p.id === chunk.id)) picked.push(chunk);
            }
          }
          return picked;
        }
      }
    } catch (err) {
      console.warn(`Reranker ${model} failed:`, err);
    }
  }

  // Any failure path preserves baseline retrieval quality via RRF.
  return rrfRerank(candidates, topK);
}