import { EDGE, GLINT, INK, tone } from "../illustration/materials";
import type { Layer } from "../illustration/solids";
import type { Flat, Vec } from "../illustration/space";
import { CABLE_Y, DRUM, DRUM_R, ENDS, MAX_PLATES, PLATE, RUN, SHEAVE_R, SHEAVES, SHELF, STROKE, ZERO } from "./layout";
import { band, block, box, drilled, prism, rod, row, screws } from "./solids";
import { line, PER_METER } from "./space";

const mirrored = (outline: readonly Flat[]): Flat[] => outline.map(([x, z]): Flat => [-x, z]).reverse();

/** Punched rectangular tube standing upright, open at the top with a plug in it. */
const upright = (
  x: number,
  halfWidth: number,
  halfDepth: number,
  z0: number,
  z1: number,
  finish: "anodized" | "aluminum"
) => {
  const count = Math.round((z1 - z0 - 10) / 8) + 1;
  return [
    ...box([x - halfWidth, -halfDepth, z0], [x + halfWidth, halfDepth, z1], finish, finish === "anodized" ? 1.15 : 1),
    {
      d: line([
        [x + halfWidth - 1, halfDepth, z0],
        [x + halfWidth - 1, halfDepth, z1],
      ]),
      stroke: tone(finish, 0.2),
      width: 0.8,
      opacity: 0.55,
    },
    ...drilled(row([x, halfDepth, z0 + 5], [x, halfDepth, z1 - 5], count), 1.45),
    ...prism(
      "top",
      block(x - halfWidth + 1.4, -halfDepth + 1.4, x + halfWidth - 1.4, halfDepth - 1.4, 1),
      z1,
      z1 + 1.2,
      "rubber"
    ),
  ];
};

/** Punched tube lying across the frame. */
const crossbar = (low: Vec, high: Vec, finish: "anodized" | "aluminum") => [
  ...box(low, high, finish),
  ...drilled(
    row(
      [low[0] + 5, high[1], (low[2] + high[2]) / 2],
      [high[0] - 5, high[1], (low[2] + high[2]) / 2],
      Math.round((high[0] - low[0] - 10) / 8) + 1
    ),
    1.35
  ),
];

const FOOT = 82;
const INNER = 66;

const BASE_OUTLINE: Flat[] = [
  [-98, -30],
  [98, -30],
  [109, -19],
  [109, 25],
  [94, 40],
  [-94, 40],
  [-109, 25],
  [-109, -19],
];
const inset = (outline: readonly Flat[], by: number): Flat[] =>
  outline.map(([x, y]): Flat => [x - Math.sign(x) * by, y - Math.sign(y - 5) * by]);

/** Rubber feet, heavy base plate, and its engraved line, screws, and label. */
export const BASE: Layer[] = [
  ...[-82, 0, 82].flatMap((x) => rod("z", [x, 30, 0], 8, -13.5, -8, "rubber")),
  ...prism("top", BASE_OUTLINE, -9, 0, "anodized", { dim: 1.05 }),
  {
    d: line(
      inset(BASE_OUTLINE, 3.5).map(([x, y]) => [x, y, 0]),
      false
    ),
    stroke: INK,
    width: 0.8,
    opacity: 0.7,
  },
  {
    d: line(
      inset(BASE_OUTLINE, 3.9).map(([x, y]) => [x, y, 0]),
      false
    ),
    stroke: GLINT,
    width: 0.35,
    opacity: 0.35,
  },
  ...screws(
    [
      [-101, 22, 0],
      [-88, 35, 0],
      [88, 35, 0],
      [101, 22, 0],
      [101, -20, 0],
    ],
    1.4
  ),
  ...prism("front", block(28, -7.2, 62, -1.8, 0.8), 40, 40.6, "aluminum", { dim: 0.95 }),
  ...screws(
    [
      [30.6, 40.6, -4.5],
      [59.4, 40.6, -4.5],
    ],
    0.6
  ),
  {
    d:
      line([
        [35, 40.6, -3.6],
        [55, 40.6, -3.6],
      ]) +
      line([
        [35, 40.6, -5.4],
        [49, 40.6, -5.4],
      ]),
    stroke: INK,
    width: 0.7,
    opacity: 0.65,
  },
];

