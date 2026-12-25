import {
  at,
  dot,
  facing,
  FRONT,
  plus,
  project,
  radians,
  RIGHT,
  TAU,
  times,
  unit,
  VIEW,
  type Axis,
  type Flat,
  type Vec,
} from "./space";

const token = (name: string) => `var(--color-${name})`;
const mix = (a: string, percent: number, b: string) => `color-mix(in oklab, ${a} ${percent}%, ${b})`;
const METAL = token("metal");
const GRAPHITE = token("plot-graphite");
const GLINT_COLOR = token("plot-glint");
const INK_COLOR = token("tag-ink");
export const DRIVE_COLOR = token("plot-2");
export const STEER_COLOR = token("plot-4");

const painted = (color: string) =>
  ({ ramp: [mix(color, 44, GRAPHITE), color, mix(color, 38, GLINT_COLOR)], gloss: 0.9 }) as const;

/** Surface finishes. The drive and steering paths each have their own color. Each ramp runs from shadow through even light to a highlight. Gloss scales the reflections. */
const FINISHES = {
  aluminum: { ramp: [mix(METAL, 34, GRAPHITE), METAL, mix(GLINT_COLOR, 90, METAL)], gloss: 1 },
  steel: { ramp: [mix(METAL, 8, GRAPHITE), mix(METAL, 66, GRAPHITE), mix(GLINT_COLOR, 80, METAL)], gloss: 1.15 },
  anodized: { ramp: [mix(GRAPHITE, 42, INK_COLOR), mix(GRAPHITE, 90, METAL), mix(METAL, 82, GRAPHITE)], gloss: 1.5 },
  rubber: { ramp: [INK_COLOR, mix(GRAPHITE, 82, INK_COLOR), mix(METAL, 46, GRAPHITE)], gloss: 0.7 },
  cavity: { ramp: [INK_COLOR, mix(GRAPHITE, 40, INK_COLOR), GRAPHITE], gloss: 0.4 },
  drive: painted(DRIVE_COLOR),
  steer: painted(STEER_COLOR),
} as const;

/** Surface material or paint used to select a shading ramp. */
export type Finish = keyof typeof FINISHES;

const STEPS = 24;

/** Color of a finish at a light level from 0 to 1, rounded so that similar faces share one color. */
export const tone = (finish: Finish, level: number) =>
  `var(--${finish}-${Math.round(Math.max(0, Math.min(1, level)) * STEPS)})`;

export const EDGE = "var(--edge)";
export const GLINT = "var(--glint)";
export const INK = "var(--ink)";

/** Outline color of a part. Colored parts keep a colored outline, so they glow instead of looking inked. */
export const edgeOf = (finish: Finish) => (finish === "drive" || finish === "steer" ? `var(--${finish}-edge)` : EDGE);

/** Custom properties for the root of the drawing. They all come from theme tokens, so the page theme recolors the art. */
export const FINISH_VARS = {
  "--edge": mix(GRAPHITE, 58, INK_COLOR),
  "--drive-edge": mix(DRIVE_COLOR, 42, INK_COLOR),
  "--steer-edge": mix(STEER_COLOR, 42, INK_COLOR),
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

const KEY = unit([-0.62, 0.5, 0.72]);
const FILL = unit([0.93, 0.28, 0.2]);
const EYE: Vec = [0, dot(VIEW, FRONT), VIEW[2]];

/** Studio light on a surface with normal n: a large key light at upper left and a strip light at the right. */
const lightOn = (n: Vec, gloss: number) => {
  const local: Vec = [dot(n, RIGHT), dot(n, FRONT), n[2]];
  const mirror = plus(times(local, 2 * dot(local, EYE)), times(EYE, -1));
  const key = Math.max(0, dot(local, KEY));
  const fill = Math.max(0, dot(local, FILL));
  const softbox = Math.max(0, dot(mirror, KEY)) ** 9;
  const strip = Math.max(0, dot(mirror, FILL)) ** 14;
  return 0.1 + 0.1 * Math.max(0, local[2]) + 0.48 * key + 0.13 * fill + gloss * (0.34 * softbox + 0.26 * strip);
};

/** Light level of a finish on a surface with normal n. */
const level = (finish: Finish, n: Vec) => lightOn(n, FINISHES[finish].gloss);

/** Color of a finish on a surface with normal n. */
export const lit = (finish: Finish, n: Vec, dim = 1) => tone(finish, level(finish, n) * dim);

/** Colors across the visible half of a round wall. Parts with the same finish and axis direction share one ramp. */
export interface Ramp {
  key: string;
  stops: readonly { offset: number; color: string }[];
}

/** Which walls of a toothed or plain round part a ramp lights. Flanks face mostly sideways, along the pitch circle. */
export type Wall = "tip" | "root" | "rise" | "fall";
const WALLS: Record<Wall, { turn: number; dim: number }> = {
  tip: { turn: 0, dim: 1 },
  root: { turn: 0, dim: 0.55 },
  rise: { turn: -TAU / 5.4, dim: 0.86 },
  fall: { turn: TAU / 5.4, dim: 0.86 },
};

const LIMBS = [-90, -70, -54, -40, -27, -13, 0, 13, 27, 40, 54, 70, 90].map(radians);

const rampFor = (axis: Axis, finish: Finish, wall: Wall): Ramp => {
  const isUpright = axis.w[2] === 1;
  const key = `${finish}-${wall}${isUpright ? "" : "-tilted"}`;
  const { near } = facing(axis);
  const { turn, dim } = WALLS[wall];
  const stops = LIMBS.map((a) => {
    const angle = near + a + turn;
    const normal = plus(times(axis.u, Math.cos(angle)), times(axis.v, Math.sin(angle)));
    return { offset: Math.round((1 + Math.sin(a)) * 500) / 1000, color: lit(finish, normal, dim) };
  });
  return { key, stops };
};

/** A ramp stretched between two points on the page. */
export interface Gradient {
  ramp: Ramp;
  from: Flat;
  to: Flat;
}

/** Gradient spanning the visible width of a cylinder at axial distance `s`. */
export const across = (axis: Axis, r: number, s: number, finish: Finish, wall: Wall = "tip"): Gradient => {
  const { near } = facing(axis);
  const limb = (side: number) => project(at(axis, r, near + (side * TAU) / 4, s));
  return { ramp: rampFor(axis, finish, wall), from: limb(-1), to: limb(1) };
};

const BRUSHED = [-0.09, 0.02, 0.13, 0.05, -0.04, 0.03, -0.1].map((shift, i, { length }) => ({
  offset: Math.round((100 * i) / (length - 1)) / 100,
  shift,
}));

/** Flat face that brightens from one point to another, for faces that reach into the shade of a part above. */
export const shaded = (key: string, finish: Finish, n: Vec, from: Vec, to: Vec): Gradient => ({
  ramp: { key, stops: [0.62, 0.95, 1.12].map((dim, i) => ({ offset: i / 2, color: lit(finish, n, dim) })) },
  from: project(from),
  to: project(to),
});

/** Soft reflection across a wide flat face that points up, between two points on the face. */
export const brushed = (finish: Finish, from: Vec, to: Vec, dim = 1): Gradient => {
  const base = level(finish, [0, 0, 1]) * dim;
  const key = `${finish}-brushed-${Math.round(dim * 100)}`;
  const ramp = {
    key,
    stops: BRUSHED.map(({ offset, shift }) => ({ offset, color: tone(finish, base + shift) })),
  };
  return { ramp, from: project(from), to: project(to) };
};
