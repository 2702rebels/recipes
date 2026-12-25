import { INTAKE, type Point } from "@/lib/intake";

import { AMBER, EDGE, GLINT, INK, mix, tone } from "../illustration/materials";
import { place, polar, spread, TAU, upright, type Contour, type Flat, type Vec } from "../illustration/space";
import type { Layer } from "../illustration/solids";
import { around, bolt, drilled, rect, row, tube } from "./shapes";
import {
  barrel,
  brushed,
  CLOTH,
  crosswise,
  fall,
  lathe,
  lines,
  pathOf,
  plate,
  screws,
  shadow,
  toothed,
} from "./studio";

/* The parts that all three robots share: the floor with its ruler, the end of the frame, and the cut bumper. */

const GROUND = upright();
const REACH = INTAKE.maxGapMm;
const FLOOR = { x0: -338, x1: REACH + 22, back: 172, front: -190, bottom: -25 };
const level = (outline: readonly Flat[], z: number): Contour => outline.map(([x, y]): Vec => [x, y, z]);
const floorOutline = (inset: number) =>
  rect(FLOOR.x0 + inset, FLOOR.front + inset, FLOOR.x1 - inset, FLOOR.back - inset, Math.max(4, 22 - inset));
const FLOOR_FACE = [level(floorOutline(1.6), 0)];

/** The ruler is screwed to the near edge of the floor. */
const RULER = { top: -3, bottom: -21, face: -FLOOR.front + 2 };

const ruler = (): Layer[] => {
  const axis = crosswise(0, 0);
  const ticks = (step: number, length: number) =>
    lines(
      Array.from({ length: REACH / step + 1 }, (_, i): Contour => [
        place(axis, [i * step, RULER.top], RULER.face),
        place(axis, [i * step, RULER.top - length], RULER.face),
      ]),
      INK,
      step === 100 ? 1.2 : 0.6,
      step === 100 ? 0.95 : 0.7
    );
  return [
    ...plate(axis, rect(-12, RULER.bottom, REACH + 12, RULER.top, 2), -FLOOR.front, RULER.face, "aluminum", {
      chamfer: 0.5,
    }),
    ticks(20, 7),
    ticks(100, 14),
    ...screws(
      axis,
      [
        [-6.5, -12],
        [REACH + 6.5, -12],
      ],
      RULER.face,
      2.4,
      0.8
    ),
  ];
};

/** Mark across the floor below a plane that is parallel to the bumper face. It turns down the edge to the ruler. */
export const floorMark = (x: number, from: number, half: number) =>
  pathOf([
    [
      [x - half, -from, 0],
      [x + half, -from, 0],
      [x + half, FLOOR.front, 0],
      [x + half, FLOOR.front, RULER.top],
      [x - half, FLOOR.front, RULER.top],
      [x - half, FLOOR.front, 0],
    ],
  ]);

/** Display floor with a ruler. The white line lies straight below the bumper face. */
export const FLOOR_LAYERS: Layer[] = [
  ...Array.from({ length: 7 }, (_, i) => ({
    d: pathOf([level(floorOutline(i * 3 - 6), FLOOR.bottom - 6)]),
    fill: INK,
    opacity: 0.05,
  })),
  ...[
    [-300, -170],
    [40, -170],
    [FLOOR.x1 - 42, -170],
  ].flatMap(([x, y]) =>
    lathe(
      upright(x, y),
      [
        [FLOOR.bottom - 6, 13],
        [FLOOR.bottom, 13],
      ],
      "rubber"
    )
  ),
  ...plate(GROUND, floorOutline(0), FLOOR.bottom, 0, "anodized", {
    chamfer: 1.6,
    face: brushed("anodized", [FLOOR.x0, 0, 0], [FLOOR.x1, 0, 0]),
  }),
  { d: pathOf([level(floorOutline(8), 0)]), stroke: INK, width: 0.6, opacity: 0.6 },
  ...screws(
    GROUND,
    [
      [-322, -174],
      [-322, 156],
      [FLOOR.x1 - 20, 156],
    ],
    0,
    4,
    1.4
  ),
  shadow([[...level(rect(-318, -138, -4, 138, 6), 40)].map((p) => fall(p as Vec, 0))], FLOOR_FACE, 0.6),
  { d: floorMark(0, -160, 1.7), fill: GLINT },
  ...ruler(),
];

/** Shadow of the roller on the floor. It fades as the roller rises. */
export const rollerShadow = ({ x, z }: Point): Layer => {
  const half = INTAKE.radius * 0.95;
  const corners: Vec[] = [
    [x - half, -122, z],
    [x + half, -122, z],
    [x + half, 122, z],
    [x - half, 122, z],
  ];
  return shadow([corners.map((p) => fall(p, 0))], FLOOR_FACE, 0.55 / (1 + z / 160));
};

/** Frame rails are 2 by 1 inch tube. */
const RAIL = { z: 95.5, half: 25.4, inside: 104, outside: 130, rear: -325, front: -105.4 };
/** Top of the frame rails, where the uprights start. */
const DECK = RAIL.z + RAIL.half;

const sideRail = (s0: number, s1: number): Layer[] =>
  tube(crosswise(0, RAIL.z), [RAIL.rear, RAIL.front], RAIL.half, [s0, s1], "aluminum", [
    ...row(RAIL.rear + 14, RAIL.front - 12, 25, 11),
    ...row(RAIL.rear + 14, RAIL.front - 12, 25, -11),
  ]);

