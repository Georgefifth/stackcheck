import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpDown, RefreshCw } from "lucide-react";
import { EXAMPLE_COMPOSE } from "./example";
import { checkStack, readClientCache, writeClientCache } from "./api";
import type { CheckResult } from "./types";
import { ServiceCard, riskRank } from "./report/ReportCard";

type Phase = "check" | "loading" | "report" | "error";

function serviceNames(compose: string): string[] {
  const names: string[] = [];
  const lines = compose.split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const service = lines[i].match(/^ {2}([A-Za-z0-9_.-]+):\s*$/);
    if (!service) continue;
    const next = lines.slice(i + 1).find((line) => line.trim() !== "");
    if (next && /^\s{4,}image:\s*\S+/.test(next)) names.push(service[1]);
  }
  return names;
}

function Brand() {
  return <p className="brand">Stackcheck</p>;
}

function ReportScreen({
  result,
  onBack,
  onLive,
  liveBusy,
}: {
  result: CheckResult;
  onBack: () => void;
  onLive: (token: string) => Promise<string>;
  liveBusy: boolean;
}) {
  const [sortByRisk, setSortByRisk] = useState(true);
  const [copiedId, setCopiedId] = useState("");
  const [token, setToken] = useState("");
  const [tokenMessage, setTokenMessage] = useState("");

  const cards = useMemo(() => {
    const list = [...(result.cards || [])];
    return sortByRisk ? list.sort((a, b) => riskRank(b) - riskRank(a)) : list;
  }, [result, sortByRisk]);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? "" : current)), 2200);
    } catch {
      setCopiedId("");
    }
  }

  async function submitToken(event: FormEvent) {
    event.preventDefault();
    if (!token.trim()) {
      setTokenMessage("Add a read-only token first.");
      return;
    }
    setTokenMessage("");
    const message = await onLive(token.trim());
    setToken("");
    setTokenMessage(message);
  }

  const live = result.mode === "live";
  return (
    <main className="shell report-shell">
      <div className="report-top">
        <button type="button" className="quiet-button" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Check another stack
        </button>
        <Brand />
      </div>

      <header className="report-header">
        <div>
          <h1>{result.summary?.text}</h1>
          {result.summary && result.summary.weak_only_cards > 0 ? (
            <p className="report-subline">
              {result.summary.weak_only_cards} more{" "}
              {result.summary.weak_only_cards === 1 ? "card has" : "cards have"} only rejected reports, so{" "}
              {result.summary.weak_only_cards === 1 ? "it is" : "they are"} not counted as breaks.
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="secondary-button sort-button"
          aria-pressed={sortByRisk}
          onClick={() => setSortByRisk((value) => !value)}
        >
          <ArrowUpDown size={16} aria-hidden="true" />
          Sort by risk
        </button>
      </header>

      {result.summary?.nothing_reported ? (
        <p className="empty-state">
          Nothing reported for these versions
          <span className="empty-note">
            {live
              ? `Results are ${result.live_label || "live"}.`
              : `Results come from saved data fetched ${result.as_of}.`}
          </span>
        </p>
      ) : null}

      <div className="card-list">
        {cards.map((card) => (
          <ServiceCard key={`${card.service}-${card.image}`} card={card} copiedId={copiedId} onCopy={copy} />
        ))}
      </div>

      <footer className="report-footer">
        <div className="footer-row">
          <p className="drop-counter">Claims dropped by the quote check: {result.drop_count ?? 0}</p>
        </div>

        <form className="token-form" onSubmit={submitToken}>
          <div className="token-head">
            <label htmlFor="github-token">Check GitHub now with a read-only token</label>
            <p className={`data-label ${live ? "data-live" : ""}`}>
              {live ? result.live_label : `cached as of ${result.as_of}`}
            </p>
          </div>
          <div className="token-row">
            <input
              id="github-token"
              name="github-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="Read-only token"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
            <button type="submit" className="secondary-button" disabled={liveBusy}>
              <RefreshCw size={16} aria-hidden="true" />
              {liveBusy ? "Checking GitHub…" : "Check GitHub now"}
            </button>
          </div>
          <p className="small-note">Used for this check only. Never saved.</p>
          {tokenMessage ? (
            <p className="token-message" role="status">
              {tokenMessage}
            </p>
          ) : result.token_error ? (
            <p className="token-message" role="status">
              {result.token_error}
            </p>
          ) : null}
        </form>

        <p className="quote-rule">{result.quote_rule}</p>
      </footer>
    </main>
  );
}

function CheckScreen({
  compose,
  setCompose,
  badInput,
  onCheck,
}: {
  compose: string;
  setCompose: (value: string) => void;
  badInput: string;
  onCheck: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const example = compose === EXAMPLE_COMPOSE;

  function submit(event: FormEvent) {
    event.preventDefault();
    onCheck();
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      formRef.current?.requestSubmit();
    }
  }

  return (
    <main className="shell check-shell">
      <Brand />
      <section className="check-card">
        <h1>See what actually broke when people upgraded each pinned image</h1>
        <p className="lede">
          Paste a docker compose file and see what users reported after each upgrade, with the exact words and
          the version to go back to.
        </p>
        <form ref={formRef} onSubmit={submit} noValidate>
          <div className="field-head">
            <label htmlFor="compose">Docker compose file</label>
            {example ? <span className="example-badge">Example</span> : null}
          </div>
          <textarea
            id="compose"
            name="compose"
            value={compose}
            onChange={(event) => setCompose(event.target.value)}
            onKeyDown={keyDown}
            spellCheck={false}
            aria-describedby={badInput ? "compose-help compose-error" : "compose-help"}
            aria-invalid={badInput ? true : undefined}
          />
          <p className="helper" id="compose-help">
            The exact version your stack installs comes from each image line.
            <span className="kbd-hint"> Enter checks, Shift+Enter adds a line.</span> No account or token needed.
            Saved data fetched <span className="meta-date">2026-12-02</span>.
          </p>
          {badInput ? (
            <p className="field-error" id="compose-error" role="alert">
              {badInput}
            </p>
          ) : null}
          <button type="submit" className="primary-button">
            Check this stack
          </button>
        </form>
      </section>
    </main>
  );
}

export default function App() {
  const [compose, setCompose] = useState(() => {
    try {
      return window.localStorage.getItem("stackcheck.compose") || EXAMPLE_COMPOSE;
    } catch {
      return EXAMPLE_COMPOSE;
    }
  });
  const [phase, setPhase] = useState<Phase>("check");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [badInput, setBadInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [progressIndex, setProgressIndex] = useState(0);
  const [progressNames, setProgressNames] = useState<string[]>([]);
  const [liveBusy, setLiveBusy] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem("stackcheck.compose", compose);
    } catch {
      // Storage can be unavailable (private mode); the paste still works in-session.
    }
  }, [compose]);

  useEffect(() => {
    if (phase !== "loading" || progressNames.length < 2) return;
    const timer = window.setInterval(() => {
      setProgressIndex((index) => (index + 1) % progressNames.length);
    }, 700);
    return () => window.clearInterval(timer);
  }, [phase, progressNames]);

  async function runCheck(text: string) {
    setBadInput("");
    setErrorMessage("");
    setPhase("loading");
    const names = serviceNames(text);
    setProgressNames(names.length ? names : ["your stack"]);
    setProgressIndex(0);
    try {
      const cached = readClientCache(text);
      const data = cached ?? (await checkStack(text));
      if (data.error && data.bad_input) {
        setBadInput(data.error);
        setPhase("check");
        return;
      }
      if (data.error) {
        setErrorMessage(data.error);
        setPhase("error");
        return;
      }
      if (!cached) writeClientCache(text, data);
      setResult(data);
      setPhase("report");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMessage("The check could not finish. The server may be offline. Try again.");
      setPhase("error");
    }
  }

  async function runLive(token: string): Promise<string> {
    setLiveBusy(true);
    try {
      const data = await checkStack(compose, token);
      if (data.error) return "The live check did not finish. The saved results are still shown.";
      setResult(data);
      if (data.token_error) return data.token_error;
      if (data.live_label) return `${data.live_label}.`;
      return "The live check finished.";
    } catch {
      return "The live check could not finish. The saved results are still shown.";
    } finally {
      setLiveBusy(false);
    }
  }

  if (phase === "report" && result) {
    return (
      <ReportScreen
        result={result}
        onBack={() => setPhase("check")}
        onLive={runLive}
        liveBusy={liveBusy}
      />
    );
  }

  if (phase === "error") {
    return (
      <main className="shell check-shell">
        <Brand />
        <section className="check-card error-card">
          <h1>The check did not finish</h1>
          <p className="lede">{errorMessage}</p>
          <button type="button" className="primary-button" onClick={() => void runCheck(compose)}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (phase === "loading") {
    return (
      <main className="shell check-shell">
        <Brand />
        <section className="check-card loading-card" aria-busy="true">
          <p className="progress-line" role="status">
            Checking {progressNames[progressIndex] || "your stack"}…
          </p>
          <p className="lede">Matching each pinned version against saved issue reports.</p>
        </section>
      </main>
    );
  }

  return (
    <CheckScreen
      compose={compose}
      setCompose={setCompose}
      badInput={badInput}
      onCheck={() => void runCheck(compose)}
    />
  );
}
