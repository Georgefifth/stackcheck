import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import {
  ThemeRoot,
  PhotoOpening,
  FlowDiagram,
  CameraStage,
  SpotlightCallout,
  MetricFlip,
  StepRail,
  CaptionBar,
} from "./kit/primitives";
import timeline from "./timeline.json";

// Swiss-Signal warm paper — the exact product palette from design/tokens.css.
const THEME = {
  bg: "#F7F5F0",
  surface: "#FFFFFF",
  ink: "#1C1A15",
  muted: "#6D695D",
  accent: "#B32A18",
  accentSoft: "#FBEAE6",
  warn: "#8A5A08",
  warnSoft: "#F5ECDB",
  rule: "#E4E0D6",
  stageBg: "#EFEDE6",
  stageInk: "#1C1A15",
  fontDisplay: '"Schibsted Grotesk", sans-serif',
  fontSans: '"Schibsted Grotesk", sans-serif',
  fontMono: '"Geist Mono", monospace',
};

const B = Object.fromEntries(timeline.beats.map((b) => [b.id, b]));

const STEPS = [
  "Paste a compose file",
  "One click",
  "Read the evidence",
  "Recover safely",
  "Decide with proof",
];

function LiveBeat({ id, chapter, detail, activeIndex, zoomKeyframes, clicks, children }) {
  const beat = B[id];
  return (
    <Sequence from={beat.from} durationInFrames={beat.frames} name={id}>
      <CameraStage
        brand="Stackcheck"
        chapter={chapter}
        urlBar="localhost:5173"
        videoSrc={`clip-${id}.mp4`}
        zoomKeyframes={zoomKeyframes}
        clickFrames={clicks || []}
        rail={
          <StepRail steps={STEPS} activeIndex={activeIndex} headline={chapter} detail={detail} />
        }
      >
        {children}
      </CameraStage>
      <Audio src={staticFile(`audio/${id}.mp3`)} />
    </Sequence>
  );
}

