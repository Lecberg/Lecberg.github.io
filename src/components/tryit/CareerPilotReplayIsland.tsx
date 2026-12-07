import "@/lib/glass-theme";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, RotateCcwIcon } from "@hugeicons/core-free-icons";
import { GlassActionButton } from "@/components/liquid-glass/glass-action-button";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from "@/components/liquid-glass/glass-accordion";
import { toast } from "@/components/liquid-glass/glass-toast";
import { BackdropGrid } from "@/components/glass/BackdropGrid";

type Kit = {
  job: { title: string; company: string; location: string; summary: string };
  fitAnalysis: {
    overallScore: number;
    fitSummary: string;
    strongMatches: string[];
    gaps: string[];
    applicationStrategy: string;
  };
  resumeSuggestions: {
    section: string;
    problem: string;
    suggestedRevision: string;
    reason: string;
  }[];
  coverLetter: { subject: string; body: string };
  applicationEmail: { subject: string; body: string };
};

type RunData = {
  seconds: number;
  input: { cv: string; jobTitle: string; company: string; tone: string };
  research: { warning: string; results: number };
  kit: Kit;
};

type StageEntry = { text: string; done: boolean };

function HighlightedJson({ value }: { value: unknown }) {
  const nodes = useMemo(() => {
    const text = JSON.stringify(value, null, 2);
    const out: ReactNode[] = [];
    const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(-?\d+(?:\.\d+)?|true|false|null)\b/g;
    let last = 0;
    let idx = 0;
    for (const m of text.matchAll(re)) {
      if (m.index! > last) out.push(text.slice(last, m.index));
      if (m[1] && m[2]) {
        out.push(
          <span key={idx++} className="text-accent">
            {m[1]}
          </span>,
          m[2],
        );
      } else if (m[1]) {
        out.push(
          <span key={idx++} className="text-ink">
            {m[1]}
          </span>,
        );
      } else {
        out.push(
          <span key={idx++} className="font-semibold text-accent">
            {m[3]}
          </span>,
        );
      }
      last = m.index! + m[0].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }, [value]);

  return <>{nodes}</>;
}

function FitScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 34;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = circumference * (1 - score / 100);
    if (reduceMotion) {
      setOffset(target);
      return;
    }
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setOffset(target)),
    );
    return () => cancelAnimationFrame(id);
  }, [score, circumference]);

  return (
    <svg
      viewBox="0 0 80 80"
      className="h-20 w-20 shrink-0"
      role="img"
      aria-label={`Fit score ${score} out of 100`}
    >
      <circle
        cx="40"
        cy="40"
        r="34"
        fill="none"
        stroke="var(--line)"
        strokeWidth="8"
      />
      <circle
        cx="40"
        cy="40"
        r="34"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="8"
        strokeLinecap="round"
        transform="rotate(-90 40 40)"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: "stroke-dashoffset 900ms ease-out" }}
      />
      <text
        x="40"
        y="46"
        textAnchor="middle"
        fontSize="18"
        fontWeight="700"
        fill="var(--ink)"
      >
        {score}
      </text>
    </svg>
  );
}

