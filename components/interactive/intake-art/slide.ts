import { INTAKE, intakeAt, type IntakePose } from "@/lib/intake";

import { EDGE, type Finish } from "../illustration/materials";
import type { Layer } from "../illustration/solids";
import { place, polar, type Flat } from "../illustration/space";
import { headFrame, PLATE, ROLLER, ROLLER_MOTOR, TIE } from "./head";
import type { Machine } from "./machine";
import { crossTie, posts } from "./robot";
import { around, belt, drilled, motor, pulley, rect, row, type Round } from "./shapes";
import { barrel, crosswise, lines, PAINT, plate, screws, slideTo } from "./studio";

const { pivot } = INTAKE;
const SLOPE = intakeAt("slide", 1).linkDeg;
/** The rails run parallel to the path of the roller, this far above it. */
const LIFT = 60;
const [dx, dz] = polar(LIFT, SLOPE + 90);

/** Rail frame with its origin beside the stowed roller. Local x runs down the slope. */
const RAIL = crosswise(pivot.x + dx, pivot.z + dz, SLOPE);

/** Depth of each telescoping stage, from the frame out. */
const STAGE = { fixed: [134, 140], middle: [140, 147], carrier: [147, 155], hanger: [155, 160] } as const;
const flip = ([s0, s1]: readonly [number, number]): Flat => [-s1, -s0];

const rail = (
  [x0, x1]: Flat,
  half: number,
  depth: Flat,
  finish: Finish,
  holes: readonly Flat[],
  r: number
): Layer[] => [
  ...plate(RAIL, rect(x0, -half, x1, half, 1.5), depth[0], depth[1], finish),
  ...drilled(RAIL, holes, depth[1], r),
];

const fixed = (depth: Flat) => rail([-284, -8], 22, depth, "aluminum", row(-270, -24, 24.6), 3.4);
/** Lips along the near rail that keep the middle stage on track. The far rail hides its own. */
const LIPS = [-20, 20].flatMap((y) =>
  plate(RAIL, rect(-284, y - 2, -8, y + 2, 0.5), STAGE.fixed[1], STAGE.fixed[1] + 3, "aluminum")
);
const middle = (depth: Flat): Layer[] => [
  ...rail([-282, -10], 15, depth, PAINT, row(-268, -24, 24.4), 3),
  lines(
    [-11, 11].map((y) => [place(RAIL, [-282, y], depth[1]), place(RAIL, [-10, y], depth[1])]),
    EDGE,
    0.4,
    0.6
  ),
];
const carrier = (depth: Flat): Layer[] => rail([-280, -12], 9, depth, "steel", row(-268, -110, 22.6), 2.6);

const BELT: Flat = [141, 148];
const IDLERS: readonly Round[] = [
  [-272, 38, 11],
  [-34, 38, 11],
];
const bracket = ([x, y, r]: Round): Layer[] =>
  plate(RAIL, around([x, y, r + 4], [x - 12, 14, 8], [x + 12, 14, 8]), 130, 134, "steel");

/** Clamp that ties the middle stage to the lower run of the belt. */
const CLAMP: Layer[] = [
  ...plate(RAIL, rect(-270, 10, -248, 31, 2), 147, 151, "steel"),
  ...screws(
    RAIL,
    [
      [-265, 26],
      [-253, 26],
      [-259, 14],
    ],
    151,
    2.4,
    1
  ),
];

/** Plate that hangs the head below the carrier, in the head's own frame. */
const hanger = (s0: number, s1: number): Layer[] => {
  const axis = crosswise(0, 0);
  const point = (x: number, y: number, r: number): Round => {
    const [px, , pz] = place(crosswise(dx, dz, SLOPE), [x, y], 0);
    return [px, pz, r];
  };
  const [front, back] = [point(-26, 0, 11), point(-96, 0, 11)];
  return [
    ...plate(axis, around(front, back, [...TIE, 14]), s0, s1, PAINT, {
      holes: [around(point(-48, -8, 5), point(-74, -8, 5), [TIE[0] + 8, TIE[1] + 24, 5])],
    }),
    ...screws(
      axis,
      [front, back, point(-61, 4, 0), [...TIE, 0]].map(([x, y]): Flat => [x, y]),
      s1,
      4,
      1.6
    ),
  ];
};

const spacer = (s0: number, s1: number) => barrel(crosswise(...TIE), 11, s0, s1, "aluminum");
const HEAD = headFrame(0);
const PARTS = {
  farHanger: [...hanger(-STAGE.hanger[1], -STAGE.hanger[0]), ...spacer(-STAGE.hanger[0], -PLATE.outside)],
  farCarrier: carrier(flip(STAGE.carrier)),
  farMiddle: middle(flip(STAGE.middle)),
  middle: [...middle([...STAGE.middle]), ...CLAMP],
  carrier: carrier([...STAGE.carrier]),
  hanger: hanger(...STAGE.hanger),
  spacer: spacer(PLATE.outside, STAGE.hanger[0]),
};

const FRAME: Layer[] = (() => {
  const [farRear, nearRear] = posts(-293, 500, 12.7);
  const [farFront, nearFront] = posts(-216, 450, 12.7);
  const [mx, , mz] = place(RAIL, [IDLERS[0][0], IDLERS[0][1]], 0);
  return [
    ...fixed(flip(STAGE.fixed)),
    ...farRear,
    ...farFront,
    ...crossTie(-293, 300),
    ...motor(crosswise(mx, mz), 130),
    ...crossTie(-216, 300),
    ...nearRear,
    ...nearFront,
  ];
})();

const NEAR_RAIL: Layer[] = [
  ...IDLERS.flatMap(bracket),
  ...fixed([...STAGE.fixed]),
  ...LIPS,
  ...belt(RAIL, IDLERS, BELT),
];

/** Telescoping rails carry the head straight down the slope. The middle stage moves half as far as the carrier. */
export const slide = ({ roller }: IntakePose): Machine => {
  const along = { x: roller.x - pivot.x, z: roller.z - pivot.z };
  const at = slideTo(roller);
  const whole = slideTo(along);
  const half = slideTo({ x: along.x / 2, z: along.z / 2 });
  const travel = Math.hypot(along.x, along.z) / 2;
  const turn = (travel / IDLERS[0][2]) * (180 / Math.PI);
  return {
    back: [
      { layers: ROLLER_MOTOR, at },
      { layers: PARTS.farHanger, at },
      { layers: PARTS.farCarrier, at: whole },
      { layers: PARTS.farMiddle, at: half },
    ],
    frame: FRAME,
    front: [
      { layers: HEAD.back, at },
      { layers: ROLLER, at },
      { layers: HEAD.front, at },
      { layers: PARTS.spacer, at },
      { layers: NEAR_RAIL },
      {
        layers: IDLERS.flatMap(([x, y, r]) => {
          const [px, , pz] = place(RAIL, [x, y], 0);
          return pulley(crosswise(px, pz, turn), r, BELT[1]);
        }),
      },
      { layers: PARTS.middle, at: half },
      { layers: PARTS.carrier, at: whole },
      { layers: PARTS.hanger, at },
    ],
  };
};
