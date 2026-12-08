import fs from "node:fs";
import path from "node:path";

import kbData from "../../services/chatbot-worker/src/knowledge.json";
import {
  searchRelevantChunks,
  retrieveCandidates,
  type KnowledgeChunk,
} from "../../services/chatbot-worker/src/vectorSearch";
import { rrfRerank, llmRerank } from "../../services/chatbot-worker/src/rerank";

type RerankMode = "off" | "rrf" | "llm";

interface GoldenQuery {
  id: string;
  query: string;
  relevant?: string[];
  relevantKeywords?: string[];
}

interface Metrics {
  recall: Record<number, number>;
  mrr: number;
  ndcg: Record<number, number>;
}

const KS = [1, 3, 6];
const TOP_K = 6;
const CANDIDATES = 20;

function getArg(name: string, fallback?: string): string | undefined {
  const args = process.argv.slice(2);
  const pref = `--${name}=`;
  const eq = args.find((a) => a.startsWith(pref));
  if (eq) return eq.slice(pref.length);
  const flagIdx = args.indexOf(`--${name}`);
  if (flagIdx >= 0 && flagIdx + 1 < args.length && !args[flagIdx + 1]!.startsWith("--")) {
    return args[flagIdx + 1];
  }
  return fallback;
}

function loadApiKey(): string | undefined {
  if (process.env.GEMINI_API_KEY?.trim()) return process.env.GEMINI_API_KEY.trim();
  const devVarsPath = path.join(process.cwd(), "services/chatbot-worker/.dev.vars");
  if (!fs.existsSync(devVarsPath)) return undefined;
  try {
    const content = fs.readFileSync(devVarsPath, "utf-8");
    for (const line of content.split("\n")) {
      const idx = line.indexOf("=");
      if (idx > -1 && line.slice(0, idx).trim() === "GEMINI_API_KEY") {
        return line.slice(idx + 1).trim();
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

const ALL_CHUNKS: KnowledgeChunk[] = (kbData as unknown as { chunks: KnowledgeChunk[] })
  .chunks;

function resolveRelevant(gq: GoldenQuery): Set<string> {
  if (Array.isArray(gq.relevant) && gq.relevant.length > 0) {
    return new Set(gq.relevant);
  }
  const set = new Set<string>();
  const keywords = gq.relevantKeywords ?? [];
  if (keywords.length === 0) return set;
  for (const chunk of ALL_CHUNKS) {
    const haystack = `${chunk.title} ${chunk.aliases ?? ""}`.toLowerCase();
    for (const kw of keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        set.add(chunk.id);
        break;
      }
    }
  }
  return set;
}

function recallAtK(retrieved: string[], relevant: Set<string>, k: number): number {
  if (relevant.size === 0) return 0;
  const top = retrieved.slice(0, k);
  const hits = top.filter((id) => relevant.has(id)).length;
  return hits / relevant.size;
}

function mrr(retrieved: string[], relevant: Set<string>): number {
  for (let i = 0; i < retrieved.length; i++) {
    if (relevant.has(retrieved[i]!)) return 1 / (i + 1);
  }
  return 0;
}

function ndcgAtK(retrieved: string[], relevant: Set<string>, k: number): number {
  if (relevant.size === 0) return 0;
  const top = retrieved.slice(0, k);
  let dcg = 0;
  for (let i = 0; i < top.length; i++) {
    if (relevant.has(top[i]!)) dcg += 1 / Math.log2(i + 2);
  }
  const idealN = Math.min(relevant.size, k);
  let idcg = 0;
  for (let i = 0; i < idealN; i++) idcg += 1 / Math.log2(i + 2);
  return idcg > 0 ? dcg / idcg : 0;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

async function evaluate(
  mode: RerankMode,
  golden: GoldenQuery[],
  apiKey?: string
): Promise<Metrics> {
  const recallBuckets: Record<number, number[]> = { 1: [], 3: [], 6: [] };
  const ndcgBuckets: Record<number, number[]> = { 1: [], 3: [], 6: [] };
  const mrrs: number[] = [];
  let evaluated = 0;

  for (const gq of golden) {
    const relevant = resolveRelevant(gq);
    if (relevant.size === 0) {
      console.warn(`[skip] ${gq.id}: no chunk matches its relevance labels`);
      continue;
    }
    evaluated++;

    let retrieved: KnowledgeChunk[];
    if (mode === "off") {
      retrieved = await searchRelevantChunks(gq.query, TOP_K, apiKey);
    } else {
      const candidates = await retrieveCandidates(gq.query, CANDIDATES, apiKey);
      if (mode === "rrf") {
        retrieved = rrfRerank(candidates, TOP_K);
      } else {
        retrieved = await llmRerank(gq.query, candidates, TOP_K, apiKey);
      }
    }

    const retrievedIds = retrieved.map((c) => c.id);
    for (const k of KS) {
      recallBuckets[k]!.push(recallAtK(retrievedIds, relevant, k));
      ndcgBuckets[k]!.push(ndcgAtK(retrievedIds, relevant, k));
    }
    mrrs.push(mrr(retrievedIds, relevant));
  }

  if (evaluated === 0) {
    console.error("No golden queries could be evaluated — check labels.");
  }

  return {
    recall: Object.fromEntries(KS.map((k) => [k, average(recallBuckets[k]!)])),
    mrr: average(mrrs),
    ndcg: Object.fromEntries(KS.map((k) => [k, average(ndcgBuckets[k]!)])),
  };
}

function fmt(n: number): string {
  return n.toFixed(3);
}

function printRow(mode: string, m: Metrics): void {
  console.log(
    [
      mode.padEnd(10),
      fmt(m.recall[1] ?? 0).padEnd(7),
      fmt(m.recall[3] ?? 0).padEnd(7),
      fmt(m.recall[6] ?? 0).padEnd(7),
      fmt(m.mrr).padEnd(7),
      fmt(m.ndcg[6] ?? 0).padEnd(7),
    ].join(" ")
  );
}

async function main(): Promise<void> {
  const goldenPath = getArg(
    "golden",
    path.join(process.cwd(), "tools/eval/golden-queries.json")
  )!;
  const requested = getArg("rerank") as RerankMode | undefined;
  const apiKey = loadApiKey();

  if (!fs.existsSync(goldenPath)) {
    console.error(`Golden set not found: ${goldenPath}`);
    process.exit(1);
  }
  const golden = JSON.parse(fs.readFileSync(goldenPath, "utf-8")) as GoldenQuery[];
  console.log(`Golden queries: ${golden.length} (${goldenPath})`);
  console.log(`API key: ${apiKey ? "present" : "absent (keyword-only)"}`);
  console.log("");

  let modes: RerankMode[];
  if (requested) {
    modes = [requested];
  } else if (apiKey) {
    modes = ["off", "rrf", "llm"];
  } else {
    modes = ["off", "rrf"];
  }

  console.log(
    ["mode".padEnd(10), "R@1".padEnd(7), "R@3".padEnd(7), "R@6".padEnd(7), "MRR".padEnd(7), "nDCG@6"].join(" ")
  );
  console.log("-".repeat(52));

  for (const mode of modes) {
    const m = await evaluate(mode, golden, apiKey);
    printRow(mode, m);
  }
}

main().catch((err) => {
  console.error("Evaluation failed:", err);
  process.exit(1);
});