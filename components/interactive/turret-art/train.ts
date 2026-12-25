import { edgeOf, GLINT, INK, tone, type Finish } from "../illustration/materials";
import { kidney, type Tooth } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import {
  at,
  circle,
  disc,
  place,
  plus,
  polar,
  radians,
  shift,
  spread,
  TAU,
  times,
  trace,
  UP,
  type Axis,
  type Contour,
  type Flat,
  type Vec,
} from "../illustration/space";
import { BENCH_FACE, PLUG } from "./bench";
import {
  barrel,
  brushed,
  cable,
  CENTER,
  FACE,
  fall,
  gearOutline,
  HEADING,
  lathe,
  lines,
  openings,
  pathOf,
  PINION_ZERO,
  plate,
  roundShadow,
  screws,
  shadow,
  slab,
  toothed,
  Z,
  type Pinion,
  type Train,
} from "./layout";

/* The ring gear, the two pinions, and the encoders under them. */

/** Frame at an axis whose first direction points at an angle in degrees. */
const aimed = ({ o }: Axis, degrees: number): Axis => {
  const [c, s] = polar(1, degrees);
  return { o, u: [c, s, 0], v: [-s, c, 0], w: UP };
};

/** Everything under a pinion that stays still: rail, sliding carriage, encoder, cable, and graduated dial. */
export const mount = ({ finish, toward, axis, dial }: Pinion): Layer[] => {
  const rail = aimed(CENTER, toward);
  const carriage = aimed(axis, toward);
  const housing = Math.min(dial - 2, 32);
  const knob = 41;
  const side = finish === "amber" ? 1 : -1;
  // The cable leaves toward the plug at the front of the bench.
  const exit = radians(PINION_ZERO + side * 40);
  const start = at(axis, housing - 1, exit, 14.5);
  const plug: Vec = [-side * PLUG.x, PLUG.y, PLUG.z];
  const mark = (r: number, a: number) => at(axis, r, radians(a), Z.dialTop);
  const wedge = (3 * 360) / (TAU * dial);
  const marks = (step: number, length: number) =>
    spread(360 / step, PINION_ZERO).map((a): Contour => [mark(dial - 0.8, a), mark(dial - 0.8 - length, a)]);
  return [
    ...plate(rail, slab(178, 284, 11, 3), 0, Z.rail, "aluminum", { chamfer: 0.7 }),
    { d: pathOf([slab(200, 279, 2.6, 2.6).map((p) => place(rail, p, Z.rail))]), fill: tone("cavity", 0.3) },
    lines(
      Array.from({ length: 23 }, (_, i): Contour => {
        const x = 190 + i * 4;
        return [place(rail, [x, side * 10.2], Z.rail), place(rail, [x, side * (i % 5 ? 7.8 : 5.8)], Z.rail)];
      }),
      INK,
      0.5,
      0.7
    ),
    shadow([roundShadow(axis, dial, Z.dial, Z.dialTop, 0)], BENCH_FACE),
    ...plate(carriage, slab(-20, knob + 9, 14.5, 4), Z.rail, Z.carriage, "anodized", { chamfer: 0.8 }),
    ...lathe(
      shift(carriage, knob, 0),
      [
        [Z.carriage, 4],
        [Z.carriage + 2, 4],
        [Z.carriage + 2, 6],
        [Z.carriage + 6, 6],
        [Z.carriage + 7, 5],
      ],
      "steel"
    ),
    ...lathe(
      axis,
      [
        [Z.carriage, housing],
        [Z.carriage + 1.5, housing],
        [Z.carriage + 1.5, housing - 1.5],
        [Z.dial, housing - 1.5],
      ],
      "anodized"
    ),
    ...barrel(axis, housing - 1.2, 13, 16.5, finish),
    ...cable(
      start,
      plus(start, times([Math.cos(exit), Math.sin(exit), -0.35], 26)),
      plus(plug, [-side * 34, 0, 0]),
      plug,
      3.6
    ),
    ...lathe(
      axis,
      [
        [Z.dial, dial - 0.6],
        [Z.dial + 0.6, dial],
        [Z.dialTop - 0.6, dial],
        [Z.dialTop, dial - 0.6],
      ],
      "aluminum"
    ),
    lines(marks(10, 2.6), INK, 0.45, 0.65),
    lines(marks(90, 4.6), INK, 0.9, 0.85),
    {
      d: pathOf([
        [mark(dial - 6.6, PINION_ZERO), mark(dial - 0.8, PINION_ZERO - wedge), mark(dial - 0.8, PINION_ZERO + wedge)],
      ]),
      fill: INK,
    },
  ];
};