export const Video = () => {
  return (
    <ThemeRoot theme={THEME}>
      {/* Act 1 — the pain, on a real photo of the machine it happens to */}
      <Sequence from={B["photo-open"].from} durationInFrames={B["photo-open"].frames} name="photo-open">
        <PhotoOpening
          brand="Stackcheck"
          kicker="For anyone who runs a homelab"
          headline={'The release notes say \u201cbugfixes\u201d.'}
          subline="The issue tracker says what actually broke. It is filed by people who upgraded before you."
          image="opening.jpg"
          credit="Photo: Jemimus (CC BY, via Openverse)"
          durationFrames={B["photo-open"].frames}
        />
        <Audio src={staticFile("audio/photo-open.mp3")} />
      </Sequence>

      {/* Act 2 — truthful architecture, animated in narration order */}
      <Sequence from={B.flow.from} durationInFrames={B.flow.frames} name="flow">
        <AbsoluteFill>
          <FlowDiagram
            brand="Stackcheck"
            kicker="How the check works"
            headline="From compose pins to filed evidence"
            stackPills={["React + Vite — browser", "Node + Express — our server", "Verified fixture store", "Optional GitHub token"]}
            regions={[
              {
                phase: "Browser",
                title: "Compose YAML",
                body: "Exact image pins, pasted in or preloaded as the labelled example.",
                code: "image: jellyfin/jellyfin:12.3",
                delay: 6,
              },
              {
                phase: "Our server",
                title: "Version Matcher",
                body: "Each pin is matched to real issue reports inside its version range — never repo-wide.",
                code: "12.3 covers 12.4",
                delay: 48,
              },
              {
                phase: "Our server",
                title: "Quote-or-Drop Gate",
                body: "A claim renders only if its quote is verbatim in the stored raw source. The rest are dropped and counted.",
                code: "quote is part of source",
                delay: 96,
              },
              {
                phase: "Browser",
                title: "Verdict + Re-Pin Card",
                body: "What maintainers concluded, both sides of any dispute, and the exact tag to return to.",
                code: "stay on jellyfin/jellyfin:12.3",
                delay: 150,
              },
            ]}
            arrows={[
              { label: "pins", delay: 40 },
              { label: "reports", delay: 88 },
              { label: "kept claims", delay: 140 },
            ]}
          />
          <div
            style={{
              position: "absolute",
              bottom: 150,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              gap: 28,
            }}
          >
            <Sequence from={430} durationInFrames={B.flow.frames - 430} layout="none">
              <MetricFlip label="issue candidates audited" value="50" keyPrefix="m50" />
            </Sequence>
            <Sequence from={455} durationInFrames={B.flow.frames - 455} layout="none">
              <MetricFlip label="tied to an upgrade" value="24" keyPrefix="m24" />
            </Sequence>
            <Sequence from={480} durationInFrames={B.flow.frames - 480} layout="none">
              <MetricFlip label="survived maintainer scrutiny" value="21" keyPrefix="m21" />
            </Sequence>
          </div>
        </AbsoluteFill>
        <Audio src={staticFile("audio/flow.mp3")} />
      </Sequence>

      {/* Act 3 — the real product, one sitting */}

      <LiveBeat
        id="s-a"
        chapter="One click"
        detail="No account. No token. Saved data, labelled as of 2026-12-02."
        activeIndex={1}
        zoomKeyframes={[
          { fromFrame: 86, toFrame: 230, scale: 1.3, originX: 37, originY: 70 },
        ]}
        clicks={[112]}
      >
        <SpotlightCallout
          xPct={23}
          yPct={64}
          wPct={28}
          hPct={16}
          label="One click — report in 99 ms"
          tagPosition="top"
          fromFrame={86}
          toFrame={225}
        />
      </LiveBeat>

      <LiveBeat
        id="s-b"
        chapter="The evidence"
        detail="Count, red stamp, the full release notes, and quotes checked word for word."
        activeIndex={2}
        zoomKeyframes={[
          { fromFrame: 60, toFrame: 240, scale: 1.25, originX: 54, originY: 33 },
          { fromFrame: 250, toFrame: 470, scale: 1.3, originX: 50, originY: 64 },
          { fromFrame: 485, toFrame: 645, scale: 1.3, originX: 50, originY: 74 },
        ]}
        clicks={[110]}
      >
        <SpotlightCallout
          xPct={38}
          yPct={24}
          wPct={32}
          hPct={17}
          label="Not in the release notes"
          tagPosition="top"
          fromFrame={64}
          toFrame={240}
        />
        <SpotlightCallout
          xPct={30}
          yPct={58}
          wPct={40}
          hPct={26}
          label="Their exact words, each linked"
          tagPosition="top"
          fromFrame={275}
          toFrame={465}
        />
      </LiveBeat>

      <LiveBeat
        id="s-c"
        chapter="Recover safely"
        detail="The re-pin step names the tag to return to. One click copies it."
        activeIndex={3}
        zoomKeyframes={[
          { fromFrame: 6, toFrame: 58, scale: 1.2, originX: 51, originY: 26 },
          { fromFrame: 60, toFrame: 235, scale: 1.3, originX: 31, originY: 53 },
          { fromFrame: 310, toFrame: 468, scale: 1.15, originX: 42, originY: 25 },
        ]}
        clicks={[14, 82]}
      >
        <SpotlightCallout
          xPct={8}
          yPct={41}
          wPct={46}
          hPct={21}
          label="One click copies the re-pin step"
          tagPosition="top"
          fromFrame={64}
          toFrame={238}
        />
        <SpotlightCallout
          xPct={16}
          yPct={10}
          wPct={52}
          hPct={20}
          label="Reload: same report, same compose"
          tagPosition="top"
          fromFrame={330}
          toFrame={462}
        />
      </LiveBeat>

      <LiveBeat
        id="s-d1"
        chapter="Both sides"
        detail="A live dispute, quoted and linked. Stackcheck does not pick a winner."
        activeIndex={4}
        zoomKeyframes={[
          { fromFrame: 40, toFrame: 430, scale: 1.25, originX: 50, originY: 50 },
        ]}
        clicks={[]}
      >
        <SpotlightCallout
          xPct={26}
          yPct={33}
          wPct={48}
          hPct={33}
          label="Reporter and maintainer, verbatim"
          tagPosition="top"
          fromFrame={60}
          toFrame={430}
        />
      </LiveBeat>

      <LiveBeat
        id="s-d2"
        chapter="Weak signals stay weak"
        detail="Maintainer-rejected reports render with the verdict, never as confirmed breaks."
        activeIndex={4}
        zoomKeyframes={[
          { fromFrame: 120, toFrame: 400, scale: 1.28, originX: 50, originY: 46 },
        ]}
        clicks={[15, 30, 88]}
      >
        <SpotlightCallout
          xPct={22}
          yPct={30}
          wPct={54}
          hPct={30}
          label="Rejected by maintainers — weak signals only"
          tagPosition="top"
          fromFrame={150}
          toFrame={425}
        />
      </LiveBeat>

      <LiveBeat
        id="s-d3"
        chapter="The quote gate"
        detail="A seeded corrupted quote is dropped and counted — a real gate decision."
        activeIndex={4}
        zoomKeyframes={[
          { fromFrame: 90, toFrame: 330, scale: 1.35, originX: 32, originY: 66 },
        ]}
        clicks={[13, 24, 82]}
      >
        <SpotlightCallout
          xPct={10}
          yPct={62}
          wPct={48}
          hPct={13}
          label="One corrupted quote: dropped and counted"
          tagPosition="top"
          fromFrame={110}
          toFrame={410}
        />
      </LiveBeat>

      {/* Closing takeaway */}
      <Sequence from={B.closing.from} durationInFrames={B.closing.frames} name="closing">
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            background: "var(--demo-bg)",
          }}
        >
          <div style={{ textAlign: "center", maxWidth: 1240, padding: "0 80px" }}>
            <h1
              style={{
                fontFamily: "var(--demo-font-display)",
                fontSize: 84,
                lineHeight: 1.12,
                letterSpacing: "-0.03em",
                color: "var(--demo-ink)",
              }}
            >
              Paste a compose file. Know what broke before you bump a tag.
            </h1>
            <p
              style={{
                marginTop: 36,
                fontSize: 32,
                color: "var(--demo-muted)",
                fontFamily: "var(--demo-font-sans)",
              }}
            >
              Stackcheck — every claim quoted and checked word for word, or dropped.
            </p>
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 56,
              left: 72,
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: "var(--demo-font-display)",
              fontWeight: 700,
              fontSize: 28,
              color: "var(--demo-ink)",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="0" y="0" width="24" height="24" rx="5" fill="var(--demo-ink)" />
              <path
                d="M6.5 12.5 L10.5 16.5 L17.5 7.5"
                fill="none"
                stroke="var(--demo-bg)"
                strokeWidth="2.8"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
            Stackcheck
          </div>
        </AbsoluteFill>
        <Audio src={staticFile("audio/closing.mp3")} />
      </Sequence>

      {/* Captions live in the bottom safe zone over everything */}
      <CaptionBar captions={timeline.captions} fps={timeline.fps} />
    </ThemeRoot>
  );
};
