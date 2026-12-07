import { useEffect, useMemo, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  RotateCcwIcon,
} from "@hugeicons/core-free-icons";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from "@/components/liquid-glass/glass-button-group";
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox";
import { toast } from "@/components/liquid-glass/glass-toast";
import { useAccentHex } from "@/lib/glass-theme";

type Article = {
  i: number;
  title: string;
  url: string;
  source: string;
  date: string;
  score: number;
  dupOf: number | null;
  dupWhy: string | null;
  ok: boolean;
  textKw: number[];
  titleKw: number[];
  hk: boolean;
  gov: boolean;
  low: boolean;
};

type Run = {
  runDate: string;
  seconds: number;
  keywords: string[];
  minScore: number;
  maxItems: number;
  sources: { name: string; url: string; found: number; error: string }[];
  articles: Article[];
  selected: number[];
};

type StepKey = "collected" | "scored" | "duplicates" | "kept";
const STEP_ORDER: StepKey[] = ["collected", "scored", "duplicates", "kept"];

export function PppRunIsland() {
  const [run, setRun] = useState<Run | null>(null);
  const [error, setError] = useState(false);
  const [step, setStep] = useState<StepKey>("collected");
  const [enabledKeywords, setEnabledKeywords] = useState<Set<number>>(new Set());
  const [barsReady, setBarsReady] = useState(false);
  const accent = useAccentHex();

  useEffect(() => {
    let cancelled = false;
    fetch("/data/ppp-run.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Run>;
      })
      .then((data) => {
        if (cancelled) return;
        const all = new Set(data.keywords.map((_, i) => i));
        setEnabledKeywords(all);
        setRun(data);

        // Self-check: with every keyword on, browser scoring must match the Python pipeline exactly.
        const unique = data.articles.filter((a) => a.dupOf === null);
        const calc = (a: Article) => {
          const text = a.textKw.filter((k) => all.has(k)).length;
          if (a.low || text === 0) return 0;
          return (
            10 * text +
            8 * a.titleKw.filter((k) => all.has(k)).length +
            8 * +a.hk +
            3 * +a.gov
          );
        };
        const selected = unique
          .filter((a) => a.ok && calc(a) >= data.minScore)
          .sort((x, y) => calc(y) - calc(x))
          .slice(0, data.maxItems)
          .map((a) => a.i);
        console.assert(
          JSON.stringify(selected) === JSON.stringify(data.selected),
          "PPP selection mismatch",
        );
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (step !== "collected" || !run) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setBarsReady(true);
      return;
    }
    setBarsReady(false);
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setBarsReady(true)),
    );
    return () => cancelAnimationFrame(id);
  }, [step, run]);

  const derived = useMemo(() => {
    if (!run) return null;
    const unique = run.articles.filter((a) => a.dupOf === null);
    const dups = run.articles.filter((a) => a.dupOf !== null);
    const qualifying = unique.filter((a) => a.score >= run.minScore);
    const excludedCount = qualifying.filter((a) => !a.ok).length;
    const byIndex = new Map(run.articles.map((a) => [a.i, a]));
    const maxFound = Math.max(...run.sources.map((s) => s.found), 1);
    const runMs = Date.parse(`${run.runDate}T00:00:00Z`);

    const scoreArticle = (a: Article) => {
      const text = a.textKw.filter((k) => enabledKeywords.has(k)).length;
      if (a.low || text === 0) return 0;
      return (
        10 * text +
        8 * a.titleKw.filter((k) => enabledKeywords.has(k)).length +
        8 * +a.hk +
        3 * +a.gov
      );
    };

    const kept = unique
      .filter((a) => a.ok && scoreArticle(a) >= run.minScore)
      .sort((x, y) => scoreArticle(y) - scoreArticle(x))
      .slice(0, run.maxItems);

    const topScored = [...unique].sort((x, y) => y.score - x.score).slice(0, 12);

    const excludeReason = (a: Article) => {
      const articleMs = Date.parse(`${a.date}T00:00:00Z`);
      if (
        !Number.isNaN(runMs) &&
        !Number.isNaN(articleMs) &&
        (runMs - articleMs) / 86_400_000 > 30
      ) {
        return `outside date window · ${a.date}`;
      }
      return "filtered out";
    };

    return {
      unique,
      dups,
      qualifying,
      excludedCount,
      byIndex,
      maxFound,
      scoreArticle,
      kept,
      topScored,
      excludeReason,
    };
  }, [run, enabledKeywords]);

  if (error) {
    return (
      <p className="text-sm text-muted">
        The run could not load. Please refresh the page.
      </p>
    );
  }

  if (!run || !derived) {
    return <p className="text-sm text-muted">Loading the run…</p>;
  }

  const stepIdx = STEP_ORDER.indexOf(step);
  const changed = enabledKeywords.size !== run.keywords.length;

  const tabOptions: { value: StepKey; label: string }[] = [
    { value: "collected", label: "Collected" },
    { value: "scored", label: "Scored" },
    { value: "duplicates", label: "Duplicates" },
    { value: "kept", label: "Kept" },
  ];

  const toggleKeyword = (idx: number, checked: boolean) => {
    setEnabledKeywords((prev) => {
      const next = new Set(prev);
      if (checked) next.add(idx);
      else next.delete(idx);
      return next;
    });
  };

  const resetKeywords = () => {
    setEnabledKeywords(new Set(run.keywords.map((_, i) => i)));
    toast.success("All keywords switched back on", {
      description: `${run.keywords.length} keywords active`,
    });
  };

  return (
    <div id="ppp-tryit" className="space-y-5">
      <div className="-mx-3 -my-3 max-w-[calc(100%+1.5rem)] overflow-x-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <GlassTabs
          aria-label="Steps of the run"
          size="sm"
          value={step}
          onValueChange={setStep}
          options={tabOptions}
        />
      </div>

      <div aria-live="polite" className="min-h-[280px]">
        {step === "collected" && (
          <div className="space-y-3">
            <p className="text-sm">
              The run checked {run.sources.length} sources and found {run.articles.length}{" "}
              articles. Each source returns at most 100, ranked by score.
            </p>
            <ul className="space-y-1.5">
              {run.sources.map((s) => (
                <li
                  key={s.name}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[14rem_minmax(0,1fr)_3rem]"
                >
                  <span className="truncate">{s.name}</span>
                  <span className="order-3 col-span-2 h-2 rounded-full bg-line sm:order-none sm:col-span-1">
                    <span
                      className="block h-2 rounded-full bg-accent transition-[width] duration-500 ease-out"
                      style={{
                        width: barsReady
                          ? `${(s.found / derived.maxFound) * 100}%`
                          : "0%",
                      }}
                    />
                  </span>
                  <span className="text-right font-mono text-xs tabular-nums text-muted">
                    {s.error ? "failed" : String(s.found)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted">
              A source can fail on the day (for example a certificate error on the
              Legislative Council site). The run carries on with the rest.
            </p>
          </div>
        )}

        {step === "scored" && (
          <div className="space-y-3">
            <p className="text-sm">
              An article must match at least one keyword. Each keyword found adds 10
              points (another 8 if it is in the headline), &ldquo;Hong Kong&rdquo; adds 8,
              and a government source adds 3. An article needs {run.minScore} points to
              qualify.
              {derived.excludedCount > 0 &&
                ` ${derived.qualifying.length} scored ${run.minScore}+, and ${derived.excludedCount} of those are dropped by other issue rules (such as the publish-date window).`}{" "}
              The highest scores:
            </p>
            <ol className="divide-y divide-line rounded-lg border border-line">
              {derived.topScored.map((a) => {
                const excluded = a.score >= run.minScore && !a.ok;
                return (
                  <li
                    key={a.i}
                    className={`flex gap-3 px-3 py-2 text-sm${excluded ? " opacity-75" : ""}`}
                  >
                    <span
                      className={`w-9 shrink-0 text-right font-mono font-semibold tabular-nums ${
                        a.score >= run.minScore && a.ok ? "text-accent" : "text-muted"
                      }`}
                    >
                      {a.score}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={a.url}
                        rel="noopener"
                        className="block hover:text-accent hover:underline"
                      >
                        {a.title}
                      </a>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-xs text-muted">{a.source}</span>
                        {[...new Set(a.textKw)].map((k) => (
                          <span
                            key={k}
                            className="inline-block rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[11px] text-accent"
                          >
                            {run.keywords[k]}
                          </span>
                        ))}
                        {excluded && (
                          <span className="inline-block rounded border border-line px-1.5 py-0.5 font-mono text-[11px] text-muted">
                            {derived.excludeReason(a)}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {step === "duplicates" && (
          <div className="space-y-3">
            <p className="text-sm">
              {derived.dups.length} articles were the same story twice: the same link, or
              a headline at least 92% the same as one already kept. Each is shown struck
              through, with the copy that was kept.
            </p>
            <div className="max-h-80 overflow-y-auto pr-1">
              <ul className="space-y-2">
                {derived.dups.map((d) => {
                  const original = derived.byIndex.get(d.dupOf!);
                  return (
                    <li
                      key={d.i}
                      className="rounded-lg border border-line px-3 py-2 text-sm"
                    >
                      <p className="text-muted line-through decoration-muted/70">
                        {d.title}
                      </p>
                      {original && (
                        <p className="mt-1">
                          <span className="mr-1 text-xs text-accent">
                            {d.dupWhy} →
                          </span>
                          <a
                            href={original.url}
                            rel="noopener"
                            className="hover:text-accent hover:underline"
                          >
                            {original.title}
                          </a>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {step === "kept" && (
          <div className="space-y-4">
            <p className="text-sm">
              {derived.kept.length} article{derived.kept.length === 1 ? "" : "s"} passed
              the score threshold ({run.minScore}+) and eligibility rules (non-duplicate,
              within the issue window, at most {run.maxItems} per issue). These go on to
              the LLM for bilingual summaries.
            </p>

            <ol className="divide-y divide-line rounded-lg border border-line">
              {derived.kept.length > 0 ? (
                derived.kept.map((a, n) => (
                  <li key={a.i} className="flex gap-3 px-3 py-2 text-sm">
                    <span className="w-6 shrink-0 text-right font-mono tabular-nums text-muted">
                      {n + 1}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={a.url}
                        rel="noopener"
                        className="block hover:text-accent hover:underline"
                      >
                        {a.title}
                      </a>
                      <span className="text-xs text-muted">
                        {a.source} · {derived.scoreArticle(a)} points
                      </span>
                    </div>
                  </li>
                ))
              ) : (
                <li className="px-3 py-6 text-center text-sm text-muted">
                  No article qualifies with these keywords.
                </li>
              )}
            </ol>

            <div className="rounded-xl border border-line bg-bg p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  Keywords ({enabledKeywords.size} / {run.keywords.length} active)
                </p>
                {changed && (
                  <GlassButton
                    size="sm"
                    material="tinted"
                    tempo="quick"
                    className="bg-accent text-accent-ink"
                    icon={<HugeiconsIcon icon={RotateCcwIcon} />}
                    iconPosition="start"
                    onClick={resetKeywords}
                  >
                    Switch all back on
                  </GlassButton>
                )}
              </div>
              <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {run.keywords.map((kw, i) => (
                  <Checkbox
                    key={kw}
                    size="sm"
                    label={kw}
                    checked={enabledKeywords.has(i)}
                    onChange={(checked) => toggleKeyword(i, checked)}
                    color={accent}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer step navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-muted">
          Run on{" "}
          {new Date(run.runDate).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}{" "}
          · took {run.seconds} s
        </p>

        <GlassButtonGroup
          aria-label="Step navigation"
          size="md"
          material="tinted"
          tempo="quick"
          className="border border-line bg-bg text-ink"
        >
          <GlassButtonGroupItem
            aria-label="Previous step"
            disabled={stepIdx === 0}
            onClick={() => setStep(STEP_ORDER[Math.max(0, stepIdx - 1)])}
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </GlassButtonGroupItem>
          <GlassButtonGroupItem
            aria-label="Next step"
            disabled={stepIdx === STEP_ORDER.length - 1}
            onClick={() =>
              setStep(STEP_ORDER[Math.min(STEP_ORDER.length - 1, stepIdx + 1)])
            }
          >
            <HugeiconsIcon icon={ArrowRight02Icon} />
          </GlassButtonGroupItem>
        </GlassButtonGroup>
      </div>
    </div>
  );
}
