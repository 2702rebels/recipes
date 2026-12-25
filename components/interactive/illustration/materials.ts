const token = (name: string) => `var(--color-${name})`;
/** Blend two theme colors using the given percentage of the first. */
export const mix = (a: string, percent: number, b: string) => `color-mix(in oklab, ${a} ${percent}%, ${b})`;
const METAL = token("metal");
const GRAPHITE = token("plot-graphite");
const GLINT_COLOR = token("plot-glint");
const INK_COLOR = token("tag-ink");
/** The two accent colors, for controls and plots that match a painted part. */
export const AMBER = token("plot-2");
export const BLUE = token("plot-4");

const painted = (color: string) =>
  ({
    ramp: [mix(color, 44, GRAPHITE), color, mix(color, 38, GLINT_COLOR)],
    edge: mix(color, 42, INK_COLOR),
    gloss: 0.9,
  }) as const;

/** Recolor one of the two paint slots without rebuilding the part geometry. */
export const paintVars = (slot: "amber" | "blue", color: string) => {
  const { ramp, edge } = painted(color);
  return {
    [`--${slot}-ramp-0`]: ramp[0],
    [`--${slot}-ramp-1`]: ramp[1],
    [`--${slot}-ramp-2`]: ramp[2],
    [`--${slot}-edge`]: edge,
  };
};

/** Surface finishes. Each ramp runs from shadow through even light to a highlight. Gloss scales the reflections. */
const FINISHES = {
  aluminum: { ramp: [mix(METAL, 34, GRAPHITE), METAL, mix(GLINT_COLOR, 90, METAL)], gloss: 1 },
  steel: { ramp: [mix(METAL, 8, GRAPHITE), mix(METAL, 66, GRAPHITE), mix(GLINT_COLOR, 80, METAL)], gloss: 1.15 },
  anodized: { ramp: [mix(GRAPHITE, 42, INK_COLOR), mix(GRAPHITE, 90, METAL), mix(METAL, 82, GRAPHITE)], gloss: 1.5 },
  rubber: { ramp: [INK_COLOR, mix(GRAPHITE, 82, INK_COLOR), mix(METAL, 46, GRAPHITE)], gloss: 0.7 },
  cavity: { ramp: [INK_COLOR, mix(GRAPHITE, 40, INK_COLOR), GRAPHITE], gloss: 0.4 },
  amber: painted(AMBER),
  blue: painted(BLUE),
} as const;

/** Surface material or paint used to select a shading ramp. */
export type Finish = keyof typeof FINISHES;

/** Strength of a finish's reflections. */
export const glossOf = (finish: Finish) => FINISHES[finish].gloss;

const STEPS = 24;

/** Color of a finish at a light level from 0 to 1, rounded so that similar faces share one color. */
export const tone = (finish: Finish, level: number) =>
  `var(--${finish}-${Math.round(Math.max(0, Math.min(1, level)) * STEPS)})`;

export const EDGE = "var(--edge)";
export const GLINT = "var(--glint)";
export const INK = "var(--ink)";

/** Outline color of a part. Painted parts keep a colored outline, so they glow instead of looking inked. */
export const edgeOf = (finish: Finish) => (finish === "amber" || finish === "blue" ? `var(--${finish}-edge)` : EDGE);

/** Custom properties for the root of a drawing. They all come from theme tokens, so the page theme recolors the art. */
export const FINISH_VARS = {
  "--edge": mix(GRAPHITE, 58, INK_COLOR),
  "--amber-edge": FINISHES.amber.edge,
  "--blue-edge": FINISHES.blue.edge,
  "--glint": GLINT_COLOR,
  "--ink": INK_COLOR,
  ...Object.fromEntries(
    Object.entries(FINISHES).flatMap(([name, { ramp }]) => [
      ...ramp.map((color, i) => [`--${name}-ramp-${i}`, color]),
      ...Array.from({ length: STEPS + 1 }, (_, step) => {
        const low = step <= STEPS / 2 ? 0 : 1;
        const share = Math.round((step / (STEPS / 2) - low) * 100);
        return [`--${name}-${step}`, mix(`var(--${name}-ramp-${low + 1})`, share, `var(--${name}-ramp-${low})`)];
      }),
    ])
  ),
};