const FIXED_TOP = 214;

const STAFF = { left: 94, right: 104, y: 12 };
const STAFF_TOP = ZERO + 2 * STROKE + 7;
const tick = (meters: number, length: number) => {
  const z = ZERO + meters * PER_METER;
  return line([
    [STAFF.left, STAFF.y, z],
    [STAFF.left + length, STAFF.y, z],
  ]);
};
const ticks = (step: number, length: number) =>
  Array.from({ length: Math.round((2 * STROKE) / (step * PER_METER)) + 1 }, (_, i) => tick(i * step, length)).join("");

/** Height scale with a long mark every 20 cm and a short mark every 5 cm. */
const SCALE_RULE: Layer[] = [
  ...box([FOOT, -2, 24], [STAFF.left + 4, 9, 30], "steel"),
  ...box([FOOT, -2, 184], [STAFF.left + 4, 9, 190], "steel"),
  ...box([STAFF.left - 1.5, 5, 0], [STAFF.right + 1.5, 16, 6], "steel"),
  ...box([STAFF.left, 9, 6], [STAFF.right, STAFF.y, STAFF_TOP], "aluminum", 1.35),
  { d: ticks(0.05, 3), stroke: INK, width: 0.6, opacity: 0.75 },
  { d: ticks(0.1, 5), stroke: INK, width: 0.8, opacity: 0.85 },
  { d: ticks(0.2, 10), stroke: INK, width: 1.4 },
  ...screws(
    [
      [99, STAFF.y, 27],
      [99, STAFF.y, 187],
    ],
    1.1
  ),
];

/** Back crossbars, the two outer uprights, the stops, and the scale. */
export const FRAME: Layer[] = [
  ...crossbar([-FOOT, -20, 0], [FOOT, -10, 9], "anodized"),
  ...crossbar([-FOOT, -20, FIXED_TOP - 13], [FOOT, -10, FIXED_TOP - 2], "anodized"),
  ...SCALE_RULE,
  ...[FOOT, -FOOT].flatMap((x) => [
    ...prism("top", block(x - 10, -12, x + 10, 12, 2), 0, 2.4, "steel"),
    ...screws(
      [
        [x - 7.6, 9, 2.4],
        [x + 7.6, 9, 2.4],
      ],
      1.1
    ),
    ...rod("z", [x < 0 ? -INNER : INNER, 0, 0], 4.4, 0, 9, "rubber"),
    ...upright(x, 6, 6, 2.4, FIXED_TOP, "anodized"),
  ]),
];

const LIFT_TOP = 243;
const BAR_Y = 13;

/** Bearing plate with one bolt in each tube and a roller between them. */
const bearing = (outer: number, inner: number, z: number, y: number) => {
  const [a, b] = [Math.min(outer, inner), Math.max(outer, inner)];
  return [
    ...prism("front", block(a, z - 5, b, z + 5, 2.5), y, y + 2.4, "steel", { dim: 1.15 }),
    ...screws(
      [
        [a + 4.6, y + 2.4, z],
        [b - 4.6, y + 2.4, z],
      ],
      1.8
    ),
  ];
};

/** Standoff that carries a sheave out to the cable plane. */
const boss = ({ x, z }: { x: number; z: number }, y: number): Layer[] => [
  ...prism("front", block(x - 7, z - 6, x + 7, z + 6, 3), y, y + 2.5, "steel"),
  ...screws(
    [
      [x - 4.6, y + 2.5, z + 3.4],
      [x - 4.6, y + 2.5, z - 3.4],
    ],
    0.9
  ),
  ...rod("y", [x, 0, z], 3.6, y + 2.5, CABLE_Y - 3, "steel"),
];

