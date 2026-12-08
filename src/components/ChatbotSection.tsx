import { useEffect, useState, type ReactNode } from "react";

interface ChatSource {
  id: string;
  title: string;
  category: string;
}

interface ChatResponse {
  answer: string;
  sources?: ChatSource[];
  model?: string;
  flagged?: boolean;
  error?: string;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>)"]+|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Markdown Link: [label](url) — allow only safe http(s) and mailto schemes
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, url] = linkMatch;
      const safeUrl = url?.trim();
      if (!safeUrl || !/^(https?:\/\/|mailto:)/i.test(safeUrl)) {
        return <span key={idx}>{label}</span>;
      }
      return (
        <a
          key={idx}
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="fg underline decoration-zinc-400 hover:decoration-zinc-900 dark:hover:decoration-zinc-100 font-medium break-all focus-ring"
        >
          {label}
        </a>
      );
    }

    // Direct URL Link: https://... or http://...
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="fg underline decoration-zinc-400 hover:decoration-zinc-900 dark:hover:decoration-zinc-100 font-medium break-all focus-ring"
        >
          {part}
        </a>
      );
    }

    // Bold + Italic: ***text***
    if (part.startsWith("***") && part.endsWith("***") && part.length >= 6) {
      return (
        <strong key={idx} className="font-semibold italic fg">
          {part.slice(3, -3)}
        </strong>
      );
    }

    // Bold: **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold fg">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic: *text*
    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      return (
        <em key={idx} className="italic text-zinc-800 dark:text-zinc-200">
          {part.slice(1, -1)}
        </em>
      );
    }

    // Inline Code: `code`
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-none bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono text-[0.88em] border border-zinc-200 dark:border-zinc-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: ReactNode[] = [];

  let currentList: { ordered: boolean; items: ReactNode[] } | null = null;

  function flushList() {
    if (currentList) {
      const { ordered, items } = currentList;
      const ListTag = ordered ? "ol" : "ul";
      elements.push(
        <ListTag
          key={`list-${elements.length}`}
          className={`space-y-1.5 pl-5 my-2 ${
            ordered
              ? "list-decimal marker:text-zinc-500 dark:marker:text-zinc-400"
              : "list-disc marker:text-zinc-500 dark:marker:text-zinc-400"
          }`}
        >
          {items.map((item, i) => (
            <li key={i} className="pl-1">
              {item}
            </li>
          ))}
        </ListTag>
      );
      currentList = null;
    }
  }

  function parseTableCells(rowText: string): string[] {
    const trimmed = rowText.trim().replace(/^\||\|$/g, "");
    return trimmed.split("|").map((c) => c.trim());
  }

  function isTableDelimiter(rowText: string): boolean {
    const trimmed = rowText.trim();
    if (!trimmed.includes("-")) return false;
    return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(trimmed);
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    // Markdown Table: Detect lines starting with '|'
    if (trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2) {
      flushList();

      const tableRows: string[] = [];
      let j = i;
      while (j < lines.length) {
        const lineJ = (lines[j] ?? "").trim();
        if (lineJ.startsWith("|") && lineJ.endsWith("|") && lineJ.length > 2) {
          tableRows.push(lineJ);
          j++;
        } else if (!lineJ && j + 1 < lines.length && (lines[j + 1] ?? "").trim().startsWith("|")) {
          j++;
        } else {
          break;
        }
      }

      if (tableRows.length >= 2 && isTableDelimiter(tableRows[1]!)) {
        const headerCells = parseTableCells(tableRows[0]!);
        const bodyRows = tableRows.slice(2).filter((r) => !isTableDelimiter(r));

        elements.push(
          <div
            key={`table-${i}`}
            className="my-3 overflow-x-auto border border-hairline bg-zinc-50/50 dark:bg-white/[0.02]"
          >
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-zinc-100/80 dark:bg-white/5">
                  {headerCells.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="px-3.5 py-2.5 font-semibold fg tracking-tight"
                    >
                      {renderInlineMarkdown(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-white/10">
                {bodyRows.map((row, rIdx) => {
                  const cells = parseTableCells(row);
                  return (
                    <tr
                      key={rIdx}
                      className="transition-colors hover:bg-zinc-100/50 dark:hover:bg-white/[0.04]"
                    >
                      {cells.map((c, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-3.5 py-2.5 text-zinc-800 dark:text-zinc-200 align-top"
                        >
                          {renderInlineMarkdown(c)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );

        i = j - 1;
        continue;
      }
    }

    // Header 1-4: # Heading
    const headerMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headerMatch) {
      flushList();
      const level = headerMatch[1]!.length;
      const text = headerMatch[2]!;
      const inline = renderInlineMarkdown(text);
      if (level === 1) {
        elements.push(
          <h3 key={i} className="text-lg font-bold fg mt-4 mb-2">
            {inline}
          </h3>
        );
      } else if (level === 2) {
        elements.push(
          <h4 key={i} className="text-base font-semibold fg mt-3 mb-1.5">
            {inline}
          </h4>
        );
      } else {
        elements.push(
          <h5 key={i} className="text-sm font-semibold fg mt-2 mb-1">
            {inline}
          </h5>
        );
      }
      continue;
    }

    // Unordered List: * or -
    const bulletMatch = rawLine.match(/^(\s*)([-*])\s+(.+)$/);
    if (bulletMatch) {
      const text = bulletMatch[3]!;
      const inline = renderInlineMarkdown(text);
      if (!currentList || currentList.ordered) {
        flushList();
        currentList = { ordered: false, items: [inline] };
      } else {
        currentList.items.push(inline);
      }
      continue;
    }

    // Ordered List: 1. or 2.
    const orderedMatch = rawLine.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (orderedMatch) {
      const text = orderedMatch[3]!;
      const inline = renderInlineMarkdown(text);
      if (!currentList || !currentList.ordered) {
        flushList();
        currentList = { ordered: true, items: [inline] };
      } else {
        currentList.items.push(inline);
      }
      continue;
    }

    // Regular Paragraph
    flushList();
    elements.push(
      <p key={i} className="text-zinc-800 dark:text-zinc-200">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-2">{elements}</div>;
}

const SUGGESTED_QUESTIONS = [
  "What research areas does B401 focus on?",
  "What equipment is available in TW2-901?",
  "Who are the lecturers and supervisors?",
  "What practicum courses are offered?",
];

declare const __CHATBOT_API_URL__: string | undefined;

const CHATBOT_API_URL =
  (typeof __CHATBOT_API_URL__ !== "undefined" && __CHATBOT_API_URL__) ||
  (typeof process !== "undefined" && process.env?.VITE_CHATBOT_API_URL) ||
  "/api/chat";

const CACHE_PREFIX = "b401-chat:";
const CACHE_TTL_MS = 60 * 60 * 1000;
const RATE_LIMIT_COOLDOWN_MS = 60_000;
const RATE_LIMIT_RETRY_DELAY_MS = 3_000;

function readCache(question: string): ChatResponse | null {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + question);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: ChatResponse; ts: number };
    if (Date.now() - parsed.ts > CACHE_TTL_MS) {
      sessionStorage.removeItem(CACHE_PREFIX + question);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(question: string, data: ChatResponse): void {
  try {
    sessionStorage.setItem(
      CACHE_PREFIX + question,
      JSON.stringify({ data, ts: Date.now() }),
    );
  } catch {
    // Storage quota exceeded or unavailable — cache is best-effort.
  }
}

interface SseHandlers {
  onMeta?: (data: { sources?: ChatSource[]; model?: string }) => void;
  onDelta?: (text: string) => void;
  onDone?: (data: { model?: string; partial?: boolean }) => void;
  onError?: (message: string) => void;
}

/**
 * Parse a `text/event-stream` response body into dispatched events.
 * Blocks are separated by blank lines; each block has `event:` + `data:` lines
 * whose `data:` payloads are concatenated per the SSE spec and then JSON-parsed.
 */
async function consumeSseStream(
  res: Response,
  handlers: SseHandlers,
): Promise<void> {
  if (!res.body) {
    throw new Error("Streaming response has no body");
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sepIdx: number;
      while ((sepIdx = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, sepIdx);
        buffer = buffer.slice(sepIdx + 2);

        let eventName = "";
        const dataLines: string[] = [];
        for (const line of block.split("\n")) {
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trimStart());
          }
        }
        if (!eventName || dataLines.length === 0) continue;

        let data: Record<string, unknown>;
        try {
          data = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
        } catch {
          continue;
        }

        if (eventName === "meta") {
          handlers.onMeta?.(data as { sources?: ChatSource[]; model?: string });
        } else if (eventName === "delta") {
          const text = typeof data.text === "string" ? data.text : "";
          if (text) handlers.onDelta?.(text);
        } else if (eventName === "done") {
          handlers.onDone?.(data as { model?: string; partial?: boolean });
        } else if (eventName === "error") {
          const message =
            typeof data.message === "string" ? data.message : "Stream error";
          handlers.onError?.(message);
        }
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // reader may already be released
    }
  }
}

function streamUrl(): string {
  const separator = CHATBOT_API_URL.includes("?") ? "&" : "?";
  return `${CHATBOT_API_URL}${separator}stream=1`;
}

export function ChatbotSection() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [result, setResult] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [usedFallback, setUsedFallback] = useState(false);
  const [, setTick] = useState(0);

  const isCoolingDown = cooldownUntil > Date.now();
  const remainingCooldownSec = Math.max(
    0,
    Math.ceil((cooldownUntil - Date.now()) / 1000),
  );

  useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    const id = setInterval(() => {
      setTick((t) => t + 1);
      if (Date.now() >= cooldownUntil) {
        setCooldownUntil(0);
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownUntil]);

  const characterCount = prompt.length;
  const isOverLimit = characterCount > 500;
  const canSubmit =
    prompt.trim().length > 0 &&
    !isOverLimit &&
    !loading &&
    !isCoolingDown;

  async function handleSubmit(questionToAsk?: string) {
    const question = (questionToAsk ?? prompt).trim();
    if (!question || question.length > 500 || loading) return;

    if (Date.now() < cooldownUntil) {
      setError(
        `Too many requests. Please wait ${Math.ceil(
          (cooldownUntil - Date.now()) / 1000,
        )} seconds before asking again.`,
      );
      return;
    }

    const cached = readCache(question);
    if (cached) {
      setLastQuestion(question);
      setResult(cached);
      setError(null);
      setUsedFallback(false);
      if (!questionToAsk) setPrompt("");
      return;
    }

    setLoading(true);
    setError(null);
    setLastQuestion(question);
    setResult(null);
    setUsedFallback(false);

    const attempt = () =>
      fetch(streamUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ prompt: question }),
      });

    try {
      let res = await attempt();

      // A short-lived 429 often clears once the partial window passes.
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, RATE_LIMIT_RETRY_DELAY_MS));
        res = await attempt();
      }

      if (res.status === 429) {
        setCooldownUntil(Date.now() + RATE_LIMIT_COOLDOWN_MS);
        setUsedFallback(true);
        setError(
          "The assistant is temporarily busy (rate limit). You can try again shortly, or explore the lab pages below.",
        );
        return;
      }

      const contentType = (res.headers.get("content-type") || "").toLowerCase();

      // Legacy JSON path — guardrail refusals, validation errors, or any
      // response that isn't SSE (backward-compatible fallback).
      if (!contentType.includes("text/event-stream")) {
        const data = (await res.json().catch(() => null)) as ChatResponse | null;

        if (!res.ok) {
          throw new Error(
            data?.error || `Server responded with status ${res.status}`,
          );
        }

        if (!data || typeof data.answer !== "string") {
          throw new Error(
            "Received an invalid response from the assistant service.",
          );
        }

        setResult(data);
        // Cache only genuine answers; flagged guardrail notices are cheap to recompute.
        if (!data.flagged) writeCache(question, data);
        if (!questionToAsk) setPrompt("");
        return;
      }

      // SSE streaming path — render incremental deltas as they arrive.
      let accumulated = "";
      let currentSources: ChatSource[] | undefined;
      let currentModel: string | undefined;
      let gotDone = false;
      let streamError: string | null = null;

      await consumeSseStream(res, {
        onMeta: (meta) => {
          if (meta.sources) currentSources = meta.sources;
          if (meta.model) currentModel = meta.model;
        },
        onDelta: (text) => {
          accumulated += text;
          setResult({
            answer: accumulated,
            sources: currentSources,
            model: currentModel,
          });
        },
        onDone: (done) => {
          gotDone = true;
          if (done.model) currentModel = done.model;
          const finalResult: ChatResponse = {
            answer: accumulated,
            sources: currentSources,
            model: currentModel,
          };
          setResult(finalResult);
          if (!done.partial && accumulated) {
            writeCache(question, finalResult);
          }
        },
        onError: (msg) => {
          streamError = msg;
        },
      });

      if (streamError) {
        throw new Error(streamError);
      }

      if (!gotDone) {
        if (accumulated) {
          setResult({
            answer: accumulated,
            sources: currentSources,
            model: currentModel,
          });
        } else {
          throw new Error(
            "Stream ended before the assistant produced a response.",
          );
        }
      }

      if (!questionToAsk) {
        setPrompt("");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to reach the assistant service. Please verify your connection.";
      setError(msg);
      // Preserve any partial answer already rendered; clear the empty shell otherwise.
      setResult((prev) => (prev && prev.answer ? prev : null));
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      // Block submission if composing via IME or if keyCode is 229
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return;
      }
      if (canSubmit) {
        void handleSubmit();
      }
    }
  }

  return (
    <section id="chatbot" className="section-padding relative border-t border-hairline">
      <div className="max-w-4xl w-full mx-auto px-4">
        {/* Header */}
        <header className="mb-10 flex flex-col gap-4 border-b border-hairline pb-8 animate-fade-in md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="section-heading text-4xl md:text-6xl">
              Ask About B401 Robotics Lab
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed fg-muted md:text-base">
            Get instant answers about our research, facilities, equipment, team, and practicum courses.
          </p>
        </header>

        {/* Suggestion Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
          <span className="text-xs fg-muted mr-1">Suggestions:</span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setPrompt(q);
                void handleSubmit(q);
              }}
              disabled={loading}
              className="border border-zinc-300 px-3.5 py-2 min-h-[44px] flex items-center text-left text-xs text-zinc-700 transition-colors hover:border-zinc-900 hover:text-zinc-900 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-100 dark:hover:text-zinc-100 focus-ring"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Prompt Input Box */}
        <div className="mb-8 surface border-zinc-300 dark:border-white/15 p-4">
          <textarea
            id="chatbot-prompt-input"
            aria-label="Ask a question about B401 Robotics Laboratory"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about B401 Laboratory (e.g., What research projects are underway?)..."
            rows={3}
            maxLength={600}
            disabled={loading || isCoolingDown}
            className="w-full resize-none bg-transparent fg placeholder-zinc-600 dark:placeholder-zinc-400 text-sm md:text-base focus-ring"
          />

          <div className="flex items-center justify-between pt-3 border-t border-hairline">
            <span
              className={`text-xs tabular-nums ${
                isOverLimit
                  ? "text-danger font-bold"
                  : "fg-meta"
              }`}
            >
              {characterCount}/500 chars
            </span>

            <div className="flex items-center gap-2">
              {prompt && (
                <button
                  type="button"
                  onClick={() => setPrompt("")}
                  className="px-3 py-2 min-h-[44px] flex items-center text-xs fg-muted hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors focus-ring"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!canSubmit}
                aria-busy={loading}
                className="inline-flex items-center justify-center gap-2 border border-zinc-900 bg-zinc-900 px-5 py-2.5 min-h-[44px] font-mono text-xs uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 focus-ring"
              >
                {loading ? (
                  <>
                    <svg
                      aria-hidden="true"
                      className="animate-spin h-4 w-4 text-current"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z"
                      />
                    </svg>
                    <span>Searching...</span>
                  </>
                ) : isCoolingDown ? (
                  <span className="tabular-nums">
                    Wait {remainingCooldownSec}s
                  </span>
                ) : (
                  <>
                    <span>Ask Bot</span>
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div role="alert" className="surface-danger p-4 text-sm mb-6 flex items-start justify-between">
            <div>
              <p className="font-semibold mb-1">Could not complete request</p>
              <p>{error}</p>
              {usedFallback && (
                <p className="mt-2">
                  Meanwhile, you can browse{" "}
                  <a
                    href="/equipment"
                    className="underline font-medium focus-ring"
                  >
                    lab equipment
                  </a>
                  ,{" "}
                  <a
                    href="/practicums"
                    className="underline font-medium focus-ring"
                  >
                    practicums
                  </a>
                  , or{" "}
                  <a
                    href="/members"
                    className="underline font-medium focus-ring"
                  >
                    lab members
                  </a>
                  .
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-danger hover:opacity-80 text-xs ml-4 min-h-[44px] min-w-[44px] inline-flex items-center justify-center -mr-2 focus-ring"
              aria-label="Dismiss error"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Current Q&A Result */}
        <div aria-live="polite" aria-atomic="false">
          {result && (
            <div className="surface p-6">
              {lastQuestion && (
                <div className="mb-4 pb-4 border-b border-hairline">
                  <span className="kicker block mb-1">
                    Question
                  </span>
                  <p className="fg font-medium text-base">
                    {lastQuestion}
                  </p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="kicker">
                    {result.flagged ? "Notice" : "Assistant Response"}
                  </span>
                </div>

                {/* Formatted Answer Body */}
                <div className="text-zinc-800 dark:text-zinc-200 text-sm md:text-base leading-relaxed">
                  <MarkdownRenderer content={result.answer} />
                </div>

                {/* Source Badges */}
                {result.sources && result.sources.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-hairline">
                    <span className="text-xs fg-muted block mb-2">
                      Verified Knowledge Sources:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {result.sources.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1.5 border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 dark:border-white/15 dark:text-zinc-300"
                        >
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
                          {s.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
