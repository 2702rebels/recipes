import { EDGE, edgeOf, GLINT, INK, tone } from "../illustration/materials";
import { kidney, polygon, rounded, stripe, type Tooth } from "../illustration/outlines";
import { crest, type Layer } from "../illustration/solids";
import {
  at,
  circle,
  dot,
  place,
  polar,
  radians,
  spread,
  TAU,
  times,
  upright,
  type Axis,
  type Contour,
  type Flat,
  type Vec,
} from "../illustration/space";
import { HUB, sideShaft, transferGears, WHEEL_MARK, wheelGear } from "./gears";
import { SIDE, Z } from "./layout";
import { barrel, bore, facing, lathe, lines, lit, pathOf, plate, ring, screws, shaded, toothed, VIEW } from "./studio";

/* The fork turns about the steering axis and carries the wheel, which stays centered on that axis. */

/** Distance from the wheel's center to each sidewall, its outer radius, and the radius at the bottom of the tread. */
const WHEEL = { half: 13, r: 40, tread: 37.6 };
const LUGS = 22;
const LUG_PITCH = TAU / LUGS;
const LUG: Tooth = [
  [WHEEL.tread, 0.37 * LUG_PITCH],
  [WHEEL.r - 0.5, 0.345 * LUG_PITCH],
  [WHEEL.r, 0.31 * LUG_PITCH],
];
const LUG_ROWS = [
  { s0: -12, s1: -4.8, stagger: 0 },
  { s0: -3.2, s1: 3.2, stagger: 0.5 },
  { s0: 4.8, s1: 12, stagger: 0 },
];

/** Painted lugs in the outer rows and in the staggered middle row. From any side, the tread shows at least one. */
const PAINTED = { outer: [0], middle: [LUGS - 1, 0, 7, 14] };

const wheel = (axle: Axis, roll: number): Layer[] => {
  const side = dot(VIEW, axle.w) > 0 ? 1 : -1;
  const [near, web] = [side * WHEEL.half, side * 5];
  const out = times(axle.w, side);
  const mark = roll + WHEEL_MARK;
  const paint = { fill: tone("amber", 0.56), stroke: edgeOf("amber"), width: 0.3 };
  const ridge = facing(axle).near;
  const rows = [...LUG_ROWS]
    .sort((a, b) => side * (a.s0 - b.s0))
    .map(({ s0, s1, stagger }) => {
      const phase = mark + stagger * LUG_PITCH;
      const { layers, low, high } = toothed(axle, { count: LUGS, tooth: LUG, phase }, s0, s1, "rubber");
      const rim = side > 0 ? high : low;
      const points = 2 * LUG.length;
      const inFront = (i: number) => Math.cos(phase + i * LUG_PITCH - ridge) > 0;
      const ends = (front: boolean): Layer[] => {
        const shown = Array.from({ length: LUGS }, (_, i) => i).filter((i) => inFront(i) === front);
        const end = (i: number) => rim.slice(i * points, (i + 1) * points);
        const painted = shown.filter((i) => (stagger ? PAINTED.middle : PAINTED.outer).includes(i));
        return [
          { d: pathOf(shown.map(end)), fill: lit("rubber", out, 1.1), stroke: EDGE, width: 0.3 },
          {
            d: pathOf(painted.flatMap((i) => (front ? [end(i), crest(low, high, LUGS, i)] : [end(i)]))),
            ...paint,
          },
        ];
      };
      return { lugs: [...layers, ...ends(true)], hidden: ends(false) };
    });
  return [
    // Lug ends past the wheel's horizon only show around its rim, except in the nearest row.
    ...rows.flatMap(({ hidden }) => hidden),
    ...barrel(axle, WHEEL.tread, 1 - WHEEL.half, WHEEL.half - 1, "rubber", WHEEL.tread, "root"),
    // The recess is painted whole. The tread, sidewall, and rim then cover whatever they hide.
    ...bore(axle, 27.5, Math.min(near, web), Math.max(near, web), "aluminum"),
    ...ring(axle, 0, 27.5, web, "aluminum", side, 0.62),
    {
      d: pathOf(
        spread(6).map((a) => kidney(13, 24, radians(a) + roll, radians(21), 2.4).map((p): Vec => place(axle, p, web)))
      ),
      fill: tone("cavity", 0.3),
      stroke: EDGE,
      width: 0.4,
    },
    ...rows.flatMap(({ lugs }) => lugs),
    ...rows[rows.length - 1].hidden,
    ...(side > 0
      ? barrel(axle, WHEEL.tread, near - 1, near, "rubber", 36)
      : barrel(axle, 36, near, near + 1, "rubber", WHEEL.tread)),
    ...ring(axle, 29.5, 36, near, "rubber", side, 1.05),
    lines([circle(axle, 34.8, near), circle(axle, 31, near)], GLINT, 0.3, 0.3),
    lines(
      spread(66, (roll * 360) / TAU).map((a): Contour => [
        at(axle, 32, radians(a), near),
        at(axle, 33.8, radians(a), near),
      ]),
      GLINT,
      0.35,
      0.28
    ),
    ...ring(axle, 27.5, 29.5, near, "aluminum", side),
    { d: pathOf([stripe(axle, 27.5, 37.4, near, mark, 3.6)]), ...paint },
  ];
};

