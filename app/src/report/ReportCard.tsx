import { ArrowDown, Check, Copy, ExternalLink } from "lucide-react";
import type { Card, Quote, Report, Verdict } from "../types";

function issueLink(quote: Quote, report: Report) {
  const label = quote.kind === "issue title" ? "issue title" : `issue #${report.issue.number}`;
  return (
    <a href={quote.source} target="_blank" rel="noreferrer">
      {label} on GitHub
      <ExternalLink size={14} aria-hidden="true" />
    </a>
  );
}

function QuoteBlock({ quote, report }: { quote: Quote; report: Report }) {
  return (
    <div className="quote-block">
      <blockquote className="quote">
        <p className="quote-text">{quote.text}</p>
        <footer className="quote-meta">
          {quote.user ? `@${quote.user}` : "reporter"} · {issueLink(quote, report)}
        </footer>
      </blockquote>
      <p className="verified-line">
        <Check size={16} aria-hidden="true" />
        quote checked against the issue body, word for word
        {quote.kind !== "issue body" ? <span className="quote-kind">({quote.kind})</span> : null}
      </p>
    </div>
  );
}

function VerdictBlock({ verdict }: { verdict: Verdict }) {
  return (
    <div className="verdict">
      <p className="label">what the project maintainers concluded</p>
      {verdict.kind === "none" ? <p className="verdict-line">no maintainer verdict yet</p> : null}
      {verdict.kind === "closed" ? (
        <p className="verdict-line">
          {verdict.line}
          {verdict.source ? (
            <>
              {" · "}
              <a href={verdict.source} target="_blank" rel="noreferrer">
                close state on GitHub
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </>
          ) : null}
        </p>
      ) : null}
      {verdict.kind === "rejected" ? (
        <>
          <p className="verdict-line">{verdict.line}</p>
          {verdict.quote ? (
            <blockquote className="mini-quote">
              <p>{verdict.quote.text}</p>
              <footer>
                {verdict.quote.user ? `@${verdict.quote.user}` : "maintainer"} ·{" "}
                <a href={verdict.quote.source} target="_blank" rel="noreferrer">
                  maintainer comment
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </footer>
            </blockquote>
          ) : null}
          <p className="verdict-state">
            closed as {String(verdict.state_reason || "not planned").replaceAll("_", " ")}
            {verdict.labels?.length ? ` · labels: ${verdict.labels.join(", ")}` : ""}
            {verdict.source ? (
              <>
                {" · "}
                <a href={verdict.source} target="_blank" rel="noreferrer">
                  close state on GitHub
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </>
            ) : null}
          </p>
        </>
      ) : null}
      {verdict.kind === "dispute" ? (
        <>
          <p className="verdict-line">maintainers and reporters disagree here</p>
          <div className="dispute-side">
            <p className="dispute-who">Reporters said</p>
            {verdict.reporter ? (
              <blockquote className="mini-quote">
                <p>{verdict.reporter.quote.text}</p>
                <footer>
                  {verdict.reporter.quote.user ? `@${verdict.reporter.quote.user}` : "reporter"} ·{" "}
                  <a href={verdict.reporter.quote.source} target="_blank" rel="noreferrer">
                    reporter comment
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </footer>
              </blockquote>
            ) : null}
          </div>
          <div className="dispute-side">
            <p className="dispute-who">Maintainers said</p>
            {verdict.maintainer ? (
              <blockquote className="mini-quote">
                <p>{verdict.maintainer.quote.text}</p>
                <footer>
                  {verdict.maintainer.quote.user ? `@${verdict.maintainer.quote.user}` : "maintainer"} ·{" "}
                  <a href={verdict.maintainer.quote.source} target="_blank" rel="noreferrer">
                    maintainer comment
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </footer>
              </blockquote>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

function ReportBody({
  report,
  copiedId,
  onCopy,
  showHeading,
  service,
}: {
  report: Report;
  copiedId: string;
  onCopy: (id: string, text: string) => void;
  showHeading: boolean;
  service: string;
}) {
  const weak = report.classification === "weak";
  return (
    <article className={`report ${weak ? "report-weak" : ""}`}>
      {showHeading ? (
        <div className="report-heading">
          <p className="report-count">
            <strong>{report.count_label}</strong> {report.symptom}
          </p>
          {weak ? <span className="chip chip-warning">reported once, not confirmed</span> : null}
        </div>
      ) : null}

      {report.release_notes?.flag ? (
        <div className="notes-evidence">
          <span className="stamp">Not in the release notes</span>
          <details className="notes-details">
            <summary>
              What the {report.release_notes.tag} release notes say ({report.release_notes.word_count} words)
            </summary>
            <pre>{report.release_notes.body}</pre>
          </details>
        </div>
      ) : null}

      <QuoteBlock quote={report.quote} report={report} />
      {report.supporting_quotes.map((quote) => (
        <QuoteBlock key={`${report.id}-${quote.source}`} quote={quote} report={report} />
      ))}

      {report.related.map((related) => (
        <p className="related-line" key={related.quote.source}>
          <span className="related-label">Related report, not counted:</span> “{related.quote.text}”{" "}
          <a href={related.quote.source} target="_blank" rel="noreferrer">
            {related.quote.user ? `comment by @${related.quote.user}` : "comment"}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </p>
      ))}

      <VerdictBlock verdict={report.verdict} />

      {report.re_pin ? (
        <div className="repin" id={`recover-${service}`}>
          <p className="label">set the version back</p>
          <p className="repin-text">{report.re_pin}</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => onCopy(report.id, report.re_pin as string)}
          >
            {copiedId === report.id ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copiedId === report.id ? "Copied" : "Copy the re-pin step"}
          </button>
        </div>
      ) : null}
    </article>
  );
}

export function ServiceCard({
  card,
  copiedId,
  onCopy,
}: {
  card: Card;
  copiedId: string;
  onCopy: (id: string, text: string) => void;
}) {
  const lead = card.confirmed[0] || card.weak[0];
  const firstRepin = [...card.confirmed, ...card.weak].find((report) => report.re_pin);
  return (
    <section className={`service-card service-${card.status}`} aria-labelledby={`service-${card.service}`}>
      <header className="service-head">
        <div>
          <h2 id={`service-${card.service}`}>{card.service}</h2>
          <p className="image-pin">{card.image}</p>
        </div>
        <div className="service-meta">
          {card.status === "weak" ? (
            <span className="chip chip-warning">weak signals only</span>
          ) : card.status === "dispute" ? (
            <span className="chip">disputed report</span>
          ) : card.status === "finding" ? (
            <span className="chip chip-ink">confirmed report</span>
          ) : null}
        </div>
      </header>

      {lead ? (
        <p className="card-count">
          <strong>{card.count_label}</strong>
          {card.status === "weak" ? " — " : " "}
          {lead.symptom}
          {card.status !== "weak" && card.confirmed.length + card.weak.length > 1 ? (
            <span className="more-reports">
              {" "}
              · {card.confirmed.length + card.weak.length} reports below
            </span>
          ) : null}
          {firstRepin ? (
            <>
              {" · "}
              <a
                href={`#recover-${card.service}`}
                className="recovery-link"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`recover-${card.service}`)?.scrollIntoView({ block: "center" });
                }}
              >
                how to recover
                <ArrowDown size={14} aria-hidden="true" />
              </a>
            </>
          ) : null}
        </p>
      ) : null}

      {card.message ? <p className="row-message">{card.message}</p> : null}

      {card.confirmed.length + card.weak.length === 0 ? (
        <div className="verdict">
          <p className="label">what the project maintainers concluded</p>
          <p className="verdict-line">no maintainer verdict yet</p>
        </div>
      ) : null}

      {card.confirmed.map((report) => (
        <ReportBody
          key={report.id}
          report={report}
          copiedId={copiedId}
          onCopy={onCopy}
          service={card.service}
          showHeading={card.confirmed.length + card.weak.length > 1 || report.classification === "weak"}
        />
      ))}
      {card.weak.map((report) => (
        <ReportBody
          key={report.id}
          report={report}
          copiedId={copiedId}
          onCopy={onCopy}
          service={card.service}
          showHeading={card.confirmed.length + card.weak.length > 1 || report.classification === "weak"}
        />
      ))}
    </section>
  );
}

export function riskRank(card: Card): number {
  // Risk model matches the sort toggle's promise: "not in the release notes" services first,
  // then confirmed breaks (more reports = riskier), then disputed, weak, and silent.
  const flagged = card.confirmed.some((report) => report.release_notes?.flag);
  if (card.status === "finding" && flagged) return 50;
  if (card.status === "finding") return 30 + Math.min(card.confirmed_count, 9);
  if (card.status === "dispute") return 25;
  if (card.status === "weak") return 20;
  if (card.status === "none") return 10;
  return 0;
}

