import React from "react";
import { Composition, registerRoot, delayRender, continueRender, staticFile } from "remotion";
import "./kit/primitives.css";
import { Video } from "./Video";
import timeline from "./timeline.json";

// Chromium's hinted shaper inserts a phantom space before sentence-final
// periods in Schibsted Grotesk at caption sizes ("were ." for "were.").
// geometricPrecision forces the unhinted, design advances — punctuation
// renders tight again. Applied film-wide via the theme root class.
const style = document.createElement("style");
style.textContent = ".dr-theme { text-rendering: geometricPrecision; font-variant-numeric: normal; }";
document.head.appendChild(style);

// Load the product's real typefaces before any frame renders: Schibsted Grotesk
// and Geist Mono, straight from design/tokens.css (downloaded once into
// public/fonts so the render never depends on the network). One variable-range
// face per family: static per-weight faces made this Chromium hint each weight
// separately and insert a phantom space before sentence periods.
const fontFaces = [
  ["Schibsted Grotesk", "100 900", "fonts/schibsted-400.woff2"],
  ["Geist Mono", "100 900", "fonts/geistmono-500.woff2"],
];

const fontsHandle = delayRender("loading fonts");
Promise.all(
  fontFaces.map(([family, weight, file]) => {
    const face = new FontFace(family, `url(${staticFile(file)})`, { weight });
    return face.load().then((loaded) => {
      document.fonts.add(loaded);
    });
  }),
)
  .then(() => continueRender(fontsHandle))
  .catch(() => continueRender(fontsHandle));

const Root = () => (
  <Composition
    id="StackcheckDemo"
    component={Video}
    durationInFrames={timeline.frames}
    fps={timeline.fps}
    width={1920}
    height={1080}
  />
);

registerRoot(Root);
