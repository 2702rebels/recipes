import { EDGE, edgeOf, GLINT, INK, tone } from "../illustration/materials";
import { polygon, rounded } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import {
  arc,
  at,
  circle,
  place,
  polar,
  radians,
  spread,
  TAU,
  upright,
  type Contour,
  type Flat,
} from "../illustration/space";
import {
  bore,
  brushed,
  CENTER,
  FACE,
  fall,
  HEADING,
  lathe,
  lines,
  pathOf,
  plate,
  RING,
  screws,
  shadow,
  slab,
  spheres,
  turning,
  Z,
} from "./layout";

/* The bench, the open center, and the fixed dial inside the bearing. Only the bearing balls move. */

const level = (outline: readonly Flat[], z: number, axis = CENTER): Contour => outline.map((p) => place(axis, p, z));

/** Bench outline, widest where the two encoder rails end. The ring hides its back edge. */
const benchOutline = (inset: number): Flat[] => {
  const side: Flat[] = [
    [208 - inset * 0.4, inset - 205],
    [286 - inset, inset * 0.6 - 150],
    [286 - inset, -80 - inset * 0.3],
    [165 - inset, 140 - inset],
  ];
  return rounded([...side, ...side.map(([x, y]): Flat => [-x, y]).reverse()], Math.max(3, 14 - inset), 5);
};
/** Radius of the hole through the bench. */
const HOLE = FACE.bore - 5;

/** The bench top around the open center, for clipping shadows. */
export const BENCH_FACE = [level(benchOutline(0), 0), circle(CENTER, HOLE, 0)];

/** Soft shadow on the table, built from outlines that shrink toward the middle and leave the open center clear. */
const tableShadow = (): Layer[] =>
  Array.from({ length: 9 }, (_, i) => ({
    d: pathOf([
      benchOutline(i * 1.2 - 2).map(([x, y]) => fall([x, y, Z.bench + 5], Z.bench - 6)),
      circle(CENTER, HOLE, Z.bench - 6),
    ]),
    fill: INK,
    opacity: 0.045,
    hollow: true,
  }));

/** Riveted plate with one engraved letter, drawn as strokes. */
const letterPlate = (x: number, strokes: readonly Flat[][]): Layer[] => {
  const axis = upright(x, -188);
  return [
    ...plate(axis, slab(-13, 13, 8, 2), 0, 1.4, "aluminum", { chamfer: 0.4 }),
    lines(
      strokes.map((points) => level(points, 1.4, axis)),
      INK,
      1.5,
      0.8
    ),
    ...screws(
      axis,
      [
        [-9.6, 0],
        [9.6, 0],
      ],
      1.4,
      1,
      0.5
    ),
  ];
};
const LETTER_A: Flat[][] = [
  [
    [-3.6, -4.6],
    [0, 4.6],
    [3.6, -4.6],
  ],
  [
    [-2.4, -1.6],
    [2.4, -1.6],
  ],
];
const LETTER_B: Flat[][] = [
  [
    [-3, 0.2],
    [1, 0.2],
    [2.6, 1.2],
    [2.6, 3.4],
    [1, 4.6],
    [-3, 4.6],
    [-3, -4.6],
    [1.2, -4.6],
    [3.2, -3.4],
    [3.2, -1],
    [1, 0.2],
  ],
];

/** Where each encoder cable plugs into the block at the front. */
export const PLUG = { x: 15, y: -186, z: 5 };

const plugBlock = (): Layer[] => {
  const axis = upright(0, PLUG.y);
  return [
    shadow([level(slab(-15, 15, 8, 2), 0, upright(4, PLUG.y - 1))], BENCH_FACE),
    ...plate(axis, slab(-15, 15, 8, 1.6), 0, 10, "anodized", { chamfer: 0.9 }),
    ...([-7, 7] as const).map((x) => ({
      d: pathOf([level(slab(-4, 4, 1.6, 0.8), 10, upright(x, PLUG.y + 1))]),
      fill: tone(x < 0 ? "amber" : "blue", 0.6),
      stroke: edgeOf(x < 0 ? "amber" : "blue"),
      width: 0.3,
    })),
  ];
};

/** Shadow of the ring on the bench. */
const ringShadow = () => {
  const [x, y] = fall([0, 0, Z.gear], 0);
  return shadow([circle(upright(x, y), RING, 0)], BENCH_FACE, 0.5);
};

/** Closed line engraved around the bench top. */
const groove = (inset: number) => pathOf([level(benchOutline(inset), 0)]);