/** Inner uprights, the bottom bar, its bearings, and the pointer that reads stage height. */
export const STAGE_BACK: Layer[] = [
  ...[INNER, -INNER].flatMap((x) => upright(x, 5, 5, 13, LIFT_TOP, "aluminum")),
  // The upper carriage sliders reach these stops after one full stroke.
  ...box([-61, -4, 90 + STROKE], [-54, 4, 98 + STROKE], "anodized"),
  ...box([54, -4, 90 + STROKE], [61, 4, 98 + STROKE], "anodized"),
  ...crossbar([-INNER - 4, 5, 40], [INNER + 4, BAR_Y, 50], "aluminum"),
  ...prism(
    "front",
    [
      [60, ZERO - 4.5],
      [86, ZERO - 4.5],
      [STAFF.left - 0.5, ZERO],
      [60, ZERO],
    ],
    6.5,
    8.5,
    "steel",
    { dim: 1.2 }
  ),
  ...screws([[66, 8.5, ZERO - 2.3]], 1),
];

/** Bearings at the bottom of the stage. They ride on the outer uprights. */
export const STAGE_BEARINGS: Layer[] = [...bearing(90, 61, 33.5, 6.5), ...bearing(-90, -61, 33.5, 6.5)];

/** Top bar of the stage and the standoff for its sheave. */
export const STAGE_TOP: Layer[] = [
  ...crossbar([-INNER - 4, 5, 229], [INNER + 4, BAR_Y, 239], "aluminum"),
  ...boss(SHEAVES.upper, BAR_Y),
];

/** Standoff for the sheave at the bottom of the continuous stage. */
export const LOWER_BOSS = boss(SHEAVES.lower, BAR_Y);

/** Bearings at the top of the outer uprights. The left one also carries the fixed sheave. */
export const FRAME_BEARING_RIGHT = bearing(90, 61, 205, 6.5);
export const FRAME_BEARING_LEFT: Layer[] = [
  ...prism(
    "front",
    [
      [-89, 180],
      [-79, 180],
      [-58, 194],
      [-56, 197],
      [-56, 211],
      [-59, 214],
      [-89, 214],
    ],
    6.5,
    9,
    "steel",
    { dim: 1.15 }
  ),
  ...screws(
    [
      [-85, 9, 210],
      [-85, 9, 197],
      [-85, 9, 184],
    ],
    1.6
  ),
  ...rod("y", [SHEAVES.fixed.x, 0, SHEAVES.fixed.z], 5.4, 9, 12, "steel"),
  ...rod("y", [SHEAVES.fixed.x, 0, SHEAVES.fixed.z], 3.6, 12, CABLE_Y - 3, "steel"),
];

const WINDOW: Flat[] = [
  [-45, 63],
  [-29, 63],
  [-45, 83],
];
const CENTRE_WINDOW: Flat[] = [
  [-24, 63],
  [24, 63],
  [36, 83],
  [-36, 83],
];

/** Plate on four sliders, a shelf with side gussets, and the pointer that reads carriage height. */
export const CARRIAGE: Layer[] = [
  ...[57, -57].flatMap((x) =>
    [58, 80].flatMap((z) => [
      ...box([x - 3.4, -4, z], [x + 3.4, 4, z + 10], "rubber", 1.2),
      ...screws([[x, 4, z + 5]], 1.3),
    ])
  ),
  ...prism("front", block(-54, SHELF - 4, 54, 92, 3), -3, 0, "aluminum", {
    holes: [WINDOW, mirrored(WINDOW), CENTRE_WINDOW],
    dim: 0.94,
  }),
  ...screws(
    [
      [-49, 0, 88],
      [49, 0, 88],
      [-49, 0, 57.5],
      [49, 0, 57.5],
    ],
    1.4
  ),
  ...prism("top", block(-33, 0, 33, 17, 2), SHELF - 4, SHELF, "aluminum"),
  ...prism(
    "front",
    [
      [33, ZERO],
      [97, ZERO],
      [88, ZERO + 5],
      [33, ZERO + 5],
    ],
    14,
    16,
    "steel",
    { dim: 1.2 }
  ),
];
/** Painted tip of the carriage pointer. */
export const POINTER_TIP = line(
  [
    [84, 16, ZERO + 0.4],
    [96, 16, ZERO + 0.4],
    [88, 16, ZERO + 4.6],
    [84, 16, ZERO + 4.6],
  ],
  false
);