/** Hand under a pinion that reads the dial. It sits on the pinion's shaft, so it always lines up with the stripe. */
export const hand = ({ axis, dial, finish }: Pinion, angleDeg: number): Layer[] => {
  const tip = dial - 4;
  const outline: Flat[] = [
    [0, -2.6],
    [tip - 9, -2.6],
    [tip - 9, -5.8],
    [tip, 0],
    [tip - 9, 5.8],
    [tip - 9, 2.6],
    [0, 2.6],
  ];
  return plate(aimed(axis, angleDeg), outline, Z.dialTop, Z.dialTop + 1.4, finish, { chamfer: 0.3 });
};

/** Side of a toothed gear with a tooth centered at `start` degrees. */
const gearWall = (axis: Axis, count: number, tooth: Tooth, start: number, finish: Finish): Layer[] => [
  ...barrel(axis, tooth[0][0] - 0.2, Z.gear, Z.gearTop, "cavity"),
  ...toothed(axis, { count, tooth, phase: radians(start) }, Z.gear, Z.gearTop, finish).layers,
];

/** Sides of all three gears. They repeat with every tooth that passes, so only the fraction of a tooth matters. */
export const walls = ({ turret, tooth, pinions }: Train, passed: number): Layer[] => [
  ...gearWall(CENTER, turret, tooth, HEADING + (passed * 360) / turret, "aluminum"),
  ...pinions.flatMap(({ axis, teeth, tooth: own, finish }) =>
    gearWall(axis, teeth, own, PINION_ZERO - (passed * 360) / teeth, finish)
  ),
];

/** Outer face of a pinion's painted tooth, or nothing when it faces away. */
export const markedTooth = ({ axis, tip, tooth, finish }: Pinion, angleDeg: number): Layer[] => {
  const half = tooth[tooth.length - 1][1];
  const middle = radians(angleDeg);
  if (Math.sin(middle) > -0.05) return [];
  const corner = (side: number, z: number) => at(axis, tip, middle + side * half, z);
  return [
    {
      d: pathOf([[corner(-1, Z.gear), corner(1, Z.gear), corner(1, Z.gearTop), corner(-1, Z.gearTop)]]),
      fill: GLINT,
      stroke: edgeOf(finish),
      width: 0.3,
    },
  ];
};

/** Flat top of a turning part in its own plane, drawn once and turned as a whole. */
export interface Top {
  outline: string;
  /** Radius that the reflection spans. */
  tip: number;
  finish: Finish;
  details: readonly Layer[];
}

/** One tooth of a gear, with a stripe that leads to it from radius `from`. */
const paintedTooth = (tooth: Tooth, toward: number, from: number, half: number): string => {
  const [root] = tooth[0];
  const frame = aimed(CENTER, toward);
  const stripe = slab(from, root + 0.4, half, 0).map((p): Flat => {
    const [x, y] = place(frame, p, 0);
    return [x, y];
  });
  const side = (sign: number) => tooth.map(([r, a]) => polar(r, toward + (sign * a * 360) / TAU));
  return trace(stripe) + trace([...side(-1), ...side(1).reverse()]);
};

/** Openings through a turning part, in its own plane. */
type Windows = readonly Flat[][];
const cutouts = (windows: Windows) => windows.map((outline) => trace(outline)).join("");

/** Walls of a part's openings after it turns. Paint them before its top. */
const windowWalls = (axis: Axis, windows: Windows, turn: number, depth: number, finish: Finish) =>
  openings(aimed(axis, turn), windows, Z.gearTop - depth, Z.gearTop, finish);

const POCKETS = 12;
const WEB = (FACE.race + FACE.rim) / 2;
/** Pockets around the ring. The heading pointer takes the place of one. */
const RING_WINDOWS: Windows = spread(POCKETS, HEADING)
  .slice(1)
  .map((a) => kidney(WEB - 6.5, WEB + 6.5, radians(a), radians(8.4), 4));

/** Dark face that carries the heading pointer, with flush screws between its pockets. */
export const WEB_TOP: Top = {
  outline: disc([0, 0], FACE.rim) + disc([0, 0], FACE.race) + cutouts(RING_WINDOWS),
  tip: FACE.rim,
  finish: "anodized",
  details: (
    [
      [3.9, tone("cavity", 0.15)],
      [3, tone("steel", 0.72)],
      [1.5, tone("cavity", 0.1)],
    ] as const
  ).map(([r, fill]) => ({
    d: spread(POCKETS, HEADING + 180 / POCKETS)
      .map((a) => disc(polar(WEB, a), r))
      .join(""),
    fill,
  })),
};