const GRID = 24;
/** Tapped holes across the bench, clear of its edge, the ring, and the row of plates at the front. */
const TAPPED = Array.from({ length: 23 * 13 }, (_, i): Flat => [
  ((i % 23) - 11) * GRID,
  (Math.floor(i / 23) - 7) * GRID,
])
  .filter(([x, y]) => y > -172 && Math.hypot(x, y) > RING - 30)
  .filter(([x, y]) =>
    benchOutline(13).every(([ax, ay], i, outline) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      return (bx - ax) * (y - ay) > (by - ay) * (x - ax);
    })
  );

/** The bench and everything fixed to it, except the encoder mounts. */
export const BENCH: Layer[] = [
  ...tableShadow(),
  ...[
    [-196, -186],
    [196, -186],
    [-262, -112],
    [262, -112],
  ].flatMap(([x, y]) =>
    lathe(
      upright(x, y),
      [
        [Z.bench - 6, 10],
        [Z.bench - 3, 10],
        [Z.bench, 8],
      ],
      "rubber"
    )
  ),
  ...plate(CENTER, benchOutline(0), Z.bench, 0, "anodized", {
    holes: [polygon(72, HOLE)],
    chamfer: 1.4,
    face: brushed("anodized", [-290, 0, 0], [290, 0, 0]),
  }),
  { d: groove(6), stroke: INK, width: 0.9, opacity: 0.6 },
  { d: groove(6.7), stroke: GLINT, width: 0.35, opacity: 0.3 },
  { d: pathOf(TAPPED.map(([x, y]) => circle(upright(x + 0.4, y - 0.6), 2.1, 0))), fill: GLINT, opacity: 0.3 },
  { d: pathOf(TAPPED.map(([x, y]) => circle(upright(x, y), 2, 0))), fill: tone("cavity", 0) },
  ringShadow(),
  ...screws(
    CENTER,
    [
      [-204, -191],
      [-60, -194],
      [60, -194],
      [204, -191],
      [-272, -92],
      [272, -92],
    ],
    0,
    2.8,
    1.6
  ),
  ...letterPlate(-118, LETTER_A),
  ...letterPlate(118, LETTER_B),
  ...plugBlock(),
  ...bore(CENTER, FACE.bore, 0, Z.gearTop, "aluminum"),
  lines(
    [6, 9, 27, 30].map((z): Contour => [arc(CENTER, FACE.bore, z, 0, TAU / 2)]),
    EDGE,
    0.35,
    0.55
  ),
];

/** Dial marks on every multiple of `step` degrees, hanging from the dial's outer edge. */
const ticks = (step: number, length: number) =>
  spread(360 / step, HEADING).map((a): Contour => [
    at(CENTER, FACE.dial - 1, radians(a), Z.gearTop),
    at(CENTER, FACE.dial - 1 - length, radians(a), Z.gearTop),
  ]);

/** The fixed dial inside the bearing. */
export const DIAL: Layer[] = [
  {
    d: pathOf([circle(CENTER, FACE.dial, Z.gearTop), circle(CENTER, FACE.bore, Z.gearTop)]),
    fill: brushed("aluminum", [-FACE.dial, 0, Z.gearTop], [FACE.dial, 0, Z.gearTop], 1.05),
    stroke: EDGE,
    width: 0.5,
    hollow: true,
  },
  turning(CENTER, [FACE.bore + 2, FACE.dial - 1], Z.gearTop, 0.6),
  lines(ticks(5, 4), INK, 0.55, 0.7),
  lines(ticks(15, 7), INK, 0.8, 0.8),
  lines(ticks(90, 13), INK, 1.8),
  {
    d: pathOf([
      [
        at(CENTER, FACE.dial - 1, radians(HEADING - 3.6), Z.gearTop),
        at(CENTER, FACE.dial - 1, radians(HEADING + 3.6), Z.gearTop),
        at(CENTER, FACE.bore + 6, radians(HEADING), Z.gearTop),
      ],
    ]),
    fill: INK,
  },
  ...screws(
    CENTER,
    spread(8, HEADING + 22.5).map((a) => polar(FACE.bore + 6.5, a)),
    Z.gearTop,
    2.2,
    1.2
  ),
];

/** The gap between the dial and the ring. The balls show only through it. */
export const GAP = pathOf([circle(CENTER, FACE.race, Z.gearTop), circle(CENTER, FACE.dial, Z.gearTop)]);

const BALLS = 60;
/** The cage turns at the average speed of the still inner race and the turning outer race. */
const CAGE = FACE.race / (FACE.race + FACE.dial);

/** Bearing balls with the ring at an angle in degrees. */
export const balls = (angleDeg: number) =>
  spheres(
    spread(BALLS, angleDeg * CAGE).map((a) => at(CENTER, (FACE.race + FACE.dial) / 2, radians(a), Z.gearTop - 4)),
    4.1
  );
