import { GLINT, tone, type Finish } from "../illustration/materials";
import { hull, rounded } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import { arc, circle, polar, shift, spread, TAU, type Axis, type Contour, type Flat } from "../illustration/space";
import { facing, lathe, lines, pathOf, plate, screws } from "./studio";

/** Circle in the side view, as x, y, and radius. */
export type Round = readonly [number, number, number];

/** Outline of a band stretched around circles: a belt, a link, or a plate with round corners. */
export const around = (...circles: readonly Round[]) =>
  hull(
    circles.flatMap(([x, y, r]) =>
      spread(r > 15 ? 36 : 20).map((a): Flat => {
        const [px, py] = polar(r, a);
        return [x + px, y + py];
      })
    ),
    1e-6
  );

/** Rectangle between two corners. */
export const rect = (x0: number, y0: number, x1: number, y1: number, r = 2): Flat[] =>
  rounded(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    r,
    3
  );

/** Evenly spaced points along the middle of a bar. */
export const row = (x0: number, x1: number, pitch: number, y = 0): Flat[] => {
  const count = Math.max(1, Math.round((x1 - x0) / pitch));
  return Array.from({ length: count + 1 }, (_, i): Flat => [x0 + ((x1 - x0) * i) / count, y]);
};

/** Round holes in a face at distance s. The light catches the lower lip. */
export const drilled = (axis: Axis, points: readonly Flat[], s: number, r: number): Layer[] => {
  const holes = (x: number, y: number) => pathOf(points.map((p) => circle(shift(axis, p[0] + x, p[1] + y), r, s)));
  return [
    { d: holes(0.8, -0.9), fill: GLINT, opacity: 0.5 },
    { d: holes(0, 0), fill: tone("cavity", 0.12) },
  ];
};

/** Line around the side of a round part that faces the viewer. */
export const band = (axis: Axis, r: number, s: number): Contour => {
  const { near } = facing(axis);
  return [arc(axis, r, s, near - TAU / 4, near + TAU / 4)];
};

/** Tube along the local x axis, with holes in the side that faces the viewer. */
export const tube = (
  axis: Axis,
  [x0, x1]: Flat,
  half: number,
  [s0, s1]: Flat,
  finish: Finish,
  holes: readonly Flat[]
): Layer[] => [
  ...plate(axis, rect(x0, -half, x1, half), s0, s1, finish),
  ...drilled(axis, holes, s1, half * 0.2 + 1.2),
];

/** Belt around two pulleys. Paint it before their faces. */
export const belt = (axis: Axis, pulleys: readonly Round[], [s0, s1]: Flat): Layer[] =>
  plate(axis, around(...pulleys.map(([x, y, r]): Round => [x, y, r + 4])), s0, s1, "rubber", {
    holes: [around(...pulleys)],
    chamfer: 0,
  });

/** Face of a belt pulley. Its holes show how far it has turned. */
export const pulley = (axis: Axis, r: number, s: number): Layer[] => [
  ...lathe(
    axis,
    [
      [s, r],
      [s + 1.4, r],
      [s + 2, r - 0.6],
    ],
    "aluminum"
  ),
  ...(r > 20
    ? drilled(
        axis,
        spread(5).map((a) => polar(r * 0.62, a)),
        s + 2,
        r * 0.2
      )
    : []),
  ...bolt(axis, [0, 0], s + 2, r * 0.3 + 1),
];

/** Shaft end or pivot: a steel collar with a socket screw in it. */
export const bolt = (axis: Axis, [x, y]: Flat, s: number, r: number): Layer[] => {
  const own = shift(axis, x, y);
  return [
    ...lathe(
      own,
      [
        [s, r],
        [s + 2.2, r],
        [s + 3, r - 0.8],
      ],
      "steel"
    ),
    ...screws(own, [[0, 0]], s + 3, r * 0.56, 1.6),
  ];
};

/** Brushless motor with its face at distance s, seen past the plate that holds it. */
export const motor = (axis: Axis, s: number): Layer[] => [
  ...lathe(
    axis,
    [
      [s - 68, 24],
      [s - 66, 29],
      [s - 3, 29],
      [s, 27],
    ],
    "anodized"
  ),
  lines(
    [10, 14, 18, 22, 26, 30, 34].map((back) => band(axis, 29, s - 34 - back)),
    tone("cavity", 0),
    0.5,
    0.8
  ),
  lines([band(axis, 29, s - 12)], GLINT, 0.4, 0.35),
  ...screws(
    axis,
    spread(6, 30).map((a) => polar(23, a)),
    s,
    2.6,
    1
  ),
];