/** Bracket on the carriage that reaches over the payload to the cable. */
export const CARRIAGE_LUG: Layer[] = [
  ...prism(
    "top",
    [
      [-12, 0],
      [6, 0],
      [2, 27],
      [-8, 27],
    ],
    85.5,
    89,
    "aluminum"
  ),
  ...screws(
    [
      [-8, 4, 89],
      [2, 4, 89],
    ],
    1.1
  ),
  ...box([RUN[3] - 2.6, CABLE_Y - 2.4, 89], [RUN[3] + 2.6, CABLE_Y + 2.4, 93], "steel", 1.2),
];

/** Payload plates on two studs, one stack for each count. */
export const PAYLOADS: Layer[][] = Array.from({ length: MAX_PLATES + 1 }, (_, count) => {
  const top = SHELF + count * PLATE;
  return [
    ...Array.from({ length: count }, (_, i) => {
      const z = SHELF + i * PLATE;
      return [
        ...prism("top", block(-26, 1, 26, 16, 2.5), z, z + PLATE, "anodized", { dim: 1.2 }),
        {
          d: line([
            [-5, 16, z + PLATE / 2],
            [5, 16, z + PLATE / 2],
          ]),
          stroke: GLINT,
          width: 1.1,
          opacity: 0.75,
        },
      ];
    }).flat(),
    ...[15, -15].flatMap((x) => [
      ...rod("z", [x, 8.5, 0], 1.5, top, 84.5, "steel"),
      ...rod("z", [x, 8.5, 0], 3.2, top, top + 2, "steel", 1.1),
    ]),
  ];
});

/** Crimp sleeve and pin at the end of a cable. The cable leaves its top at the given point. */
const crimp = (x: number, z: number): Layer[] => [
  ...rod("z", [x, CABLE_Y, 0], 2.3, z - 5.5, z, "steel", 1.2),
  { d: band("z", [x, CABLE_Y, z - 1.8], 2.3) + band("z", [x, CABLE_Y, z - 3.7], 2.3), stroke: EDGE, width: 0.5 },
];

export const CARRIAGE_END = crimp(RUN[3], ENDS.carriage);

/** Lug that ties the drum cable to the bottom bar of the cascade stage. */
export const STAGE_END: Layer[] = [
  ...prism("front", block(RUN[1] - 7, 40, RUN[1] + 7, 52, 2.5), BAR_Y, BAR_Y + 2.5, "steel"),
  ...screws(
    [
      [RUN[1] - 4, BAR_Y + 2.5, 43.5],
      [RUN[1] + 4, BAR_Y + 2.5, 43.5],
    ],
    1
  ),
  ...box([RUN[1] - 3.6, BAR_Y + 2.5, 47], [RUN[1] + 3.6, CABLE_Y + 2.6, 54.5], "steel", 1.1),
  ...screws([[RUN[1], CABLE_Y + 2.6, 50.8]], 1.5),
  ...crimp(RUN[1], ENDS.stage),
];

/** Post that ties the lift cable of the cascade to the base. */
export const ANCHOR: Layer[] = [
  ...prism("top", block(RUN[2] - 8, CABLE_Y - 7, RUN[2] + 8, CABLE_Y + 7, 2), 0, 2.2, "steel"),
  ...screws(
    [
      [RUN[2] - 5.5, CABLE_Y + 4.5, 2.2],
      [RUN[2] + 5.5, CABLE_Y + 4.5, 2.2],
    ],
    1.1
  ),
  ...box([RUN[2] - 3.8, CABLE_Y - 3, 2.2], [RUN[2] + 3.8, CABLE_Y + 3, 20], "steel", 1.1),
  ...screws([[RUN[2], CABLE_Y + 3, 15]], 1.7),
  ...crimp(RUN[2], ENDS.anchor),
];

