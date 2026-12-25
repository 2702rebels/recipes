import type { CrtGearing } from "@/lib/homing";

import type { Finish } from "../illustration/materials";
import { rounded, spurTooth, type Tooth } from "../illustration/outlines";
import { solidsFor, toothRim } from "../illustration/solids";
import { at, cameraAt, polar, radians, upright, type Axis, type Flat } from "../illustration/space";

/*
 * Where things are. The turret axis is the z axis and the bench top is at z = 0. Zero heading points away from the
 * viewer, and positive angles turn counterclockwise seen from above.
 */

export const VIEW_BOX = { width: 600, height: 340 };

/** World directions of the turret's zero mark and of both pinions' zero marks, in degrees. */
export const HEADING = 90;
export const PINION_ZERO = 270;

const CAMERA = cameraAt({ azimuth: radians(270), elevation: radians(46), scale: 1, origin: [300, 172] });
export const { pathOf, plane } = CAMERA;

export const {
  brushed,
  lines,
  barrel,
  bore,
  lathe,
  openings,
  plate,
  toothed,
  turning,
  screws,
  spheres,
  cable,
  fall,
  shadow,
  roundShadow,
} = solidsFor(CAMERA);

/** Heights of the horizontal levels, from the bench up. */
export const Z = {
  bench: -12,
  rail: 4,
  carriage: 9,
  dial: 20,
  dialTop: 23,
  gear: 25,
  gearTop: 35,
};

/** Pitch radius of the ring gear. It is fixed, so more teeth make smaller teeth and smaller pinions. */
export const RING = 188;
/** Radii of the flat faces inside the teeth, from the gear's rim in to the open center. */
export const FACE = { rim: 170, race: 143, dial: 133, bore: 106 };

export const CENTER = upright();

/** One encoder pinion and the encoder it turns. Angles are world directions in degrees. */
export interface Pinion {
  name: "a" | "b";
  finish: Finish;
  teeth: number;
  tooth: Tooth;
  /** Direction from the turret axis. */
  toward: number;
  /** Distance from the turret axis. */
  reach: number;
  axis: Axis;
  tip: number;
  /** Radius of the encoder's fixed dial. */
  dial: number;
}

/** Ring gear and both pinions, placed so their teeth mesh. */
export interface Train {
  turret: number;
  tooth: Tooth;
  pinions: readonly Pinion[];
}

const SEATS = [
  { name: "a", finish: "amber", seat: 212 },
  { name: "b", finish: "blue", seat: 328 },
] as const;

/**
 * Direction near `seat` where a pinion meshes and also has a tooth on its zero mark while the ring has a tooth at zero
 * heading. Rolling the pinion around the ring by a degree or so is enough to line both up.
 */
const meshAt = (seat: number, turret: number, teeth: number) => {
  const pitch = 360 / teeth;
  // Direction of one of the pinion's teeth if it meshed right at the seat, measured from its zero mark.
  const miss = seat + 180 + pitch / 2 - (turret / teeth) * (HEADING - seat) - PINION_ZERO;
  return seat - (miss - Math.round(miss / pitch) * pitch) / (1 + turret / teeth);
};

/** Places the train for one set of tooth counts. */
export const trainFor = ({ turret, a, b }: CrtGearing): Train => {
  const toothSize = (2 * RING) / turret;
  return {
    turret,
    tooth: spurTooth(turret, toothSize),
    pinions: SEATS.map(({ name, finish, seat }) => {
      const teeth = name === "a" ? a : b;
      const r = (toothSize * teeth) / 2;
      const toward = meshAt(seat, turret, teeth);
      const reach = RING + r;
      const tip = r + toothSize;
      return {
        name,
        finish,
        teeth,
        tooth: spurTooth(teeth, toothSize),
        toward,
        reach,
        axis: upright(...polar(reach, toward)),
        tip,
        dial: Math.max(28, tip + 14 - r / 8),
      };
    }),
  };
};

/** Rectangle with rounded corners that is centered on y = 0. */
export const slab = (x0: number, x1: number, y: number, r: number) =>
  rounded(
    [
      [x0, -y],
      [x1, -y],
      [x1, y],
      [x0, y],
    ],
    r,
    4
  );

/** Outline of a toothed gear in its own plane, with a tooth centered at `start` degrees. */
export const gearOutline = (count: number, tooth: Tooth, start: number) =>
  toothRim(count, tooth, radians(start), (r, a) => at(CENTER, r, a, 0)).map(([x, y]): Flat => [x, y]);