/** Fork arm seen along the axle, as [height, sideways] points. Two struts meet at the axle boss. */
const ARM: Flat[] = [
  ...rounded(
    [
      [Z.crown, -23.5],
      [Z.crown, -15.5],
      [13.5, 0, 4],
      [Z.crown, 15.5],
      [Z.crown, 23.5],
    ],
    0
  ),
  ...Array.from({ length: 13 }, (_, i) => polar(10, 75 + (i * 210) / 12)),
];

const arm = (axle: Axis, s0: number, s1: number, out: number): Layer[] => {
  const seen = dot(VIEW, axle.w) > 0 ? 1 : -1;
  const face = seen > 0 ? s1 : s0;
  return [
    ...plate(axle, ARM, s0, s1, "aluminum", {
      chamfer: 0.9,
      face: shaded("arm", "aluminum", times(axle.w, seen), at(axle, Z.crown, 0, face), at(axle, 6, 0, face)),
    }),
    ...(seen === out
      ? [...ring(axle, 0, 8.6, face, "steel", out, 0.7), lines([circle(axle, 7.6, face)], EDGE, 0.4, 0.8)]
      : []),
  ];
};

/** Washer, hex nut, and thread end, stacked outward from distance s. */
const nut = (axle: Axis, s: number, out: number): Layer[] => {
  const span = (a: number, b: number) => [s + out * a, s + out * b].sort((x, y) => x - y) as [number, number];
  const disc = (r: number, a: number, b: number) =>
    lathe(
      axle,
      span(a, b).map((at): Flat => [at, r]),
      "steel"
    );
  const stack = [
    disc(7.2, 0, 1.2),
    plate(axle, polygon(6, 6.2, 0.2), ...span(1.2, 5), "steel", { chamfer: 0.6 }),
    disc(3.2, 5, 7.5),
  ];
  return (dot(VIEW, axle.w) * out > 0 ? stack : stack.reverse()).flat();
};

/** Ends of the fork's crown along the axle. The drive shaft hangs under the longer end. */
const CROWN_ENDS = [-57.5, 26.5] as const;
const CROWN_EDGE = [
  [CROWN_ENDS[0], 26, 5],
  [-49, 26, 4],
  [-41, 15, 6],
  [10, 15, 6],
  [18, 26, 4],
  [CROWN_ENDS[1], 26, 5],
] as const;
/** The crown is narrow between its ends, so the 1:1 gear pair under it shows from the side. */
const CROWN = rounded([...CROWN_EDGE, ...CROWN_EDGE.map(([x, y, r]) => [x, -y, r] as const).reverse()], 6);

