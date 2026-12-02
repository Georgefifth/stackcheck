/*
 * Loopback GitHub-compatible mock for verifying the live re-check path.
 *
 * Serves ONLY payloads captured in evidence/fixtures-raw/ — every issue body,
 * title and comment returned here is byte-identical to a captured file. Nothing
 * is synthesized (the /rate_limit envelope carries no issue text). The point is
 * honesty: the "live, checked <time>" relabel can be verified end to end without
 * a GitHub token, and the real-GitHub 401 path stays a separate, real test.
 *
 *   node app/scripts/mock-github.mjs [--port 4199] [--alter-comment]
 *
 * The valid token and the flag are printed in the startup banner and documented
 * in app/README.md. --alter-comment is the one sanctioned deviation: it serves
 * one comment with an altered body so the quote-or-drop gate can be observed
 * dropping and counting a claim whose source changed.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const rawDir = path.resolve(here, "..", "..", "evidence", "fixtures-raw");

const VALID_TOKEN = "stackcheck-mock-token";
const args = process.argv.slice(2);
const portArg = args.indexOf("--port");
const PORT = Number(
  (portArg >= 0 && args[portArg + 1]) || process.env.MOCK_PORT || 4199,
);
const ALTER_COMMENT = args.includes("--alter-comment");

function issueKeyFromUrl(url) {
  const text = String(url || "");
  const api = text.match(/api\.github\.com\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  if (api) return `${api[1]}#${api[2]}`;
  const web = text.match(/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  return web ? `${web[1]}#${web[2]}` : null;
}

const issues = new Map();
const comments = new Map();

for (const file of fs.readdirSync(rawDir).sort()) {
  const full = path.join(rawDir, file);
  const data = JSON.parse(fs.readFileSync(full, "utf8"));
  if (file.endsWith("-search.json")) {
    for (const item of data.items || []) {
      const key = issueKeyFromUrl(item.html_url);
      if (key) issues.set(key, item);
    }
  } else if (file.endsWith("-issue.json")) {
    const key = issueKeyFromUrl(data.html_url);
    if (key) issues.set(key, data);
  } else if (file.endsWith("-comments.json")) {
    for (const comment of Array.isArray(data) ? data : [data]) {
      const key = issueKeyFromUrl(comment.issue_url || comment.html_url);
      if (!key) continue;
      if (!comments.has(key)) comments.set(key, []);
      comments.get(key).push(comment);
    }
  }
}

function findIssue(owner, repo, number) {
  const exact = issues.get(`${owner}/${repo}#${number}`);
  if (exact) return exact;
  // Fallback: the captured payload for that issue number, if unambiguous.
  const matches = [...issues.entries()].filter(([key]) => key.endsWith(`#${number}`));
  return matches.length === 1 ? matches[0][1] : null;
}

function findComments(owner, repo, number) {
  const exact = comments.get(`${owner}/${repo}#${number}`) || [];
  if (exact.length) return exact;
  const matches = [...comments.entries()].filter(([key]) => key.endsWith(`#${number}`));
  return matches.length === 1 ? matches[0][1] : [];
}

function altered(commentsForIssue) {
  if (!ALTER_COMMENT) return commentsForIssue;
  // Serve the first captured comment with an altered body. Its stored quote no
  // longer matches, so the live quote-or-drop gate must drop and count it.
  return commentsForIssue.map((comment, index) =>
    index === 0 ? { ...comment, body: "Different symptoms here; nothing matches the saved quote." } : comment,
  );
}

function send(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const auth = String(req.headers.authorization || "");
  if (auth !== `Bearer ${VALID_TOKEN}`) {
    // Real GitHub answers 401 with this shape to a bad or missing token.
    return send(res, 401, { message: "Bad credentials", documentation_url: "https://docs.github.com/rest" });
  }
  if (url.pathname === "/rate_limit") {
    return send(res, 200, {
      resources: { core: { limit: 5000, remaining: 4999, reset: 0, used: 1 } },
      rate: { limit: 5000, remaining: 4999, reset: 0, used: 1 },
    });
  }
  let match = url.pathname.match(/^\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)\/comments$/);
  if (match) {
    const list = altered(findComments(match[1].split("/")[0], match[1].split("/")[1], match[2]));
    return send(res, 200, list);
  }
  match = url.pathname.match(/^\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)$/);
  if (match) {
    const issue = findIssue(match[1].split("/")[0], match[1].split("/")[1], match[2]);
    if (!issue) return send(res, 404, { message: "Not Found" });
    return send(res, 200, issue);
  }
  return send(res, 404, { message: "Not Found" });
});

server.listen(PORT, "127.0.0.1", () => {
  process.stdout.write(
    `mock-github listening on http://127.0.0.1:${PORT}\n` +
      `  valid token: ${VALID_TOKEN} (any other token or none gets 401)\n` +
      `  mode: ${ALTER_COMMENT ? "alter-comment (--alter-comment): one comment body is altered so the quote gate must drop it" : "default: every issue text is byte-identical to evidence/fixtures-raw/"}\n` +
      `  payloads: ${issues.size} issues, ${comments.size} comment threads from evidence/fixtures-raw/\n`,
  );
});