export function CareerPilotReplayIsland() {
  const [runData, setRunData] = useState<RunData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [stages, setStages] = useState<StageEntry[]>([]);
  const [finished, setFinished] = useState(false);
  const [view, setView] = useState<"kit" | "json">("kit");
  const [resetKey, setResetKey] = useState(0);

  const runPromiseRef = useRef<Promise<RunData> | null>(null);
  const replayIdRef = useRef(0);

  const fetchRun = (): Promise<RunData> => {
    if (!runPromiseRef.current) {
      runPromiseRef.current = fetch("/data/careerpilot-run.json")
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json() as Promise<RunData>;
        })
        .then((d) => {
          setRunData(d);
          setLoadFailed(false);
          return d;
        })
        .catch((err) => {
          runPromiseRef.current = null;
          setLoadFailed(true);
          throw err;
        });
    }
    return runPromiseRef.current;
  };

  useEffect(() => {
    fetchRun().catch(() => {});
  }, []);

  const runReplay = async () => {
    const myRun = ++replayIdRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pause = (ms: number) =>
      new Promise<void>((r) => setTimeout(r, reduceMotion ? 0 : ms));

    setFinished(false);
    setStages([]);
    const data = await fetchRun();
    if (replayIdRef.current !== myRun) return;

    const labels = [
      "Read the CV (text file, 1 page)",
      "Read the pasted job ad",
      data.research.warning
        ? `Search for company news: ${data.research.warning.replace(/\.$/, "")}, so the kit is written without it`
        : `Search for company news: ${data.research.results} results`,
      "LLM step 1: pull the CV's facts into JSON",
      "LLM step 2: write the whole kit as one JSON object",
    ];

    for (const label of labels) {
      if (replayIdRef.current !== myRun) return;
      setStages((prev) => [...prev, { text: label, done: false }]);
      await pause(label.startsWith("LLM") ? 1050 : 500);
      if (replayIdRef.current !== myRun) return;
      setStages((prev) =>
        prev.map((item, idx) =>
          idx === prev.length - 1 ? { ...item, done: true } : item,
        ),
      );
    }

    setView("kit");
    setFinished(true);
  };

  const resetReplay = () => {
    replayIdRef.current += 1;
    setFinished(false);
    setStages([]);
    setResetKey((n) => n + 1);
  };

  const copyJson = async () => {
    if (!runData) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(runData.kit, null, 2));
      toast.success("JSON copied", { description: "Structured kit output copied to clipboard." });
    } catch {
      toast.error("Could not copy JSON");
    }
  };

  const kit = runData?.kit;

  return (
    <div id="cp-tryit" className="space-y-5">
      {/* Inputs */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-line p-3 sm:col-span-2">
          <p className="text-xs font-medium text-muted">
            CV{" "}
            <span className="ml-1 rounded bg-accent-soft px-1 font-mono text-[10px] text-accent">
              FICTIONAL
            </span>
          </p>
          <details className="mt-1 text-sm">
            <summary className="cursor-pointer">
              <span>Jordan Lee, BSc Data Science</span>{" "}
              <span className="text-xs text-accent">(show full CV)</span>
            </summary>
            <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-bg p-2 font-mono text-xs text-muted">
              {runData
                ? runData.input.cv
                : loadFailed
                  ? "Could not load the sample CV."
                  : "Loading sample CV…"}
            </pre>
          </details>
        </div>

        <div className="rounded-lg border border-line p-3">
          <p className="text-xs font-medium text-muted">
            Job ad{" "}
            <span className="ml-1 rounded bg-accent-soft px-1 font-mono text-[10px] text-accent">
              REAL
            </span>
          </p>
          <p className="mt-1 text-sm">
            {runData
              ? `${runData.input.jobTitle}, ${runData.input.company}`
              : "AI Workflow Specialist (Intern)"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Tone: <span>{runData?.input.tone ?? "Bold Professional"}</span>
          </p>
        </div>
      </div>

      {/* Action row: uniform 40px md height, >=8px gap */}
      <div className="flex flex-wrap items-center gap-2.5">
        <GlassActionButton
          resetKey={resetKey}
          size="md"
          material="tinted"
          className="bg-accent text-accent-ink"
          pendingLabel="Generating"
          successLabel="Kit ready"
          errorLabel="Could not load, retry"
          onAction={runReplay}
        >
          Generate application kit
        </GlassActionButton>

        {finished && (
          <GlassButton
            size="md"
            material="tinted"
            tempo="quick"
            className="border border-line bg-bg text-ink"
            icon={<HugeiconsIcon icon={RotateCcwIcon} />}
            iconPosition="start"
            onClick={resetReplay}
          >
            Start over
          </GlassButton>
        )}
      </div>

      {/* Stages progress */}
      {stages.length > 0 && (
        <ol className="space-y-1.5 text-sm" aria-live="polite">
          {stages.map((s) => (
            <li key={s.text} className="flex items-center gap-2">
              <span
                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-accent ${
                  s.done ? "" : "animate-pulse"
                }`}
              />
              <span>{s.text}</span>
            </li>
          ))}
          {finished && runData && (
            <li className="pt-1 text-xs text-muted">
              Done. The real run took {runData.seconds} seconds.
            </li>
          )}
        </ol>
      )}

      {/* Result panel */}
      {finished && kit && (
        <div className="space-y-5 border-t border-line pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <GlassTabs
              aria-label="Result view"
              size="md"
              value={view}
              onValueChange={setView}
              options={[
                { value: "kit", label: "Finished kit" },
                { value: "json", label: "Raw JSON" },
              ]}
            />

            {view === "json" && (
              <GlassButton
                size="md"
                material="tinted"
                tempo="quick"
                className="border border-line bg-bg text-ink"
                icon={<HugeiconsIcon icon={Copy01Icon} />}
                iconPosition="start"
                onClick={() => void copyJson()}
              >
                Copy JSON
              </GlassButton>
            )}
          </div>

          {view === "kit" ? (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <FitScoreRing score={kit.fitAnalysis.overallScore} />
                <div>
                  <p className="text-xs font-medium text-muted">Fit score</p>
                  <p className="max-w-3xl text-sm">{kit.fitAnalysis.fitSummary}</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-line p-3.5">
                  <p className="text-sm font-semibold">Strong matches</p>
                  <ul className="mt-2 space-y-2 text-sm">
                    {kit.fitAnalysis.strongMatches.map((m) => (
                      <li key={m} className="flex gap-2">
                        <span className="shrink-0 font-bold text-accent">+</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-line p-3.5">
                  <p className="text-sm font-semibold">Gaps, named instead of hidden</p>
                  <ul className="mt-2 space-y-2 text-sm">
                    {kit.fitAnalysis.gaps.map((g) => (
                      <li key={g} className="flex gap-2">
                        <span className="shrink-0 font-bold text-muted">−</span>
                        <span>{g}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* GlassAccordion tiles over real DOM grid for kit deliverables */}
              <div className="relative isolate overflow-clip rounded-xl border border-line/70 px-3 py-6 sm:px-6">
                <BackdropGrid cols={19} rows={10} cellSize={40} />
                <GlassAccordion
                  variant="tiles"
                  tempo="quick"
                  defaultValue={["strategy"]}
                  keepMounted
                  hiddenUntilFound
                  className="mx-auto w-full max-w-3xl"
                >
                  <GlassAccordionItem value="strategy">
                    <GlassAccordionTrigger>Application strategy</GlassAccordionTrigger>
                    <GlassAccordionContent>
                      <p className="text-sm leading-relaxed">
                        {kit.fitAnalysis.applicationStrategy}
                      </p>
                    </GlassAccordionContent>
                  </GlassAccordionItem>

                  <GlassAccordionItem value="cv-fixes">
                    <GlassAccordionTrigger>
                      CV fixes ({kit.resumeSuggestions.length})
                    </GlassAccordionTrigger>
                    <GlassAccordionContent>
                      <ol className="space-y-3 text-sm">
                        {kit.resumeSuggestions.map((s) => (
                          <li key={s.section + s.problem}>
                            <p className="font-medium">{s.section}</p>
                            <p className="text-muted">{s.problem}</p>
                            <p className="mt-1 border-l-2 border-accent pl-2.5">
                              {s.suggestedRevision}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </GlassAccordionContent>
                  </GlassAccordionItem>

                  <GlassAccordionItem value="cover-letter">
                    <GlassAccordionTrigger>Cover letter</GlassAccordionTrigger>
                    <GlassAccordionContent>
                      <div className="space-y-2 text-sm">
                        <p className="text-xs text-muted">
                          Subject: {kit.coverLetter.subject}
                        </p>
                        <p className="whitespace-pre-line leading-relaxed">
                          {kit.coverLetter.body}
                        </p>
                      </div>
                    </GlassAccordionContent>
                  </GlassAccordionItem>

                  <GlassAccordionItem value="email">
                    <GlassAccordionTrigger>Application email</GlassAccordionTrigger>
                    <GlassAccordionContent>
                      <div className="space-y-2 text-sm">
                        <p className="text-xs text-muted">
                          Subject: {kit.applicationEmail.subject}
                        </p>
                        <p className="whitespace-pre-line leading-relaxed">
                          {kit.applicationEmail.body}
                        </p>
                      </div>
                    </GlassAccordionContent>
                  </GlassAccordionItem>
                </GlassAccordion>
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-xs text-muted">
                The JSON the app returned for this run, after its own checks (for example
                the score is kept between 0 and 100). The prompt asks for exactly this
                shape.
              </p>
              <pre className="max-h-[28rem] overflow-auto rounded-lg border border-line bg-bg p-3 font-mono text-xs leading-relaxed">
                <code>
                  <HighlightedJson value={kit} />
                </code>
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
