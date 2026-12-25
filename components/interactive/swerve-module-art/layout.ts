import { MODULE_GEARS } from "@/lib/swerve-module";

import { EDGE, lit, tone } from "./finish";
import { polygon, type Layer } from "./solids";
import {
  arc,
  at,
  circle,
  dot,
  facing,
  FRONT,
  place,
  plus,
  radians,
  RIGHT,
  TAU,
  times,
  upright,
  VIEW,
  type Axis,
  type Contour,
  type Flat,
  type Vec,
} from "./space";

/*
 * Where things are. One unit is a twentieth of an inch, so the wheel is 4 in across and the hex shaft is 1/2 in.
 * The steering axis is the z axis, and the wheel's center is the origin.
 */

export const [DRIVE_PINION, DRIVE_GEAR] = MODULE_GEARS.drive;
export const [STEER_PINION, STEER_GEAR] = MODULE_GEARS.steer;
export const [BEVEL_PINION, BEVEL_GEAR] = MODULE_GEARS.bevel;

/** Tooth size: pitch diameter divided by the number of teeth. */
export const SPUR_MODULE = 2;
export const BEVEL_MODULE = 1.6;

/** Teeth on each gear of the 1:1 pair that carries the drive over the tire. */
export const TRANSFER = 16;
/** Distance from the steering axis to the drive shaft beside the wheel. */
export const SIDE = SPUR_MODULE * TRANSFER;

/** Heights of the horizontal levels, from the bench up. */
export const Z = {
  foot: -58,
  baseBottom: -52.5,
  baseTop: -43.5,
  transfer: 42.5,
  transferTop: 50.5,
  crown: 52,
  crownTop: 58.5,
  race: 61.5,
  raceTop: 68.5,
  deck: 61,
  deckTop: 69,
  ring: 78,
  ringTop: 86,
  drive: 94,
  driveTop: 102,
  bridge: 113,
  bridgeTop: 118,
};

/** Direction from the steering axis to each motor, in degrees. */
export const DRIVE_ANGLE = 100;
export const STEER_ANGLE = 0;

/** Point in a part's local plane, measured counterclockwise from its first axis. */
export const polar = (r: number, degrees: number): Flat => [
  r * Math.cos(radians(degrees)),
  r * Math.sin(radians(degrees)),
];

export const CENTER = upright();
export const DRIVE_MOTOR = upright(...polar((SPUR_MODULE * (DRIVE_PINION + DRIVE_GEAR)) / 2, DRIVE_ANGLE));
export const STEER_MOTOR = upright(...polar((SPUR_MODULE * (STEER_PINION + STEER_GEAR)) / 2, STEER_ANGLE));

export const UP: Vec = [0, 0, 1];

/** Evenly spaced angles around a circle, in degrees. */
export const spread = (count: number, start = 0) => Array.from({ length: count }, (_, i) => start + (i * 360) / count);

/** Parallel axis offset in the part's local plane. */
export const shift = (axis: Axis, x: number, y: number): Axis => ({ ...axis, o: place(axis, [x, y], 0) });

/** Socket head screws standing on a face at distance s. */
export const screws = (axis: Axis, points: readonly Flat[], s: number, r = 2.6, height = 2): Layer[] => {
  const heads = points.map(([x, y]) => shift(axis, x, y));
  const out = dot(VIEW, axis.w) > 0 ? 1 : -1;
  const top = s + out * height;
  const { near } = facing(axis);
  const [a, b] = [near - TAU / 4, near + TAU / 4];
  return [
    {
      shape: heads.map((head): Contour => [arc(head, r, s, a, b), arc(head, r, top, b, a)]),
      fill: tone("anodized", 0.42),
      edge: EDGE,
      width: 0.3,
    },
    {
      shape: heads.map((head) => circle(head, r, top)),
      fill: lit("steel", times(axis.w, out), 0.95),
      edge: EDGE,
      width: 0.3,
    },
    {
      shape: heads.map((head): Contour => polygon(6, r * 0.52).map((p) => place(head, p, top))),
      fill: tone("cavity", 0.2),
    },
  ];
};

/** Painted stripe along a radius of a flat face. */
export const stripe = (axis: Axis, r0: number, r1: number, s: number, angle: number, half: number): Contour => {
  const [c, k] = [Math.cos(angle), Math.sin(angle)];
  return [
    [r0, -half],
    [r1, -half],
    [r1, half],
    [r0, half],
  ].map(([r, x]) => place(axis, [r * c - x * k, r * k + x * c], s));
};

/** Faint concentric marks left by turning a face on a lathe. */
export const turning = (axis: Axis, radii: readonly number[], s: number, opacity = 0.28): Layer => ({
  shape: radii.map((r) => circle(axis, r, s)),
  edge: EDGE,
  width: 0.25,
  opacity,
});

/** How far a shadow moves for each unit it falls: to the right and toward the back. */
const SLANT = plus(times(RIGHT, 0.5), times(FRONT, -0.1));

/** Where the shadow of a point lands on the level at height z. */
export const fall = (p: Vec, z: number): Vec => {
  const landed = plus(p, times(SLANT, p[2] - z));
  return [landed[0], landed[1], z];
};

/** Shadow of an upright cylinder on the level at z. The cylinder runs from `bottom` to `top`. */
export const roundShadow = ({ o }: Axis, r: number, bottom: number, top: number, z: number): Contour => {
  const [x0, y0] = fall([o[0], o[1], bottom], z);
  const [x1, y1] = fall([o[0], o[1], top], z);
  const along = Math.atan2(SLANT[1], SLANT[0]);
  return [
    arc(upright(x0, y0), r, z, along + TAU / 4, along + (3 * TAU) / 4),
    arc(upright(x1, y1), r, z, along - TAU / 4, along + TAU / 4),
  ];
};

/** Shadows that fall together on one metal face. */
export const shadow = (shape: readonly Contour[], clip: readonly Contour[], opacity = 0.42): Layer => ({
  shape,
  fill: EDGE,
  opacity,
  clip,
});

/** 45° hatching for a cut rectangular face between two radii. */
export const hatch = (axis: Axis, angle: number, r0: number, r1: number, s0: number, s1: number, gap: number) => {
  const rows: Contour[] = [];
  for (let r = r0 - (s1 - s0) + gap; r < r1; r += gap) {
    const low = Math.max(r, r0);
    const high = Math.min(r + s1 - s0, r1);
    rows.push([at(axis, low, angle, s0 + low - r), at(axis, high, angle, s0 + high - r)]);
  }
  return rows;
};
