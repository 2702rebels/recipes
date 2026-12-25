import { INTAKE, type IntakePose } from "@/lib/intake";

import type { Layer } from "../illustration/solids";
import { polar, type Flat } from "../illustration/space";
import { headFrame, PLATE, ROLLER, ROLLER_MOTOR, TIE } from "./head";
import type { Machine } from "./machine";
import { crossTie, posts, stop } from "./robot";
import { around, belt, bolt, drilled, motor, pulley, row, type Round } from "./shapes";
import { barrel, crosswise, lathe, PAINT, plate, screws, slideTo } from "./studio";

const { fourPivot, spacing, offset, deployed } = INTAKE;
const LENGTH = Math.hypot(deployed.x - offset.x - fourPivot.x, deployed.z - offset.z - fourPivot.z);
const SIDE = crosswise(0, 0);
/** Fixed pivots of the two cranks. */
const PIVOTS = [fourPivot, { x: fourPivot.x + spacing.x, z: fourPivot.z + spacing.z }] as const;
/** Joints on the coupler, measured from the roller. */
const JOINTS: readonly Flat[] = [
  [-offset.x, -offset.z],
  [spacing.x - offset.x, spacing.z - offset.z],
];

const EYE = 18;
const WAIST = 11.5;
const COUPLER: Flat = [PLATE.outside, 138];
const CRANK: Flat = [140, 151];
const BELT: Flat = [153, 160];
const MOTOR = { x: -276, z: 204 };
const PULLEYS: readonly Round[] = [
  [fourPivot.x, fourPivot.z, 34],
  [MOTOR.x, MOTOR.z, 13],
];
const STOPS = [
  [-99.8, 251],
  [-157.7, 337],
] as const;

/** Link with a round eye at each end and a narrower bar between them. */
const CRANK_OUTLINE: Flat[] = (() => {
  const neck = (Math.asin(WAIST / EYE) * 180) / Math.PI;
  const eye = (x: number, middle: number) =>
    Array.from({ length: 17 }, (_, i): Flat => {
      const [px, py] = polar(EYE, middle - (180 - neck) + ((360 - 2 * neck) * i) / 16);
      return [x + px, py];
    });
  return [...eye(LENGTH, 0), ...eye(0, 180)];
})();

const crank = (pivot: { x: number; z: number }, linkDeg: number, [s0, s1]: Flat): Layer[] => {
  const axis = crosswise(pivot.x, pivot.z, linkDeg);
  return [
    ...plate(axis, CRANK_OUTLINE, s0, s1, PAINT),
    ...drilled(axis, row(38, LENGTH - 38, 28), s1, 4.6),
    ...bolt(axis, [0, 0], s1, 9),
    ...bolt(axis, [LENGTH, 0], s1, 9),
  ];
};

/** Plate that joins both cranks to the head, drawn from the roller's center. */
const coupler = ([s0, s1]: Flat): Layer[] => [
  ...plate(SIDE, around([...JOINTS[1], 21], [...JOINTS[0], 23], [-36, 33, 19]), s0, s1, "aluminum", {
    holes: [around([-122, 145, 8], [-98, 109, 9])],
  }),
  ...screws(SIDE, [TIE, [-34, 36]], s1, 4, 1.6),
];

const HEAD = headFrame(0);
const PARTS = {
  farCoupler: coupler([-COUPLER[1], -COUPLER[0]]),
  coupler: coupler(COUPLER),
  tubes: JOINTS.flatMap(([x, z]) => barrel(crosswise(x, z), 9, -COUPLER[0], COUPLER[0], "aluminum")),
};
const BELT_LAYERS = belt(SIDE, PULLEYS, BELT);

const FRAME: Layer[] = (() => {
  const [first, second] = PIVOTS;
  const [farSecond, nearSecond] = posts(second.x, second.z + 32, 22);
  const [farFirst, nearFirst] = posts(first.x, first.z + 34, 22);
  return [
    ...farSecond,
    ...farFirst,
    ...PIVOTS.flatMap(({ x, z }) => barrel(crosswise(x, z), 8, -140, 130, "steel")),
    ...motor(crosswise(MOTOR.x, MOTOR.z), 130),
    ...crossTie(second.x, 260),
    ...crossTie(first.x, 230),
    ...nearSecond,
    ...nearFirst,
    ...plate(
      SIDE,
      around([MOTOR.x, MOTOR.z, 20], [-214, 134, 10], [-126, 134, 10], [-126, 214, 10], [-214, 226, 10]),
      130,
      134,
      "steel",
      { holes: [around([-196, 160, 12], [-150, 160, 12], [-150, 192, 12], [-196, 196, 12])] }
    ),
    ...screws(
      SIDE,
      [
        [-214, 134],
        [-126, 134],
        [-126, 214],
        [-214, 226],
      ],
      134,
      3.6,
      1.6
    ),
    ...plate(SIDE, around([first.x, first.z, 26], [...STOPS[0], 11], [...STOPS[1], 11]), 130, 133, "steel"),
    ...plate(SIDE, around([second.x, second.z, 26]), 130, 133, "steel"),
    ...PIVOTS.flatMap(({ x, z }) =>
      lathe(
        crosswise(x, z),
        [
          [133, 14],
          [140, 14],
        ],
        "steel"
      )
    ),
    ...STOPS.flatMap(([x, z]) => stop(x, z, [133, 151])),
  ];
})();

/** Two equal cranks stay parallel, so the coupler and the head keep their angle. */
export const fourBar = ({ roller, linkDeg }: IntakePose): Machine => {
  const at = slideTo(roller);
  const cranks = (depth: Flat) => [...PIVOTS].reverse().flatMap((pivot) => crank(pivot, linkDeg, depth));
  return {
    back: [{ layers: ROLLER_MOTOR, at }, { layers: cranks([-CRANK[1], -CRANK[0]]) }, { layers: PARTS.farCoupler, at }],
    frame: FRAME,
    front: [
      { layers: PARTS.tubes, at },
      { layers: HEAD.back, at },
      { layers: ROLLER, at },
      { layers: HEAD.front, at },
      { layers: PARTS.coupler, at },
      { layers: cranks(CRANK) },
      { layers: BELT_LAYERS },
      {
        layers: [
          ...pulley(crosswise(fourPivot.x, fourPivot.z, linkDeg), PULLEYS[0][2], BELT[1]),
          ...pulley(crosswise(MOTOR.x, MOTOR.z, (linkDeg * PULLEYS[0][2]) / PULLEYS[1][2]), PULLEYS[1][2], BELT[1]),
        ],
      },
    ],
  };
};
