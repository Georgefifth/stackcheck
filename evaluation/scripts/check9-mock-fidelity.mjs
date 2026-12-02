// Check 9: the loopback mock in default mode serves only payloads captured in
// evidence/fixtures-raw/ — every issue, title and comment it returns is
// byte-identical to a captured payload — and 401s without the valid token.
import fs from "node:fs";

const BASE = process.env.MOCK || "http://127.0.0.1:4199";
const TOKEN = "stackcheck-mock-token";
const rawDir = "evidence/fixtures-raw";

function issueKeyFromUrl(url) {
  const text = String(url || "");
  const api = text.match(/api\.github\.com\/repos\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  if (api) return `${api[1]}#${api[2]}`;
  const web = text.match(/github\.com\/([^/]+\/[^/]+)\/issues\/(\d+)/);
  return web ? `${web[1]}#${web[2]}` : null;
}

// Build the same maps the mock builds (mirrors app/scripts/mock-github.mjs).
const issues = new Map();
const comments = new Map();
for (const file of fs.readdirSync(rawDir).sort()) {
  const data = JSON.parse(fs.readFileSync(`${rawDir}/${file}`, "utf8"));
  if (file.endsWith("-search.json")) {
    for (const item of data.items || []) {
      const key = issueKeyFromUrl(item.html_url);
      if (key) issues.set(key, item);
    }
  } else if (file.endsWith("-issue.json")) {
    issues.set(issueKeyFromUrl(data.html_url), data);
  } else if (file.endsWith("-comments.json")) {
    for (const comment of Array.isArray(data) ? data : [data]) {
      const key = issueKeyFromUrl(comment.issue_url || comment.html_url);
      if (!key) continue;
      if (!comments.has(key)) comments.set(key, []);
      comments.get(key).push(comment);
    }
  }
}

async function get(path, token) {
  const res = await fetch(BASE + path, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return { status: res.status, body: res.status === 200 ? await res.text() : null };
}

const report = { issuesChecked: 0, issueByteIdentical: 0, issueMismatch: [], commentThreadsChecked: 0, commentByteIdentical: 0, commentMismatch: [], noTokenStatus: null, badTokenStatus: null, rateLimitStatus: null };

// 401 without a token, 401 with a wrong token (like GitHub)
report.noTokenStatus = (await get("/repos/jellyfin/jellyfin/issues/18584", null)).status;
report.badTokenStatus = (await get("/repos/jellyfin/jellyfin/issues/18584", "ghp_wrong")).status;
report.rateLimitNoToken = (await get("/rate_limit", null)).status;

// every issue the mock can serve: payload must deep-equal a captured payload,
// and every text field (title/body) must be byte-identical to the captured one.
for (const [key, captured] of issues) {
  const [owner, repo, num] = key.split(/[/#]/);
  const served = await get(`/repos/${owner}/${repo}/issues/${num}`, TOKEN);
  report.issuesChecked += 1;
  if (served.status !== 200) { report.issueMismatch.push({ key, status: served.status }); continue; }
  let parsed;
  try { parsed = JSON.parse(served.body); } catch { report.issueMismatch.push({ key, err: "unparseable" }); continue; }
  const capturedJson = JSON.stringify(captured);
  const sameObject = served.body === capturedJson || JSON.stringify(parsed) === JSON.stringify(captured);
  const titleIdentical = parsed.title === captured.title;
  const bodyIdentical = parsed.body === captured.body;
  if (sameObject && titleIdentical && bodyIdentical) report.issueByteIdentical += 1;
  else report.issueMismatch.push({ key, sameObject, titleIdentical, bodyIdentical });
}

// every comment thread: each served comment body byte-identical to a captured comment
for (const [key, capturedList] of comments) {
  const [owner, repo, num] = key.split(/[/#]/);
  const served = await get(`/repos/${owner}/${repo}/issues/${num}/comments`, TOKEN);
  report.commentThreadsChecked += 1;
  if (served.status !== 200) { report.commentMismatch.push({ key, status: served.status }); continue; }
  let parsed;
  try { parsed = JSON.parse(served.body); } catch { report.commentMismatch.push({ key, err: "unparseable" }); continue; }
  if (!Array.isArray(parsed)) { report.commentMismatch.push({ key, err: "not a list" }); continue; }
  if (parsed.length !== capturedList.length) { report.commentMismatch.push({ key, len: parsed.length, captured: capturedList.length }); continue; }
  let ok = true;
  for (const c of parsed) {
    if (!capturedList.some((cap) => cap.body === c.body && cap.id === c.id && cap.user?.login === c.user?.login)) ok = false;
  }
  if (ok) report.commentByteIdentical += 1;
  else report.commentMismatch.push({ key });
}

console.log(JSON.stringify(report, null, 2));
process.exit(report.issueMismatch.length === 0 && report.commentMismatch.length === 0 && report.noTokenStatus === 401 && report.badTokenStatus === 401 ? 0 : 1);
