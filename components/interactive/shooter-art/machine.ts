import { AMBER, BLUE, EDGE, edgeOf, GLINT, INK, tone, type Finish } from "../illustration/materials";
import { hull, kidney, polygon, rounded, stripe } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import {
  arc,
  at,
  circle,
  place,
  polar,
  radians,
  shift,
  spread,
  TAU,
  upright,
  type Contour,
  type Flat,
  type Vec,
} from "../illustration/space";
import {
  across,
  barrel,
  bore,
  brushed,
  CONTACT,
  crosswise,
  facing,
  hubAt,
  lathe,
  lines,
  openings,
  pathOf,
  plate,
  ring,
  screws,
  shaded,
  shadow,
} from "./studio";

/** Paint of each contact, and the matching color for arrows and readouts. */
const PAINT = { top: "amber", bottom: "blue" } as const;
export const COLOR = { top: AMBER, bottom: BLUE } as const;

const SIDE = crosswise([0, 0]);
/** Faces of the side plate. The matching plate on the near side is left out. */
const WALL = { far: -94, near: -86 };
const DECK = -236;

type Round = readonly [x: number, y: number, r: number];
/** Outline stretched around circles. */
const around = (circles: readonly Round[]) =>
  hull(
    circles.flatMap(([x, y, r]) =>
      spread(32).map((a): Flat => {
        const [px, py] = polar(r, a);
        return [x + px, y + py];
      })
    ),
    1e-6
  );

const box = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  rounded(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    r
  );

/* Display base. */
const FLOOR = { x0: -196, x1: 122, front: -100, back: 116 };
const GROUND = upright();
const level = (inset: number, z: number): Contour =>
  box(FLOOR.x0 + inset, FLOOR.front + inset, FLOOR.x1 - inset, FLOOR.back - inset, Math.max(4, 20 - inset)).map(
    ([x, y]): Vec => [x, y, z]
  );
export const BASE: Layer[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ d: pathOf([level(i * 3 - 8, DECK - 20)]), fill: INK, opacity: 0.05 })),
  ...[FLOOR.x0 + 30, FLOOR.x1 - 30].flatMap((x) =>
    lathe(
      upright(x, FLOOR.front + 22),
      [
        [DECK - 20, 12],
        [DECK - 14, 12],
      ],
      "rubber"
    )
  ),
  ...plate(GROUND, box(FLOOR.x0, FLOOR.front, FLOOR.x1, FLOOR.back, 20), DECK - 14, DECK, "anodized", {
    chamfer: 1.4,
    face: brushed("anodized", [FLOOR.x0, 0, DECK], [FLOOR.x1, 0, DECK]),
  }),
  ...screws(
    GROUND,
    [
      [FLOOR.x0 + 14, FLOOR.front + 14],
      [FLOOR.x1 - 14, FLOOR.front + 14],
    ],
    DECK,
    4,
    1.4
  ),
];

/** Angles of the hood about the wheel, in degrees: its exit edge, and its entry edge for one wheel size. */
const hoodSpan = (mm: number) => [90, 90 + (132 / (CONTACT + mm / 2)) * (360 / TAU)] as const;
const HOOD = { thick: 6, cut: 14 };
const hoodRadius = (mm: number) => mm / 2 + 2 * CONTACT;

/** Closed sector between two radii. Angles are in degrees. */
const sector = (r0: number, r1: number, from: number, to: number): Flat[] => {
  const steps = 28;
  const sweep = (r: number) =>
    Array.from({ length: steps + 1 }, (_, i): Flat => polar(r, from + ((to - from) * i) / steps));
  return [...sweep(r1), ...sweep(r0).reverse()];
};

const MOTOR_AT = (side: 1 | -1): Flat => [-128, side * 184];

/** Motor inside the side plate. Its ring matches the wheel that it turns. */
const motor = (side: 1 | -1): Layer[] => {
  const axis = crosswise(MOTOR_AT(side));
  const { near } = facing(axis);
  const band = (r: number, s: number): Contour => [arc(axis, r, s, near - TAU / 4, near + TAU / 4)];
  const end = 2;
  return [
    ...lathe(
      axis,
      [
        [WALL.near, 33],
        [WALL.near + 5, 33],
        [WALL.near + 5, 30],
        [end - 4, 30],
        [end, 26],
      ],
      "anodized"
    ),
    lines(
      Array.from({ length: 11 }, (_, i) => band(30, WALL.near + 13 + i * 4.4)),
      tone("cavity", 0),
      1,
      0.8
    ),
    ...barrel(axis, 30.6, end - 18, end - 10, side > 0 ? PAINT.top : PAINT.bottom),
    lines([band(30, end - 4)], GLINT, 0.5, 0.4),
    ...ring(axis, 0, 11, end, "aluminum"),
    ...screws(
      axis,
      spread(6, 30).map((a) => polar(19, a)),
      end,
      2.8,
      1
    ),
  ];
};