/** Dark floor under the ring's pockets. */
export const WEB_FLOOR: Layer = {
  d: pathOf([circle(CENTER, FACE.rim, Z.gearTop), circle(CENTER, FACE.race, Z.gearTop)]),
  fill: tone("cavity", 0.1),
  hollow: true,
};

/** Walls of the ring's pockets. */
export const ringPockets = (angleDeg: number) => windowWalls(CENTER, RING_WINDOWS, angleDeg, 6, "anodized");

/** Top of the toothed rim. */
export const ringTop = ({ turret, tooth }: Train): Top => ({
  outline: trace(gearOutline(turret, tooth, HEADING)) + disc([0, 0], FACE.rim),
  tip: tooth[tooth.length - 1][0],
  finish: "aluminum",
  details: [
    ...[FACE.rim + 2, tooth[0][0] - 1.4].map((r) => ({
      d: disc([0, 0], r),
      stroke: tone("aluminum", 0.15),
      width: 0.45,
      opacity: 0.55,
    })),
    { d: paintedTooth(tooth, HEADING, FACE.rim + 5, 2.2), fill: GLINT, stroke: tone("cavity", 0.3), width: 0.35 },
  ],
});

const hubRadius = (tip: number) => Math.min(10, Math.max(2.4, tip * 0.24));

/** Lightening windows, for pinions with room for them. */
const pinionWindows = ({ tooth, tip }: Pinion): Windows => {
  const [root] = tooth[0];
  const count = root > 26 ? 5 : 0;
  return spread(count, PINION_ZERO + 36).map((a) => kidney(hubRadius(tip) + 5, root - 5, radians(a), radians(24), 3));
};

/** Walls of a pinion's windows. The dial and its hand show through them. */
export const pinionWalls = (pinion: Pinion, turn: number) =>
  windowWalls(pinion.axis, pinionWindows(pinion), turn, Z.gearTop - Z.gear, pinion.finish);

/** Top of a pinion with its white witness mark. */
export const pinionTop = (pinion: Pinion): Top => {
  const { teeth, tooth, tip, finish } = pinion;
  return {
    outline: trace(gearOutline(teeth, tooth, PINION_ZERO)) + cutouts(pinionWindows(pinion)),
    tip,
    finish,
    details: [
      { d: disc([0, 0], tooth[0][0] - 1), stroke: edgeOf(finish), width: 0.35, opacity: 0.6 },
      {
        d: paintedTooth(tooth, PINION_ZERO, hubRadius(tip) - 0.5, Math.min(4, Math.max(1.6, tip * 0.17))),
        fill: GLINT,
        stroke: edgeOf(finish),
        width: 0.35,
      },
    ],
  };
};

/** Collar and screw that hold a pinion on its shaft. */
export const hub = ({ axis, tip }: Pinion): Layer[] => {
  const r = hubRadius(tip);
  return [
    ...lathe(
      axis,
      [
        [Z.gearTop, r],
        [Z.gearTop + 1.6, r],
        [Z.gearTop + 2, r - 0.4],
      ],
      "steel"
    ),
    ...screws(axis, [[0, 0]], Z.gearTop + 2, r * 0.62, 1.2),
  ];
};

const POINTER: Flat[] = [
  [FACE.bore + 9, 0],
  [FACE.dial - 3, -2.4],
  [FACE.race + 1, -3],
  [FACE.race + 4, -8],
  [FACE.rim - 11, -8],
  [FACE.rim - 11, -13],
  [FACE.rim + 5, 0],
  [FACE.rim - 11, 13],
  [FACE.rim - 11, 8],
  [FACE.race + 4, 8],
  [FACE.race + 1, 3],
  [FACE.dial - 3, 2.4],
];

/** Raised white pointer bolted to the ring. It shows the turret's heading against the fixed dial. */
export const pointer = (angleDeg: number): Layer[] => {
  const axis = aimed(CENTER, HEADING + angleDeg);
  const top = Z.gearTop + 3;
  const cast = (p: Flat) => fall(place(axis, p, top), Z.gearTop);
  return [
    { d: pathOf([POINTER.map(cast)]), fill: INK, opacity: 0.35 },
    ...plate(axis, POINTER, Z.gearTop, top, "aluminum", { chamfer: 0.5 }),
    { d: pathOf([POINTER.map((p) => place(axis, p, top))]), fill: GLINT, opacity: 0.82 },
    ...screws(axis, [[WEB - 2, 0]], top, 2.6, 0.8),
  ];
};

/** Reflection across a gear's top, in its own plane before it turns. */
export const sheen = (finish: Finish) => brushed(finish, [0, 0, 0], [1, 0, 0]).ramp;