const cheek = (x: number): Layer[] => {
  const outline: Flat[] = [
    [DRUM.y - 11, 2],
    [DRUM.y + 11, 2],
    ...Array.from({ length: 13 }, (_, i): Flat => {
      const a = (i / 12) * Math.PI;
      return [DRUM.y + 9 * Math.cos(a), DRUM.z + 9 * Math.sin(a)];
    }),
  ];
  return prism("left", outline, x + 2.4, x, "aluminum");
};

/** Radius of the drum flanges. */
export const FLANGE_R = 10;
/** Drum shaft, motor, gearbox, and the plates that hold them. The drum itself turns, so it is drawn separately. */
export const MOTOR: Layer[] = [
  ...prism("top", block(-101, DRUM.y - 13, -36, DRUM.y + 14, 2), 0, 2, "steel"),
  ...screws(
    [
      [-97, DRUM.y + 11, 2],
      [-64, DRUM.y + 11, 2],
      [-40, DRUM.y + 11, 2],
    ],
    1.2
  ),
  ...rod("x", [0, DRUM.y, DRUM.z], 8.8, -36, -39, "steel"),
  ...rod("x", [0, DRUM.y, DRUM.z], 8.2, -39, -56, "anodized"),
  {
    d: row([-41.5, DRUM.y, DRUM.z], [-53.5, DRUM.y, DRUM.z], 6)
      .map((p) => band("x", p, 8.2))
      .join(""),
    stroke: INK,
    width: 0.8,
    opacity: 0.8,
  },
  ...rod("x", [0, DRUM.y, DRUM.z], 9.4, -56, -63, "steel"),
  { d: band("x", [-59.5, DRUM.y, DRUM.z], 9.4), stroke: EDGE, width: 0.7 },
  ...cheek(DRUM.right + 4.6),
];

/** Power leads from the motor to a connector on the base. */
const LEADS = [0, 3.2].map((offset) =>
  line(
    Array.from({ length: 13 }, (_, i): Vec => {
      const t = i / 12;
      return [-37 + 30 * t, DRUM.y - 7 - offset, 9 + offset + 9 * Math.sin(t * Math.PI) * (1 - t) - 5 * t];
    })
  )
);
export const WIRING: Layer[] = [
  { d: LEADS.join(""), stroke: INK, width: 2.6 },
  { d: LEADS[0], stroke: tone("anodized", 0.7), width: 1.3 },
  { d: LEADS[1], stroke: tone("steel", 0.6), width: 1.3 },
  ...box([-8, DRUM.y - 13, 0], [4, DRUM.y - 4, 8], "rubber", 1.3),
];

/** Grooved core between two flanges. Wraps and stripes are drawn over it. */
export const DRUM_BODY: Layer[] = [
  ...rod("x", [0, DRUM.y, DRUM.z], FLANGE_R, DRUM.right + 2.4, DRUM.right, "steel", 0.8),
  ...rod("x", [0, DRUM.y, DRUM.z], DRUM_R - 1, DRUM.right, DRUM.left, "aluminum"),
];
export const DRUM_NEAR: Layer[] = [...rod("x", [0, DRUM.y, DRUM.z], FLANGE_R, DRUM.left, DRUM.left - 2.4, "steel")];
export const DRUM_CHEEK: Layer[] = [
  ...cheek(DRUM.left - 6.6),
  ...rod("x", [0, DRUM.y, DRUM.z], 3, DRUM.left - 6.6, DRUM.left - 9, "steel"),
];
/** Turning disc on the end of the drum shaft. Its face is painted separately. */
export const DISC = { r: 12, x: DRUM.left - 12 } as const;
export const DISC_BODY: Layer[] = rod("x", [0, DRUM.y, DRUM.z], DISC.r, DISC.x + 3, DISC.x, "anodized");

/** Far flange and hub of a sheave at the origin of the cable plane. */
export const SHEAVE_BACK: Layer[] = [
  ...rod("y", [0, 0, 0], SHEAVE_R + 2.2, CABLE_Y - 3, CABLE_Y - 1.2, "steel", 0.8),
  ...rod("y", [0, 0, 0], SHEAVE_R - 1.4, CABLE_Y - 1.2, CABLE_Y + 2, "aluminum"),
];