/** Openings that lighten the side plate. They stay clear of the bearings and motors at every wheel size. */
const LOW_WINDOW: Flat[] = [
  [-142, -130],
  [-92, -130],
  [-86, -78],
  [-142, -34],
];
const HIGH_WINDOW: Flat[] = [
  [-142, 130],
  [-142, -8],
  [-86, -48],
  [-92, 130],
];
const SLOT: Flat[] = [
  [-82, DECK + 18],
  [44, DECK + 18],
  [34, DECK + 40],
  [-74, DECK + 40],
];

/** Everything behind the wheels for one set of wheel sizes. */
export const frameFor = (topMm: number | null, bottomMm: number) => {
  const [, low] = hubAt(bottomMm, -1);
  const feet: Round[] = [
    [-150, DECK + 14, 8],
    [70, DECK + 14, 8],
  ];
  const motors = topMm ? ([1, -1] as const) : ([-1] as const);
  const mounts = motors.map((side): Round => [...MOTOR_AT(side), 40]);
  const span = hoodSpan(bottomMm);
  const rail = (a: number): Flat => {
    const [x, y] = polar(hoodRadius(bottomMm) + 16, a);
    return [x, y + low];
  };
  const rim = Array.from({ length: 25 }, (_, i) => rail(span[0] - 5 + (i / 24) * (span[1] - span[0] + 5)));
  const [, high] = hubAt(topMm ?? 0, 1);
  const outline = around([
    ...feet,
    ...mounts,
    [0, low, 48],
    ...(topMm ? [[0, high, 48] as const] : rim.map(([x, y]): Round => [x, y, 13])),
  ]);
  const windows = topMm ? [LOW_WINDOW, HIGH_WINDOW, SLOT] : [LOW_WINDOW, SLOT];
  const holes = windows.map((corners) => rounded(corners, 9));
  const face = [outline, ...holes].map((edge) => edge.map((p) => place(SIDE, p, WALL.near)));
  const bearing = (y: number): Layer[] => [
    ...lathe(
      crosswise([0, y]),
      [
        [WALL.near, 24],
        [WALL.near + 5, 24],
        [WALL.near + 6, 23],
      ],
      "steel"
    ),
    ...barrel(crosswise([0, y]), 9, WALL.near + 6, 0, "steel"),
  ];
  const layers = [
    // Foot of the side plate, bent toward the viewer and screwed to the base.
    ...plate(GROUND, box(-156, -WALL.near - 26, 76, -WALL.far, 5), DECK, DECK + 5, "aluminum"),
    ...plate(SIDE, outline, WALL.far, WALL.near, "aluminum", {
      holes,
      face: shaded(
        "wall",
        "aluminum",
        [0, -1, 0],
        place(SIDE, [-60, -230], WALL.near),
        place(SIDE, [-90, 200], WALL.near)
      ),
    }),
    ...screws(
      GROUND,
      [-134, -40, 54].map((x): Flat => [x, -WALL.near - 14]),
      DECK + 5,
      4,
      2
    ),
  ];
  /** Shadow that a round part casts on the wall, for a part this far in front of it. */
  const shade = ([x, y]: Flat, r: number, lift: number, opacity: number): Layer =>
    shadow([circle(shift(SIDE, x + 0.3 * lift, y - 0.34 * lift), r, WALL.near)], face, opacity);
  const half = bottomMm / 2;
  const underWheel = box(6 - half, -22, 14 + half, 26, 12).map(([x, y]): Vec => [x, y, DECK]);
  return {
    layers: [
      shadow([underWheel], [level(1.6, DECK)], 0.5),
      ...layers,
      shade([0, low], bottomMm / 2, 70, 0.3),
      ...(topMm ? [shade([0, high], topMm / 2, 70, 0.3)] : []),
      ...motors.map((side) => shade(MOTOR_AT(side), 32, 24, 0.3)),
      ...bearing(low),
      ...(topMm ? bearing(high) : []),
      ...motors.flatMap(motor),
    ],
    /** Shadow of the ball on the wall. */
    shade: (center: Flat, r: number) => shade(center, r, 80, 0.26),
  };
};

const TIRE = { half: 19, wall: 13, web: 11 };