/** Paint down the middle of the crown's long end, over the drive shaft. It shows which way the fork points. */
const crownMark = (crown: Axis): Contour[] => {
  const end = CROWN_ENDS[0];
  const [low, high] = [Z.crown + 0.2, Z.crownTop - 1];
  const front = [
    [-1.6, low],
    [1.6, low],
    [1.6, high],
    [-1.6, high],
  ].map(([y, z]) => place(crown, [end, y], z));
  const top = stripe(crown, 35, -end - 1, Z.crownTop, TAU / 2, 1.6);
  return dot(VIEW, crown.u) < 0 ? [front, top] : [top];
};

/** The fork's frames: `axle` runs along the wheel's axle from its center, `crown` stands on the steering axis. */
const frames = (azimuth: number): { axle: Axis; crown: Axis } => {
  const [c, s] = [Math.cos(azimuth), Math.sin(azimuth)];
  return {
    axle: { o: [0, 0, 0], u: [0, 0, 1], v: [s, -c, 0], w: [c, s, 0] },
    crown: { o: [0, 0, 0], u: [c, s, 0], v: [-s, c, 0], w: [0, 0, 1] },
  };
};

/** Soft shadow straight below the wheel, built from outlines that shrink toward the steering axis. */
export const wheelShadow = (azimuth: number): Layer[] => {
  const { crown } = frames(azimuth);
  return Array.from({ length: 9 }, (_, i) => {
    const [x, y] = [25 - 2 * i, 48 - 4 * i];
    const outline = rounded(
      [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y],
      ],
      x * 0.9
    );
    return { d: pathOf([outline.map((p) => place(crown, p, Z.baseTop))]), fill: INK, opacity: 0.09 };
  });
};

/**
 * The fork and everything that turns with it. `shaft` is the angle of the drive shaft on the steering axis, and `roll`
 * turns the wheel about its axle.
 */
export const fork = (azimuth: number, roll: number, shaft: number): Layer[] => {
  const { axle, crown } = frames(azimuth);
  const side = upright(-SIDE * axle.w[0], -SIDE * axle.w[1]);
  const mesh: Axis = { ...axle, o: side.o };
  // The 1:1 pair reverses the drive relative to the fork.
  const sideTurn = azimuth - (shaft - azimuth);
  const [middleGear, sideGear] = transferGears(side, shaft, sideTurn);
  const outward = dot(VIEW, axle.w) > 0;
  const facingOrder = (parts: Layer[][]) => (outward ? parts : parts.reverse()).flat();
  // Flat planes across the axle separate these groups, so the viewer's side of the wheel sets the painting order.
  const longEnd = [nut(axle, -56, -1), arm(axle, -56, -51, -1)];
  const shortEnd = [barrel(axle, 7, WHEEL.half, 19, "steel"), arm(axle, 19, 25, 1), nut(axle, 25, 1)];
  const spacer: Flat[] = [
    [-51, 5.4],
    [-26, 5.4],
    [-26, HUB.r],
    [HUB.front - SIDE, HUB.r],
  ];
  return [
    ...facingOrder(outward ? longEnd : shortEnd),
    ...facingOrder([
      [...lathe(axle, spacer, "steel"), ...sideShaft(side, sideTurn)],
      wheelGear(mesh, roll),
      wheel(axle, roll),
    ]),
    ...facingOrder([sideGear, middleGear]),
    ...facingOrder(outward ? shortEnd : longEnd),
    ...plate(crown, CROWN, Z.crown, Z.crownTop, "aluminum", { chamfer: 1 }),
    ...screws(
      crown,
      [
        [-51, 18],
        [-51, -18],
      ],
      Z.crownTop,
      2.8,
      2.2
    ),
    { d: pathOf(crownMark(crown)), fill: tone("blue", 0.56), stroke: edgeOf("blue"), width: 0.3 },
  ];
};
