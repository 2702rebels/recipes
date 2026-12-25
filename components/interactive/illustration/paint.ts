import { glossOf, tone, type Finish } from "./materials";
import { at, dot, plus, radians, TAU, times, unit, UP, type Axis, type Camera, type Flat, type Vec } from "./space";

/** Light from far away. */
interface Lamp {
  /** Unit vector toward the lamp. */
  from: Vec;
  diffuse: number;
  /** Strength of its reflection, and how tightly the reflection is focused. */
  gleam?: number;
  focus?: number;
}

/** Light level, near the range 0 to 1, on a surface with normal n seen from `view`. Gloss scales the reflections. */
export const lightFrom =
  (view: Vec, ambient: number, lamps: readonly Lamp[]) =>
  (n: Vec, gloss = 1) => {
    const mirror = plus(times(n, 2 * dot(n, view)), times(view, -1));
    return lamps.reduce(
      (sum, { from, diffuse, gleam = 0, focus = 1 }) =>
        sum + diffuse * Math.max(0, dot(n, from)) + gloss * gleam * Math.max(0, dot(mirror, from)) ** focus,
      ambient
    );
  };

/** Colors along one direction. */
export interface Ramp {
  /** Names the ramp. Ramps with the same key in one drawing must have the same stops. */
  key: string;
  stops: readonly { offset: number; color: string }[];
  /** Direction across the bounding box of a shape filled with the bare ramp, as x1, y1, x2, y2. */
  box?: readonly [number, number, number, number];
}

/** A ramp stretched between two points on the page. */
export interface Gradient {
  ramp: Ramp;
  from: Flat;
  to: Flat;
}

/** Colors across the visible half of a round wall, sampled at `limbs` radians to each side of its nearest ridge. */
export const roundStops = (near: number, { u, v }: Axis, limbs: readonly number[], color: (normal: Vec) => string) =>
  limbs.map((limb) => ({
    offset: Math.round((1 + Math.sin(limb)) * 500) / 1000,
    color: color(plus(times(u, Math.cos(near + limb)), times(v, Math.sin(near + limb)))),
  }));

const LIMBS = [-90, -70, -54, -40, -27, -13, 0, 13, 27, 40, 54, 70, 90].map(radians);

/** Which walls of a toothed or plain round part a ramp lights. Flanks face mostly sideways, along the pitch circle. */
export type Wall = "tip" | "root" | "rise" | "fall";
const WALLS: Record<Wall, { turn: number; dim: number }> = {
  tip: { turn: 0, dim: 1 },
  root: { turn: 0, dim: 0.55 },
  rise: { turn: -TAU / 5.4, dim: 0.86 },
  fall: { turn: TAU / 5.4, dim: 0.86 },
};

const BRUSHED = [-0.09, 0.02, 0.13, 0.05, -0.04, 0.03, -0.1].map((shift, i, { length }) => ({
  offset: Math.round((100 * i) / (length - 1)) / 100,
  shift,
}));

/** Studio light for one camera, and the paints that depend on it. */
export const paintsFor = ({ right, front, view, facing, project }: Camera) => {
  const toward = (x: number, y: number, z: number) => unit(plus(plus(times(right, x), times(front, y)), times(UP, z)));
  /** A large key light at upper left, a strip light at the right, and a weak sky. */
  const light = lightFrom(view, 0.1, [
    { from: toward(-0.62, 0.5, 0.72), diffuse: 0.48, gleam: 0.34, focus: 9 },
    { from: toward(0.93, 0.28, 0.2), diffuse: 0.13, gleam: 0.26, focus: 14 },
    { from: UP, diffuse: 0.1 },
  ]);

  /** Color of a finish on a surface with normal n. */
  const lit = (finish: Finish, n: Vec, dim = 1) => tone(finish, light(n, glossOf(finish)) * dim);

  const rampFor = (axis: Axis, finish: Finish, wall: Wall): Ramp => {
    const { turn, dim } = WALLS[wall];
    return {
      key: `${finish}-${wall}${axis.w[2] === 1 ? "" : "-tilted"}`,
      stops: roundStops(facing(axis).near + turn, axis, LIMBS, (normal) => lit(finish, normal, dim)),
    };
  };

  /** Gradient spanning the visible width of a cylinder at axial distance `s`. */
  const across = (axis: Axis, r: number, s: number, finish: Finish, wall: Wall = "tip"): Gradient => {
    const { near } = facing(axis);
    const limb = (side: number) => project(at(axis, r, near + (side * TAU) / 4, s));
    return { ramp: rampFor(axis, finish, wall), from: limb(-1), to: limb(1) };
  };

  /** Flat face that brightens from one point to another, for faces that reach into the shade of a part above. */
  const shaded = (key: string, finish: Finish, n: Vec, from: Vec, to: Vec): Gradient => ({
    ramp: { key, stops: [0.62, 0.95, 1.12].map((dim, i) => ({ offset: i / 2, color: lit(finish, n, dim) })) },
    from: project(from),
    to: project(to),
  });

  /** Soft reflection across a wide flat face that points up, between two points on the face. */
  const brushed = (finish: Finish, from: Vec, to: Vec, dim = 1): Gradient => {
    const base = light(UP, glossOf(finish)) * dim;
    return {
      ramp: {
        key: `${finish}-brushed-${Math.round(dim * 100)}`,
        stops: BRUSHED.map(({ offset, shift }) => ({ offset, color: tone(finish, base + shift) })),
      },
      from: project(from),
      to: project(to),
    };
  };

  return { lit, across, shaded, brushed };
};
