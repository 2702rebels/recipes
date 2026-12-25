import { INTAKE } from "@/lib/intake";

import { edgeOf, GLINT, tone } from "../illustration/materials";
import { stripe } from "../illustration/outlines";
import type { Layer } from "../illustration/solids";
import { place, type Axis, type Flat } from "../illustration/space";
import { around, band, bolt } from "./shapes";
import { barrel, crosswise, lathe, lines, PAINT, pathOf, plate, screws } from "./studio";

/* The intake head, drawn with the center of its roller at the origin. All three designs carry the same head. */

const R = INTAKE.radius;
/** Half the length of the roller. */
export const HALF = 122;
const WHEELS = 6;
const GAP = 15;
const WHEEL = (2 * HALF - (WHEELS - 1) * GAP) / WHEELS;
/** The end plates sit just outside the roller. */
export const PLATE = { inside: 126, outside: 132 };

const ORIGIN = crosswise(0, 0);

/** Tube behind the roller that ties the end plates together, in the head's own frame. */
export const TIE: Flat = [-51.6, 34.4];

/** Radius of an end plate around the roller. The soft wheels stick out past it. */
const FACE = 36;

/** Small motor on the far end of the roller. */
export const ROLLER_MOTOR: Layer[] = lathe(
  ORIGIN,
  [
    [-184, 14],
    [-182, 18],
    [-142, 18],
    [-142, 22],
    [-PLATE.outside, 22],
  ],
  "anodized"
);

const wheel = (s0: number): Layer[] => {
  const s1 = s0 + WHEEL;
  return [
    ...lathe(
      ORIGIN,
      [
        [s0, R - 5],
        [s0 + 4, R],
        [s1 - 4, R],
        [s1, R - 5],
      ],
      "rubber"
    ),
    lines([band(ORIGIN, R, (s0 + s1) / 2)], tone("cavity", 0), 0.7, 0.7),
    lines([band(ORIGIN, R, s1 - 4)], GLINT, 0.5, 0.3),
  ];
};

/** Shaft with soft wheels and painted spacers between them. It looks the same at every angle. */
export const ROLLER: Layer[] = [
  ...barrel(ORIGIN, 9, -PLATE.inside, -HALF, "steel"),
  ...Array.from({ length: WHEELS }, (_, i) => {
    const s0 = -HALF + i * (WHEEL + GAP);
    const s1 = s0 + WHEEL;
    return [...wheel(s0), ...(s1 < HALF - 1 ? barrel(ORIGIN, R - 5, s1, s1 + GAP, PAINT) : [])];
  }).flat(),
  ...barrel(ORIGIN, 9, HALF, PLATE.inside, "steel"),
];

/** End plates and the tube between them, with the head turned by an angle in degrees. */
export const headFrame = (headDeg: number) => {
  const axis: Axis = crosswise(0, 0, headDeg);
  const outline = around([0, 0, FACE], [...TIE, 17]);
  const [x, , z] = place(axis, TIE, 0);
  return {
    back: [
      ...plate(axis, outline, -PLATE.outside, -PLATE.inside, "anodized"),
      ...barrel(crosswise(x, z), 11, -PLATE.inside, PLATE.inside, "aluminum"),
    ],
    front: [
      ...plate(axis, outline, PLATE.inside, PLATE.outside, "anodized"),
      {
        d: pathOf([stripe(axis, 11, FACE - 1.5, PLATE.outside, 0, 6)]),
        fill: GLINT,
        stroke: edgeOf("anodized"),
        width: 0.3,
      },
      ...bolt(axis, [0, 0], PLATE.outside, 10),
      ...screws(axis, [TIE], PLATE.outside, 4, 1.6),
    ] as Layer[],
  };
};
