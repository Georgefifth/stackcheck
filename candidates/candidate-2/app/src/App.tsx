import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { runCheck } from './api';
import { EXAMPLE_COMPOSE } from './example-compose.generated';
import type { CardReport, CheckResult, ServiceCard } from './types';

// ---- Honest helpers ---------------------------------------------------------

// Client-side service-name extraction for the progress line only. The real
// compose parsing always happens server-side in server/lib/check.mjs.
function serviceNamesForProgress(compose: string): string[] {
  const names: string[] = [];
  let current: string | null = null;
  for (const line of compose.split('\n')) {
    const serviceMatch = /^ {2}([A-Za-z0-9._-]+):\s*$/.exec(line);
    if (serviceMatch) {
      current = serviceMatch[1];
      continue;
    }
    if (current && /^\s+image:\s*\S/.test(line) && !names.includes(current)) {
      names.push(current);
    }
  }
  return names;
}

function isExample(compose: string): boolean {
  return compose.trim() === EXAMPLE_COMPOSE.trim();
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

// ---- Quote block -------------------------------------------------------------

function QuoteBlock({
  quote,
  quoteKind,
  label,
  account,
  role,
  url,
}: {
  quote: string;
  quoteKind?: string;
  label?: string;
  account?: string;
  role?: string;
  url?: string;
}) {
  const isTitle = quoteKind === 'issue title';
  const checkedLine = isTitle
    ? 'quote checked against the issue title, word for word'
    : 'quote checked against the issue body, word for word';
  return (
    <figure className="quote-block">
      {(label || account) && (
        <figcaption className="quote-meta">
          {label ? label + ' ' : ''}
          {account ? (
            <>
              <span className="quote-account">{account}</span>
              {role ? <span className="quote-role"> · {role}</span> : null}
            </>
          ) : null}
        </figcaption>
      )}
      <blockquote className="quote-text">
        <p>{quote}</p>
      </blockquote>
      <div className="quote-check" role="note">
        <span className="visually-hidden">{isTitle ? 'Issue title quote. ' : ''}</span>
        <span className={isTitle ? 'quote-kind-tag' : 'visually-hidden'}>issue title</span>{' '}
        <span className="quote-checked-line">{checkedLine}</span>
        {url ? (
          <a className="quote-link" href={url} target="_blank" rel="noreferrer">
            view the source
          </a>
        ) : null}
      </div>
    </figure>
  );
}

// ---- One finding (confirmed or disputed) -------------------------------------

function Finding({ report }: { report: CardReport }) {
  const disputed = report.rendered === 'disputed';
  return (
    <article className={disputed ? 'finding finding-disputed' : 'finding'}>
      <p className="finding-count">
        {report.countLabel} {report.symptom}
      </p>
      {report.verdict && (
        <p className="verdict-line">
          <span className="verdict-lead">what the project maintainers concluded: </span>
          {report.verdict.text}
          {report.verdict.link ? (
            <>
              {' '}
              <a className="quiet-link" href={report.verdict.link} target="_blank" rel="noreferrer">
                see the issue
              </a>
            </>
          ) : null}
          {report.verdict.closeState ? <span className="verdict-close"> — {report.verdict.closeState}</span> : null}
        </p>
      )}
      <QuoteBlock quote={report.quote} quoteKind={report.quoteKind} url={report.source} />
      {disputed && report.sides && (
        <div className="sides">
          <p className="dispute-line">maintainers and reporters disagree here</p>
          <QuoteBlock
            quote={report.sides.reporter.quote}
            quoteKind="issue comment"
            label="the reporter says:"
            account={report.sides.reporter.account}
            role="reporter"
            url={report.sides.reporter.link}
          />
          <QuoteBlock
            quote={report.sides.maintainer.quote}
            quoteKind="issue comment"
            label="a maintainer says:"
            account={report.sides.maintainer.account}
            role="maintainer"
            url={report.sides.maintainer.link}
          />
        </div>
      )}
      {report.confirmations.map((c, i) => (
        <QuoteBlock
          key={'conf' + i}
          quote={c.quote}
          quoteKind={c.quoteKind}
          label="confirmed in the thread by"
          account={c.account}
          url={c.url}
        />
      ))}
      {report.related.map((r, i) => (
        <div key={'rel' + i} className="related-line">
          <p className="related-note">related report — not counted: {r.note}</p>
          <QuoteBlock quote={r.quote} quoteKind={r.quoteKind} account={r.account} url={r.url} />
        </div>
      ))}
    </article>
  );
}

// ---- One service card -----------------------------------------------------------

function ServiceCardView({
  card,
  onCopied,
}: {
  card: ServiceCard;
  onCopied: (service: string) => void;
}) {
  const hasContent = card.findings.length > 0 || card.weakSignals.length > 0;
  if (!card.known) {
    return (
      <section className="card card-empty" aria-label={'Reports for ' + card.service}>
        <header className="card-head">
          <h2 className="card-title">{card.service}</h2>
          <span className="tag-mono">{card.image}</span>
        </header>
        <p className="card-message">{card.message}</p>
      </section>
    );
  }
  if (!hasContent) {
    return (
      <section className="card card-empty" aria-label={'Reports for ' + card.service}>
        <header className="card-head">
          <h2 className="card-title">{card.service}</h2>
          <span className="tag-mono">{card.image}</span>
        </header>
        <p className="card-message">{card.message}</p>
      </section>
    );
  }
  return (
    <section className="card" aria-label={'Reports for ' + card.service}>
      <header className="card-head">
        <h2 className="card-title">{card.service}</h2>
        <span className="tag-mono">{card.image}</span>
        {card.releaseNotes && <span className="flag-danger">Not in the release notes</span>}
        {card.weakSignals.length > 0 && card.findings.length === 0 && (
          <span className="chip-warning">reported once, not confirmed</span>
        )}
      </header>

      {card.findings.map((f) => (
        <Finding key={f.id} report={f} />
      ))}

      {card.releaseNotes && (
        <aside className="notes-evidence">
          <p className="notes-lead">What the release notes do say:</p>
          {card.releaseNotes.excerpt && (
            <blockquote className="notes-excerpt tag-mono">
              <p>{card.releaseNotes.excerpt}</p>
            </blockquote>
          )}
          <p className="notes-evidence-text">{card.releaseNotes.evidence}</p>
          <a className="quiet-link" href={card.releaseNotes.url} target="_blank" rel="noreferrer">
            Read the {card.releaseNotes.tag} release notes
          </a>
        </aside>
      )}

      {card.weakSignals.map((w) => (
        <article className="finding weak-signal" key={w.id}>
          <p className="finding-count">
            {w.countLabel} {w.symptom} <span className="chip-warning">reported once, not confirmed</span>
          </p>
          <p className="verdict-line">
            <span className="verdict-lead">what the project maintainers concluded: </span>
            {w.verdict.text}
            {w.verdict.link ? (
              <>
                {' '}
                <a className="quiet-link" href={w.verdict.link} target="_blank" rel="noreferrer">
                  see the issue
                </a>
              </>
            ) : null}
            {w.verdict.closeState ? <span className="verdict-close"> — {w.verdict.closeState}</span> : null}
          </p>
          {w.verdict.quote && (
            <QuoteBlock
              quote={w.verdict.quote}
              quoteKind={w.verdict.quoteKind}
              label="a maintainer says:"
              account={w.verdict.account}
              role={w.verdict.role}
              url={w.verdict.link}
            />
          )}
          <QuoteBlock quote={w.quote} quoteKind={w.quoteKind} url={w.source} />
        </article>
      ))}

      {card.rePin && (
        <footer className="repin">
          <h3 className="repin-title">Set the version back</h3>
          <p className="repin-step">{card.rePin}</p>
          <button
            type="button"
            className="btn-outline"
            onClick={async () => {
              const ok = await copyToClipboard(card.rePin as string);
              if (ok) onCopied(card.service);
            }}
          >
            Copy the re-pin step
            <span className="visually-hidden"> — {card.service}</span>
          </button>
        </footer>
      )}
    </section>
  );
}

// ---- App --------------------------------------------------------------------

type Phase = 'input' | 'loading' | 'report' | 'failed';

export default function App() {
  const [compose, setCompose] = useState(EXAMPLE_COMPOSE);
  const [phase, setPhase] = useState<Phase>('input');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [progressName, setProgressName] = useState<string | null>(null);
  const [showProgress, setShowProgress] = useState(false);
  const [sortByRisk, setSortByRisk] = useState(false);
  const [copiedService, setCopiedService] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const resultHeadRef = useRef<HTMLDivElement>(null);
  const progressTimers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of progressTimers.current) window.clearTimeout(t);
    progressTimers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const doCheck = useCallback(
    async (composeText: string, liveToken?: string) => {
      setError(null);
      setLiveMessage(null);
      setProgressName(null);
      setShowProgress(false);
      const names = serviceNamesForProgress(composeText);
      // Loading over 1s: name each service as it is checked; a fast cached
      // check skips the line entirely.
      const startTimer = window.setTimeout(() => setShowProgress(true), 1000);
      progressTimers.current.push(startTimer);
      names.forEach((name, i) => {
        const t = window.setTimeout(() => setProgressName(name), 1000 + i * 350);
        progressTimers.current.push(t);
      });
      setPhase('loading');
      try {
        const value = await runCheck({ compose: composeText, token: liveToken });
        clearTimers();
        setShowProgress(false);
        setProgressName(null);
        setResult(value);
        setPhase('report');
        if (value.liveError) setLiveMessage(value.liveError);
        window.setTimeout(() => resultHeadRef.current?.focus(), 0);
      } catch (err) {
        clearTimers();
        setShowProgress(false);
        setProgressName(null);
        setError(err instanceof Error ? err.message : 'The check failed. Try again.');
        setPhase('failed');
      }
    },
    [clearTimers]
  );

  const cards = useMemo(() => {
    if (!result) return [];
    if (!sortByRisk) return result.cards;
    const rank = (c: ServiceCard) => (c.findings.length > 0 ? 0 : c.weakSignals.length > 0 ? 1 : 2);
    const count = (c: ServiceCard) => c.findings.reduce((n, f) => n + f.countedAccounts.length, 0);
    return [...result.cards].sort((a, b) => rank(a) - rank(b) || count(b) - count(a));
  }, [result, sortByRisk]);

  const onCopied = useCallback((service: string) => {
    setCopiedService(service);
    window.setTimeout(() => setCopiedService((s) => (s === service ? null : s)), 2500);
  }, []);

  const onLiveCheck = useCallback(async () => {
    if (!token.trim()) return;
    await doCheck(compose, token.trim());
  }, [compose, token, doCheck]);

  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <main id="main" className="column">
        {phase !== 'report' && (
          <div className="card input-card">
            <h1 className="headline">See what actually broke when people upgraded each pinned image</h1>
            <p className="lede">
              Paste a docker compose file and see what users actually reported after upgrading each pinned
              image — verbatim quotes, what maintainers concluded, and the way back.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (compose.trim()) void doCheck(compose);
              }}
            >
              <div className="input-head">
                <label className="field-label" htmlFor="compose">
                  Compose file
                </label>
                {isExample(compose) && <span className="badge-example">Example</span>}
              </div>
              <p className="field-help">The image tags inside are the exact version your stack installs.</p>
              <textarea
                id="compose"
                className="compose-box tag-mono"
                rows={10}
                value={compose}
                spellCheck={false}
                onChange={(e) => setCompose(e.target.value)}
                onKeyDown={(e) => {
                  // Enter submits, IME-safe: never while a composition is active.
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    if (compose.trim()) void doCheck(compose);
                  }
                }}
              />
              {error && (
                <p className="error-line" role="alert">
                  {error}
                </p>
              )}
              {phase === 'loading' && showProgress && (
                <p className="progress-line" role="status" aria-live="polite">
                  Checking {progressName || 'your services'}…
                </p>
              )}
              <button type="submit" className="btn-primary" disabled={phase === 'loading'}>
                {phase === 'loading' ? 'Checking…' : 'Check this stack'}
              </button>
              {phase === 'failed' && (
                <p className="error-line" role="alert">
                  The check failed — the service did not answer.{' '}
                  <button type="button" className="btn-link" onClick={() => void doCheck(compose)}>
                    Retry
                  </button>
                </p>
              )}
            </form>
          </div>
        )}

        {phase === 'report' && result && (
          <>
            <div className="results-head" ref={resultHeadRef} tabIndex={-1}>
              <p className="summary-line" role="status" aria-live="polite">
                Checked {result.summary.services} {result.summary.services === 1 ? 'service' : 'services'} —{' '}
                {result.summary.withReports} with reports
              </p>
              <button
                type="button"
                className="btn-outline btn-sort"
                aria-pressed={sortByRisk}
                onClick={() => setSortByRisk((v) => !v)}
              >
                Sort by risk
              </button>
            </div>
            {result.dataSource === 'live' && result.liveCheckedAt && (
              <p className="live-line" role="status">
                live, checked {new Date(result.liveCheckedAt).toLocaleTimeString()}
              </p>
            )}
            {liveMessage && (
              <p className="error-line" role="alert">
                {liveMessage}
              </p>
            )}
            <div className="results">
              {cards.map((card) => (
                <ServiceCardView key={card.service} card={card} onCopied={onCopied} />
              ))}
            </div>
            {result.summary.services > 0 &&
              result.cards.every((c) => c.findings.length === 0 && c.weakSignals.length === 0) && (
                <p className="empty-report" role="status">
                  Nothing reported for these versions — results from our saved data (fetched {result.asOf}).
                </p>
              )}
            <footer className="report-footer">
              <p className="drop-line">
                Dropped by the quote check: {result.drops.length}
                {result.drops.length === 1 ? ' claim' : ' claims'}
                {result.llm && result.llm.classified > 0 && (
                  <span className="llm-note"> (the LLM classifier proposed {result.llm.classified} of the live reports)</span>
                )}
              </p>
              <p className="quote-rule">{result.quoteRule}</p>
              <div className="footer-row">
                <span className="cached-line">
                  cached as of {result.asOf} — results from our saved data (fetched {result.asOf})
                </span>
                <div className="token-control">
                  <label className="field-label" htmlFor="token">
                    check GitHub now with a read-only token
                  </label>
                  <div className="token-row">
                    <input
                      id="token"
                      className="token-input"
                      type="password"
                      autoComplete="off"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                    />
                    <button type="button" className="btn-outline" onClick={() => void onLiveCheck()}>
                      Check live
                    </button>
                  </div>
                  <p className="token-note">The token is used for this check only and is never saved.</p>
                </div>
              </div>
            </footer>
            <button
              type="button"
              className="btn-outline btn-again"
              onClick={() => {
                setPhase('input');
                setResult(null);
              }}
            >
              Check another stack
            </button>
            {copiedService && (
              <p className="copied-line" role="status" aria-live="polite">
                Copied the re-pin step for {copiedService}.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
