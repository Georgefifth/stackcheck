// Act 3 live capture — the real product at http://localhost:5173, one shared
// browser session across scenes so the demo flows like one sitting.
// Uses { type: "measure", id, sel, padPx } to capture exact DOM bounding boxes.
// Run: node /home/yap/tools/demo-recorder/record-demo.js demo/scenes.cjs --check
//      node /home/yap/tools/demo-recorder/record-demo.js demo/scenes.cjs --dry --out demo/capture
const URL = "http://localhost:5173";

const REPRESENTATIVE = `services:
  grafana:
    image: grafana/grafana:13.1.4
  jellyfin:
    image: jellyfin/jellyfin:12.3
  immich-server:
    image: ghcr.io/immich-app/immich-server:v3.1.0
  vaultwarden:
    image: vaultwarden/server:1.36.0
  paperless-ngx:
    image: ghcr.io/paperless-ngx/paperless-ngx:3.3.0
`;

const SEEDED = `services:
  grafana:
    image: grafana/grafana:13.1.4
`;

module.exports = [
  {
    name: "s-a",
    url: URL,
    session: "demo",
    actions: [
      { type: "waitFor", sel: "#compose" },
      { type: "wait", ms: 1200 },
      { type: "measure", id: "pill", sel: ".primary-button", padPx: 10, waitMs: 120 },
      { type: "wait", ms: 2200 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".report-shell" },
      { type: "wait", ms: 8000 },
    ],
  },
  {
    name: "s-b",
    session: "demo",
    actions: [
      { type: "waitFor", sel: ".stamp" },
      { type: "wait", ms: 800 },
      { type: "measure", id: "stamp", sel: ".notes-evidence", padPx: 8, waitMs: 120 },
      { type: "wait", ms: 2600 },
      { type: "click", sel: ".notes-details summary" },
      { type: "wait", ms: 3200 },
      { type: "exec", js: "document.querySelector('.quote-block')?.scrollIntoView({ behavior: 'instant', block: 'center' })" },
      { type: "measure", id: "quote", sel: ".quote-block", padPx: 8, waitMs: 400 },
      { type: "wait", ms: 5500 },
      { type: "hover", sel: ".verified-line" },
      { type: "wait", ms: 4200 },
    ],
  },
  {
    name: "s-c",
    session: "demo",
    actions: [
      { type: "click", sel: ".recovery-link" },
      { type: "measure", id: "repin", sel: ".repin", padPx: 8, waitMs: 500 },
      { type: "wait", ms: 2000 },
      { type: "click", sel: ".repin .secondary-button" },
      { type: "wait", ms: 2000 },
      { type: "measure", id: "repinEnd", sel: ".repin", padPx: 8, waitMs: 80 },
      { type: "goto", url: URL },
      { type: "waitFor", sel: ".report-shell" },
      { type: "measure", id: "reloaded", sel: ".report-header", padPx: 10, waitMs: 400 },
      { type: "wait", ms: 6000 },
    ],
  },
  {
    name: "s-d1",
    session: "demo",
    actions: [
      { type: "exec", js: "document.querySelector('.service-dispute .verdict')?.scrollIntoView({ behavior: 'instant', block: 'center' })" },
      { type: "measure", id: "dispute", sel: ".service-dispute .verdict", padPx: 8, waitMs: 400 },
      { type: "wait", ms: 5000 },
      { type: "hover", sel: ".dispute-side .mini-quote" },
      { type: "wait", ms: 9500 },
    ],
  },
  {
    name: "s-d2",
    session: "demo",
    actions: [
      { type: "click", sel: ".quiet-button" },
      { type: "waitFor", sel: "#compose" },
      { type: "fill", sel: "#compose", text: REPRESENTATIVE },
      { type: "wait", ms: 1000 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".service-weak .verdict" },
      { type: "exec", js: "document.querySelector('.service-weak .report-weak')?.scrollIntoView({ behavior: 'instant', block: 'center' })" },
      { type: "measure", id: "weak", sel: ".service-weak .report-weak", padPx: 8, waitMs: 400 },
      { type: "wait", ms: 4500 },
      { type: "hover", sel: ".service-weak .mini-quote" },
      { type: "wait", ms: 5000 },
    ],
  },
  {
    name: "s-d3",
    session: "demo",
    actions: [
      { type: "click", sel: ".quiet-button" },
      { type: "waitFor", sel: "#compose" },
      { type: "fill", sel: "#compose", text: SEEDED },
      { type: "wait", ms: 1000 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".drop-counter" },
      { type: "exec", js: "document.querySelector('.drop-counter')?.scrollIntoView({ behavior: 'instant', block: 'center' })" },
      { type: "measure", id: "drop", sel: ".drop-counter", padPx: 10, waitMs: 400 },
      { type: "wait", ms: 8500 },
    ],
  },
];