/** One flywheel, split where the ball sits between its tread and its near face. */
export const wheelFor = (mm: number, side: 1 | -1, turn: number) => {
  const paint: Finish = side > 0 ? PAINT.top : PAINT.bottom;
  const r = mm / 2;
  const hub = r - TIRE.wall;
  const { half, web } = TIRE;
  const fixed = crosswise(hubAt(mm, side));
  const axis = crosswise(hubAt(mm, side), (-turn * 360) / TAU);
  const { near } = facing(axis);
  const grooves = Math.round(r * 0.8);
  const visible = Array.from({ length: grooves }, (_, i) => (i * TAU) / grooves).filter(
    (a) => Math.cos(a - near) > 0.05
  );
  const inner = 15 + (hub - 24) * 0.12;
  const windows = spread(5, 90).map((a) =>
    kidney(inner, hub - 3.5, radians(a), radians(36) - 5 / hub, Math.min(4, (hub - inner) / 4))
  );
  const face = (points: readonly Flat[], s: number) => points.map((p) => place(axis, p, s));
  return {
    back: [
      ...barrel(fixed, r - 1.6, -half, 1.6 - half, "rubber", r),
      ...barrel(fixed, r, 1.6 - half, half - 1.6, "rubber"),
      lines(
        visible.map((a): Contour => [at(axis, r, a, 4 - half), at(axis, r, a, half - 4)]),
        tone("cavity", 0),
        1.1,
        0.75
      ),
      ...barrel(fixed, r, half - 1.6, half, "rubber", r - 1.6),
    ] as Layer[],
    front: [
      ...ring(fixed, 0, hub, -half, "cavity"),
      ...bore(fixed, hub, web - 8, half, "aluminum"),
      { d: pathOf([circle(fixed, hub, web - 8)]), fill: tone("cavity", 0.3) },
      ...barrel(fixed, 9, -half, web - 8, "steel"),
      ...openings(axis, windows, web - 8, web, paint),
      {
        d: pathOf([circle(fixed, hub, web), ...windows.map((w) => face(w, web))]),
        fill: tone(paint, 0.54),
        stroke: edgeOf(paint),
        width: 0.5,
        hollow: true,
      },
      ...ring(fixed, hub, r - 1.6, half, "rubber", 1, 1.08),
      lines([circle(fixed, r - 3.4, half), circle(fixed, hub + 2.6, half)], GLINT, 0.4, 0.3),
      lines(
        spread(Math.round(r * 0.9)).map((a): Contour => [
          at(axis, hub + 4.4, radians(a), half),
          at(axis, r - 5, radians(a), half),
        ]),
        GLINT,
        0.5,
        0.2
      ),
      ...ring(fixed, hub - 1.2, hub + 1, half, "aluminum"),
      // One painted mark shows how far the wheel has turned.
      {
        d: pathOf([stripe(axis, hub + 1, r - 1.8, half, (side * -TAU) / 4, 3.4)]),
        fill: GLINT,
        stroke: EDGE,
        width: 0.3,
      },
      ...lathe(
        axis,
        [
          [web, 14],
          [web + 5, 14],
          [web + 6, 13],
        ],
        "aluminum"
      ),
      ...screws(
        axis,
        spread(3, 90).map((a) => polar(10.4, a)),
        web + 6,
        1.9,
        1
      ),
      ...plate(axis, polygon(6, 6.6), web + 6, 44, "steel", { chamfer: 0.8 }),
      ...screws(axis, [[0, 0]], 44, 3.4, 2),
    ] as Layer[],
  };
};

/** Hood with its near half cut away. The painted section shows its true curve. */
export const hoodFor = (mm: number): Layer[] => {
  const axis = crosswise(hubAt(mm, -1));
  const r = hoodRadius(mm);
  const outer = r + HOOD.thick;
  const [exit, entry] = hoodSpan(mm);
  const [a, b] = [radians(exit), radians(entry)];
  const section = sector(r, outer, exit, entry);
  const shell = (s0: number, s1: number, radius: number): Contour => [
    arc(axis, radius, s0, a, b),
    arc(axis, radius, s1, b, a),
  ];
  const rib = (s: number) => plate(axis, sector(outer - 1, outer + 13, exit + 2, entry - 2), s, s + 5, "aluminum");
  const rows = Array.from({ length: 4 }, (_, i) => exit + 7 + ((entry - exit - 14) * i) / 3);
  return [
    ...rib(WALL.near),
    ...screws(
      axis,
      rows.map((angle) => polar(outer + 6, angle)),
      WALL.near + 5,
      3.4,
      2
    ),
    {
      d: pathOf([shell(WALL.near, HOOD.cut, outer)]),
      fill: across(axis, outer, 0, "aluminum"),
      stroke: EDGE,
      width: 0.4,
    },
    ...rib(-34),
    {
      d: pathOf([section.map((p) => place(axis, p, HOOD.cut))]),
      fill: tone(PAINT.top, 0.56),
      stroke: edgeOf(PAINT.top),
      width: 0.5,
    },
    lines(
      Array.from({ length: Math.floor((entry - exit) / 2.2) }, (_, i): Contour => {
        const angle = exit + 1 + i * 2.2;
        return [polar(r, angle), polar(outer, angle + 1.4)].map((p) => place(axis, p, HOOD.cut));
      }),
      edgeOf(PAINT.top),
      0.5,
      0.8
    ),
  ];
};