const wheel = (s0: number, s1: number): Layer[] => {
  const axis = crosswise(-190, 50.8);
  const pitch = TAU / 30;
  return [
    ...barrel(axis, 47.5, s0, s1, "rubber"),
    ...toothed(
      axis,
      {
        count: 30,
        tooth: [
          [47.5, 0.32 * pitch],
          [50.8, 0.24 * pitch],
        ],
      },
      s0,
      s1,
      "rubber"
    ).layers,
    ...lathe(
      axis,
      [
        [s1, 47.5],
        [s1 + 0.5, 47],
      ],
      "rubber"
    ),
    ...lathe(
      axis,
      [
        [s1, 37],
        [s1 + 2, 36],
      ],
      "aluminum"
    ),
    ...drilled(
      axis,
      spread(6, 15).map((a) => polar(24, a)),
      s1 + 2,
      6.5
    ),
    ...bolt(axis, [0, 0], s1 + 2, 9),
  ];
};

/** Corner of the drive frame with its belly pan and a wheel. */
export const CHASSIS: Layer[] = [
  ...sideRail(-RAIL.outside, -RAIL.inside),
  ...wheel(-92, -62),
  ...plate(GROUND, rect(RAIL.rear, -RAIL.inside, RAIL.front, RAIL.inside, 0), 72, 76, "anodized", { chamfer: 0 }),
  ...wheel(62, 92),
  ...sideRail(RAIL.inside, RAIL.outside),
  // The front rail is open at the cut end.
  ...plate(
    crosswise((RAIL.front + INTAKE.bumper.back) / 2, RAIL.z),
    rect(-12.7, -RAIL.half, 12.7, RAIL.half, 1.5),
    -RAIL.outside,
    RAIL.outside,
    "aluminum",
    { holes: [rect(-9.5, -RAIL.half + 3.2, 9.5, RAIL.half - 3.2, 1)] }
  ),
];

const METAL = "var(--color-metal)";
const PLYWOOD = mix(mix(AMBER, 45, "var(--color-fuel)"), 48, mix(GLINT, 30, METAL));
const FOAM = mix(GLINT, 62, METAL);

/** Half the length of the bumper. Its near end is cut to show how it is built. */
const BUMPER_S = 140;

/** Bumper with its near end cut open: cloth over two foam noodles on a plywood back. */
export const BUMPER: Layer[] = (() => {
  const { back, front, bottom, top } = INTAKE.bumper;
  const axis = crosswise(0, 0);
  const middle = (bottom + top) / 2;
  const profile = (inset: number) => {
    const r = 30 - inset;
    return around(
      [front - 30, bottom + 30, r],
      [front - 30, top - 30, r],
      [back + 3, bottom + 3, Math.max(0.5, 3 - inset)],
      [back + 3, top - 3, Math.max(0.5, 3 - inset)]
    );
  };
  const at = ([x, z]: Flat): Vec => [x, -BUMPER_S, z];
  const board: Flat[] = rect(back + 3, bottom + 3, back + 21, top - 3, 0);
  const noodles = [bottom + 37, top - 37];
  const run = (x: number, z: number): Contour => [
    [x, BUMPER_S, z],
    [x, -BUMPER_S, z],
  ];
  return [
    ...plate(axis, profile(0), -BUMPER_S, BUMPER_S, CLOTH, { chamfer: 0 }),
    // The cloth sinks a little between the two noodles.
    lines([run(front, middle)], INK, 2.6, 0.16),
    lines([run(front, middle)], INK, 1, 0.3),
    lines([run(front, middle + 26), run(front, middle - 40)], GLINT, 1.6, 0.13),
    { d: pathOf([profile(3).map(at)]), fill: tone("cavity", 0.25), stroke: INK, width: 0.4 },
    ...noodles.flatMap((z): Layer[] => [
      { d: pathOf([around([front - 32, z, 28]).map(at)]), fill: FOAM, stroke: EDGE, width: 0.5 },
      { d: pathOf([around([front - 32, z, 22]).map(at)]), stroke: EDGE, width: 0.35, opacity: 0.25 },
      { d: pathOf([around([front - 32, z, 8]).map(at)]), fill: tone("cavity", 0.4), stroke: EDGE, width: 0.5 },
    ]),
    { d: pathOf([board.map(at)]), fill: PLYWOOD, stroke: EDGE, width: 0.5 },
    lines(
      [6, 10, 14].map((x): Contour => [at([back + 3 + x, bottom + 3]), at([back + 3 + x, top - 3])]),
      EDGE,
      0.4,
      0.45
    ),
  ];
})();

/** Bar across the robot between the two sides. */
export const crossTie = (x: number, z: number, half = 12.7): Layer[] =>
  plate(crosswise(x, z), rect(-half, -half, half, half, 1.5), -RAIL.inside, RAIL.inside, "aluminum");

/** Both faces of one upright on the frame rail, from far to near, so other parts can sit between them. */
export const posts = (x: number, top: number, half: number): readonly [Layer[], Layer[]] => {
  const post = (s0: number, s1: number) =>
    tube(crosswise(x, DECK, 90), [0, top - DECK], half, [s0, s1], "aluminum", row(16, top - DECK - 14, 25));
  return [post(-RAIL.outside, -RAIL.inside), post(RAIL.inside, RAIL.outside)];
};

/** Rubber stop on a pin. A link rests against it at the end of its travel. */
export const stop = (x: number, z: number, [s0, s1]: Flat): Layer[] => [
  ...barrel(crosswise(x, z), 4, s0, s1, "steel"),
  ...lathe(
    crosswise(x, z),
    [
      [s0 + 2, 8],
      [s1 - 1, 8],
      [s1, 7],
    ],
    "rubber"
  ),
  ...screws(crosswise(x, z), [[0, 0]], s1, 3.4, 1),
];
