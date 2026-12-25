import { brushed, EDGE, GLINT, INK, lit, tone, type Finish } from "./finish";
import {
  CENTER,
  DRIVE_MOTOR,
  fall,
  hatch,
  polar,
  roundShadow,
  screws,
  shadow,
  shift,
  spread,
  STEER_MOTOR,
  turning,
  UP,
  Z,
} from "./layout";
import { barrel, lathe, lines, plate, ring, rounded, type Layer } from "./solids";
import {
  arc,
  at,
  CAMERA_AZIMUTH,
  circle,
  cross,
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

/* The stand: base, posts, the cut-away deck with its steering bearing, and the bridge that carries the motors. */

const BASE = 95;
const POST = 78;
const POSTS: Flat[] = [
  [POST, POST],
  [-POST, POST],
  [POST, -POST],
];

const onLevel = (outline: readonly Flat[], z: number): Contour => outline.map((p) => place(CENTER, p, z));
/** Base outline. The front corner is cut off square to the viewer. */
const baseOutline = (inset: number, radius: number) => {
  const half = BASE - inset;
  // Distance from the axis to the front edge, measured along the ground toward the viewer.
  const reach = 101 - inset;
  const [fx, fy] = FRONT;
  return rounded(
    [
      [-half, (reach + half * fx) / fy, radius],
      [(reach + half * fy) / fx, -half, radius],
      [half, -half],
      [half, half],
      [-half, half],
    ],
    radius,
    6
  );
};

const shadowOf = (outline: readonly Flat[], from: number, z: number): Contour =>
  outline.map(([x, y]) => fall([x, y, from], z));

/** Endpoints on the left and right of the viewer, for a reflection across a face of radius r at height z. */
const sweep = (r: number, z: number): [Vec, Vec] => [
  plus(times(RIGHT, -r), times(UP, z)),
  plus(times(RIGHT, r), times(UP, z)),
];

const ticks = (r0: number, r1: number, degrees: readonly number[]) =>
  degrees.map((a): Contour => [at(CENTER, r0, radians(a), Z.baseTop), at(CENTER, r1, radians(a), Z.baseTop)]);

/** Small riveted data plate at the front corner of the base. */
const dataPlate = (): Layer[] => {
  const axis: Axis = { o: times(FRONT, 91), u: RIGHT, v: times(FRONT, -1), w: UP };
  const rows: [number, number, number][] = [
    [-9.5, 9.5, 2.4],
    [-9.5, 4, 0],
    [-9.5, 6.5, -2.4],
  ];
  return [
    ...plate(
      axis,
      rounded(
        [
          [-17, -6],
          [17, -6],
          [17, 6],
          [-17, 6],
        ],
        1.6,
        3
      ),
      Z.baseTop,
      Z.baseTop + 0.9,
      "aluminum",
      { chamfer: 0.4 }
    ),
    lines(
      rows.map(([a, b, y]) => [place(axis, [a, y], Z.baseTop + 0.9), place(axis, [b, y], Z.baseTop + 0.9)]),
      EDGE,
      0.7,
      0.75
    ),
    {
      shape: [-13.5, 13.5].map((x) => circle(shift(axis, x, 0), 1.1, Z.baseTop + 0.9)),
      fill: tone("steel", 0.3),
      edge: EDGE,
      width: 0.25,
    },
  ];
};

/** Soft shadow of the whole stand on the bench, built from outlines that shrink toward the middle. */
const benchShadow = (): Layer[] =>
  Array.from({ length: 12 }, (_, i) => 2 - i * 0.9).map((inset) => ({
    shape: [shadowOf(baseOutline(inset, 13 - inset), Z.baseBottom + 4, Z.foot)],
    fill: INK,
    opacity: 0.035,
  }));

/** Bench and fixed azimuth scale, below the moving wheel shadow. */
export const base = (): Layer[] => [
  ...benchShadow(),
  ...[
    [80, 80],
    [-80, 80],
    [80, -80],
    [-76, -54],
    [-46, -80],
  ].flatMap(([x, y]) =>
    lathe(
      upright(x, y),
      [
        [Z.foot, 9],
        [Z.foot + 2.5, 9],
        [Z.foot + 2.5, 7],
        [Z.baseBottom, 7],
      ],
      "rubber"
    )
  ),
  ...plate(CENTER, baseOutline(0, 13), Z.baseBottom, Z.baseTop, "anodized", {
    chamfer: 1.4,
    face: brushed("anodized", ...sweep(125, Z.baseTop)),
  }),
  lines([onLevel(baseOutline(5, 9), Z.baseTop)], GLINT, 0.4, 0.2),
  ...ring(CENTER, 0, 82, Z.baseTop, "anodized", 1, 0.66),
  turning(CENTER, [18, 30, 42, 54, 66], Z.baseTop, 0.5),
  lines([circle(CENTER, 71, Z.baseTop)], GLINT, 0.35, 0.3),
  lines(ticks(77.5, 80.5, spread(72)), GLINT, 0.35, 0.45),
  lines(ticks(74.5, 80.5, spread(24)), GLINT, 0.5, 0.7),
  ...dataPlate(),
  ...screws(
    CENTER,
    [
      [86, 36],
      [36, 86],
      [-40, 86],
      [-86, 40],
      [40, -86],
      [86, -40],
      [-28, -86],
      [-86, -20],
    ],
    Z.baseTop,
    2.8,
    1.6
  ),
  ...[14, 12.5, 11].map((r) => ({
    shape: POSTS.map(([x, y]) => circle(upright(x, y), r, Z.baseTop)),
    fill: INK,
    opacity: 0.14,
  })),
];

/** Supports between the base and the bearing deck, leaving the front open. */
export const posts = (): Layer[] =>
  POSTS.flatMap(([x, y]) =>
    lathe(
      upright(x, y),
      [
        [Z.baseTop, 9.5],
        [Z.baseTop + 3, 9.5],
        [Z.baseTop + 4, 8.5],
        [Z.baseTop + 4, 5.5],
        [Z.deck - 6, 5.5],
        [Z.deck - 6, 7.5],
        [Z.deck, 7.5],
      ],
      "aluminum"
    )
  );

// Deck: the fixed plate that carries the steering bearing. Its front is cut away.

const DECK = 88;
const SEAT = 43;
const DECK_CUT = 60;
const RACE_CUT = 47;
const FRONT_DEGREES = (CAMERA_AZIMUTH * 360) / TAU;

const deckOutline = (() => {
  const [left, right] = [radians(FRONT_DEGREES - DECK_CUT), radians(FRONT_DEGREES + DECK_CUT - 360)];
  const seat = Array.from({ length: 37 }, (_, i): Flat => {
    const a = left + ((right - left) * i) / 36;
    return [SEAT * Math.cos(a), SEAT * Math.sin(a)];
  });
  return [
    ...rounded(
      [
        [-DECK / Math.tan(right), -DECK],
        [DECK, -DECK, 13],
        [DECK, DECK, 13],
        [-DECK, DECK, 13],
        [-DECK, -DECK * Math.tan(left)],
      ],
      0
    ),
    ...seat,
  ];
})();

const DECK_WINDOWS = [135, -45].map((middle) =>
  rounded([polar(68, middle - 23), polar(95, middle - 15), polar(95, middle + 15), polar(68, middle + 23)], 5, 4)
);

const DECK_FACE = [deckOutline, ...DECK_WINDOWS].map((outline) => onLevel(outline, Z.deckTop));

/** Partial flat ring at height s that leaves a gap at the front, in degrees to each side. */
const openRing = (r0: number, r1: number, s: number, gap: number): Contour => {
  const [a, b] = [CAMERA_AZIMUTH + radians(gap), CAMERA_AZIMUTH + radians(360 - gap)];
  return [arc(CENTER, r1, s, a, b), arc(CENTER, r0, s, b, a)];
};

/** Outer wall of an open ring on both sides of the gap, from its cut around to `end` degrees. */
const openBarrel = (r: number, s0: number, s1: number, gap: number, end = 90): Layer => ({
  ...barrel(CENTER, r, s0, s1, "steel")[0],
  shape: [-1, 1].map((side): Contour => {
    const [a, b] = [CAMERA_AZIMUTH + side * radians(gap), CAMERA_AZIMUTH + side * radians(end)];
    return [arc(CENTER, r, s0, a, b), arc(CENTER, r, s1, b, a)];
  }),
});

const flatSteel = (shape: Contour[]): Layer => ({ shape, fill: lit("steel", UP), edge: EDGE, width: 0.35 });

/** Both ends of a part that is cut open at the front. `opens` is the direction each cut faces. */
export const cuts = (gap: number) => [
  { angle: CAMERA_AZIMUTH - gap, opens: 1 },
  { angle: CAMERA_AZIMUTH + gap, opens: -1 },
];

/** Face where a turned part is cut along a radius, given as [radius, distance along the axis] points. */
export const cutFace = (
  axis: Axis,
  { angle, opens }: { angle: number; opens: number },
  profile: readonly Flat[],
  finish: Finish,
  dim = 1.25
): Layer => ({
  shape: [profile.map(([r, s]) => at(axis, r, angle, s))],
  fill: lit(finish, plus(times(axis.u, -opens * Math.sin(angle)), times(axis.v, opens * Math.cos(angle))), dim),
  edge: EDGE,
  width: 0.4,
});

/** Rectangular cut profile in radius and axial distance. */
export const box = (r0: number, r1: number, s0: number, s1: number): Flat[] => [
  [r0, s0],
  [r1, s0],
  [r1, s1],
  [r0, s1],
];

const BRIDGE_POSTS: Flat[] = [
  [POST, POST],
  [-46, 80],
  [80, -38],
];

const bridgeOutline = rounded(
  [
    [91, -50, 9],
    [91, 91, 13],
    [-57, 91, 9],
    [-57, 69, 9],
    [-36, 45, 8],
    [-14, 36, 6],
    ...Array.from({ length: 21 }, (_, i) => [...polar(40, 96 - 5 * i), 0] as const),
    [46, -18, 7],
    [70, -50, 9],
  ],
  0
);

/** Shadow of a disc at height `from` on the level at z. */
const discShadow = ({ o }: Axis, r: number, from: number, z: number) => {
  const [x, y] = fall([o[0], o[1], from], z);
  return circle(upright(x, y), r, z);
};

/** Fixed deck cut away to expose the steering bearing. */
export const deck = (): Layer[] => [
  ...plate(CENTER, deckOutline, Z.deck, Z.deckTop, "aluminum", {
    holes: DECK_WINDOWS,
    chamfer: 0.9,
    face: brushed("aluminum", ...sweep(115, Z.deckTop)),
  }),
  shadow(
    [
      discShadow(CENTER, 62, Z.ringTop, Z.deckTop),
      discShadow(STEER_MOTOR, 14, Z.ringTop, Z.deckTop),
      discShadow(DRIVE_MOTOR, 17, Z.driveTop, Z.deckTop),
      shadowOf(bridgeOutline, Z.bridge, Z.deckTop),
      ...BRIDGE_POSTS.map(([x, y]) => roundShadow(upright(x, y), 4.2, Z.deckTop, Z.bridge, Z.deckTop)),
    ],
    DECK_FACE
  ),
  ...cuts(radians(DECK_CUT)).flatMap((side) => {
    const reach = Math.min(DECK / Math.abs(Math.cos(side.angle)), DECK / Math.abs(Math.sin(side.angle)));
    return [
      cutFace(CENTER, side, box(SEAT, reach, Z.deck, Z.deckTop), "aluminum"),
      lines(hatch(CENTER, side.angle, SEAT, reach, Z.deck, Z.deckTop, 2.6), EDGE, 0.35, 0.6),
    ];
  }),
  ...screws(CENTER, POSTS, Z.deckTop, 3.4, 2.4),
  openBarrel(50.5, Z.deckTop, Z.deckTop + 2, DECK_CUT + 5),
  flatSteel([openRing(SEAT - 1.5, 50.5, Z.deckTop + 2, DECK_CUT + 5)]),
  ...screws(
    CENTER,
    spread(15, FRONT_DEGREES)
      .slice(3, 13)
      .map((a) => polar(46.8, a)),
    Z.deckTop + 2,
    1.9,
    1.4
  ),
  flatSteel([openRing(38.4, SEAT, Z.raceTop, RACE_CUT)]),
];

/** Front ends of the fixed bearing race, in front of the balls and cut to show the groove. */
export const raceEnds = (): Layer[] => [
  openBarrel(SEAT, Z.race, Z.raceTop, RACE_CUT, DECK_CUT),
  flatSteel(
    [-1, 1].map((side): Contour => {
      const [a, b] = [CAMERA_AZIMUTH + side * radians(RACE_CUT), CAMERA_AZIMUTH + side * radians(80)];
      return [arc(CENTER, SEAT, Z.raceTop, a, b), arc(CENTER, 38.4, Z.raceTop, b, a)];
    })
  ),
  ...cuts(radians(RACE_CUT)).map((side) =>
    cutFace(
      CENTER,
      side,
      [
        [SEAT, 61.5],
        [SEAT, 68.5],
        [38.4, 68.5],
        [38.4, 67],
        [39.6, 66.2],
        [40, 65],
        [39.6, 63.8],
        [38.4, 63],
        [38.4, 61.5],
      ],
      "steel"
    )
  ),
];

const BALLS = 28;
const BALL_CIRCLE = 35.8;

/** The bearing balls that show in the cutaway. The cage turns at about half the speed of the inner race. */
export const balls = (azimuth: number): Layer[] => {
  const centers = spread(BALLS, (0.46 * azimuth * 360) / TAU)
    .map(radians)
    .filter((a) => Math.cos(a - CAMERA_AZIMUTH) > 0.2)
    .map((a) => at(CENTER, BALL_CIRCLE, a, 65));
  const lift = cross(VIEW, RIGHT);
  const disc = (r: number, x: number, y: number) =>
    centers.map((o) => circle({ o: plus(o, plus(times(RIGHT, x), times(lift, y))), u: RIGHT, v: lift, w: VIEW }, r, 0));
  return [
    { shape: disc(2.75, 0, 0), fill: tone("steel", 0.32), edge: EDGE, width: 0.4 },
    { shape: disc(1.9, -0.45, 0.5), fill: tone("steel", 0.62) },
    { shape: disc(0.75, -0.85, 1), fill: tone("steel", 1) },
  ];
};

/** Steering collar: the tube that joins the fork's crown to the large steering gear, around the drive shaft. */
export const collar = (azimuth: number): Layer[] => {
  const { near } = facing(CENTER);
  const slots = spread(12).flatMap((a): Contour[] => {
    const middle = radians(a) + azimuth;
    if (Math.cos(middle - near) < 0.1) return [];
    const half = 0.045;
    return [[arc(CENTER, 29, 72.6, middle - half, middle + half), arc(CENTER, 29, 76, middle + half, middle - half)]];
  });
  return [
    ...lathe(
      CENTER,
      [
        [Z.crownTop, 34],
        [Z.crownTop + 2, 34],
        [Z.crownTop + 2, 31],
        [Z.race, 31],
        [Z.race, 33.2],
        [Z.raceTop, 33.2],
        [Z.raceTop, 30.4],
        [71, 30.4],
        [71, 29],
        [Z.ring, 29],
      ],
      "steel"
    ),
    { shape: slots, fill: tone("cavity", 0.4), edge: EDGE, width: 0.3 },
  ];
};

/** Standoffs that give the motor bridge clearance above both gear pairs. */
export const spacers = (): Layer[] =>
  BRIDGE_POSTS.flatMap(([x, y]) =>
    lathe(
      upright(x, y),
      [
        [Z.deckTop, 6.5],
        [Z.deckTop + 3, 6.5],
        [Z.deckTop + 3, 4.2],
        [Z.bridge - 3, 4.2],
        [Z.bridge - 3, 6.5],
        [Z.bridge, 6.5],
      ],
      "aluminum"
    )
  );

/** Smooth cable between two points, leaving and arriving along the given handles. */
const cable = (from: Vec, out: Vec, into: Vec, to: Vec, width: number): Layer[] => {
  const points = Array.from({ length: 25 }, (_, i): Vec => {
    const t = i / 24;
    const k = 1 - t;
    return plus(
      plus(times(from, k * k * k), times(out, 3 * k * k * t)),
      plus(times(into, 3 * k * t * t), times(to, t * t * t))
    );
  });
  const glint = points.map((p) => plus(p, times(cross(VIEW, RIGHT), width * 0.16)));
  return [
    lines([points], EDGE, width),
    lines([points], tone("rubber", 0.62), width * 0.72),
    lines([glint], tone("rubber", 1), width * 0.18),
  ];
};

/** Connector block at the back of the bridge, wired to both motors. */
const wiring = (): Layer[] => {
  const block: Axis = { o: [57, 63, 0], u: RIGHT, v: times(FRONT, -1), w: UP };
  const [low, high] = [Z.bridgeTop, Z.bridgeTop + 9];
  const port = (x: number, z: number): Vec => place(block, [x, -7], z);
  const wall = (x0: number, x1: number, z0: number, z1: number): Contour => [
    port(x0, z0),
    port(x1, z0),
    port(x1, z1),
    port(x0, z1),
  ];
  const run = (axis: Axis, side: number, r: number, z: number, x: number) =>
    [
      { drop: 0, width: 3.4 },
      { drop: 6, width: 1.7 },
    ].flatMap(({ drop, width }) => {
      const start = plus(axis.o, plus(times(RIGHT, side * (r - 1)), times(UP, z - drop)));
      const end = place(block, [x - side * drop * 0.25, 0], high);
      return cable(
        start,
        plus(start, times(RIGHT, side * 15)),
        plus(end, plus(times(UP, 17 - drop), times(RIGHT, -side * 2))),
        end,
        width
      );
    });
  return [
    ...plate(
      block,
      rounded(
        [
          [-14, -7],
          [14, -7],
          [14, 7],
          [-14, 7],
        ],
        1.4,
        3
      ),
      low,
      high,
      "anodized",
      { chamfer: 0.8 }
    ),
    {
      shape: [-9, -3, 3, 9].map((x) => wall(x - 2, x + 2, low + 2, low + 6)),
      fill: tone("cavity", 0.2),
      edge: tone("anodized", 0.9),
      width: 0.35,
    },
    ...run(DRIVE_MOTOR, 1, 25, 143, -8),
    ...run(STEER_MOTOR, -1, 19.5, 138, 8),
  ];
};

/** Upper mounting plate with motor shadows and wiring. */
export const bridge = (): Layer[] => [
  ...plate(CENTER, bridgeOutline, Z.bridge, Z.bridgeTop, "aluminum", {
    chamfer: 0.9,
    face: brushed("aluminum", ...sweep(95, Z.bridgeTop)),
  }),
  shadow(
    [
      roundShadow(DRIVE_MOTOR, 25, Z.bridgeTop, Z.bridgeTop + 40, Z.bridgeTop),
      roundShadow(STEER_MOTOR, 19.5, Z.bridgeTop, Z.bridgeTop + 34, Z.bridgeTop),
    ],
    [onLevel(bridgeOutline, Z.bridgeTop)]
  ),
  ...screws(CENTER, BRIDGE_POSTS, Z.bridgeTop, 3.2, 2.4),
  ...wiring(),
];
