// Act 3 live capture — the real product at http://localhost:5173, one shared
// browser session across scenes so the demo flows like one sitting.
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
      { type: "wait", ms: 2600 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".report-shell" },
      { type: "wait", ms: 8200 },
    ],
  },
  {
    name: "s-b",
    session: "demo",
    actions: [
      { type: "waitFor", sel: ".stamp" },
      { type: "wait", ms: 3000 },
      { type: "click", sel: ".notes-details summary" },
      { type: "wait", ms: 4200 },
      { type: "scrollIntoView", sel: ".quote-text" },
      { type: "wait", ms: 6500 },
      { type: "hover", sel: ".verified-line" },
      { type: "wait", ms: 4300 },
    ],
  },
  {
    name: "s-c",
    session: "demo",
    actions: [
      { type: "click", sel: ".recovery-link" },
      { type: "wait", ms: 1600 },
      { type: "click", sel: ".repin .secondary-button" },
      { type: "wait", ms: 2400 },
      { type: "goto", url: URL },
      { type: "waitFor", sel: ".report-shell" },
      { type: "wait", ms: 8200 },
    ],
  },
  {
    name: "s-d1",
    session: "demo",
    actions: [
      { type: "scrollIntoView", sel: ".service-dispute" },
      { type: "wait", ms: 3200 },
      { type: "hover", sel: ".dispute-side .mini-quote" },
      { type: "wait", ms: 10500 },
    ],
  },
  {
    name: "s-d2",
    session: "demo",
    actions: [
      { type: "click", sel: ".quiet-button" },
      { type: "waitFor", sel: "#compose" },
      { type: "fill", sel: "#compose", text: REPRESENTATIVE },
      { type: "wait", ms: 1200 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".report-shell" },
      { type: "scrollIntoView", sel: ".service-weak" },
      { type: "wait", ms: 3200 },
      { type: "hover", sel: ".service-weak .mini-quote" },
      { type: "wait", ms: 6200 },
    ],
  },
  {
    name: "s-d3",
    session: "demo",
    actions: [
      { type: "click", sel: ".quiet-button" },
      { type: "waitFor", sel: "#compose" },
      { type: "fill", sel: "#compose", text: SEEDED },
      { type: "wait", ms: 1400 },
      { type: "click", sel: ".primary-button" },
      { type: "waitFor", sel: ".drop-counter" },
      { type: "scrollIntoView", sel: ".drop-counter" },
      { type: "wait", ms: 10500 },
    ],
  },
];
