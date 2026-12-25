/** Three ways to deploy the same intake roller. */
export type IntakeKind = "slapdown" | "slide" | "fourBar";

/** Side view in millimeters. Positive x points out from the bumper face and z rises from the floor. */
export interface Point {
  x: number;
  z: number;
}

/** Example dimensions. Both four-bar pivots and both moving joints share the same separation. */
export const INTAKE = {
  bumper: { back: -80, front: 0, bottom: 40, top: 180 },
  maxGapMm: 400,
  radius: 40,
  deployed: { x: 240, z: 80 },
  pivot: { x: -120, z: 320 },
  fourPivot: { x: -135, z: 290 },
  spacing: { x: -70, z: 104 },
  offset: { x: 75, z: -75 },
  stowDeg: 92,
} as const;

const { pivot, fourPivot, offset, deployed, stowDeg, radius, bumper } = INTAKE;
const rad = Math.PI / 180;

const crank = (base: Point, tip: Point) => {
  const dx = tip.x - base.x;
  const dz = tip.z - base.z;
  return { base, length: Math.hypot(dx, dz), endDeg: Math.atan2(dz, dx) / rad };
};

const arm = crank(pivot, deployed);
const link = crank(fourPivot, { x: deployed.x - offset.x, z: deployed.z - offset.z });

/** Position of the linkage and roller. Head angle is relative to its deployed orientation. */
export interface IntakePose {
  kind: IntakeKind;
  roller: Point;
  linkDeg: number;
  headDeg: number;
  reachMm: number;
  floorGapMm: number;
}

/** Pose at a fraction of the actuator stroke, from stowed (0) to deployed (1). */
export const intakeAt = (kind: IntakeKind, progress: number): IntakePose => {
  const { base, length, endDeg } = kind === "fourBar" ? link : arm;
  const linkDeg = kind === "slide" ? endDeg : stowDeg + progress * (endDeg - stowDeg);
  const joint =
    kind === "slide"
      ? { x: pivot.x + progress * (deployed.x - pivot.x), z: pivot.z + progress * (deployed.z - pivot.z) }
      : { x: base.x + length * Math.cos(linkDeg * rad), z: base.z + length * Math.sin(linkDeg * rad) };
  const roller = kind === "fourBar" ? { x: joint.x + offset.x, z: joint.z + offset.z } : joint;
  return {
    kind,
    roller,
    linkDeg,
    headDeg: kind === "slapdown" ? linkDeg - endDeg : 0,
    reachMm: Math.max(0, roller.x + radius - bumper.front),
    floorGapMm: roller.z - radius,
  };
};

/** The pivoting links reach farthest when horizontal. The slide reaches farthest at its end stop. */
export const furthestReach = (kind: IntakeKind) => {
  const { endDeg } = kind === "fourBar" ? link : arm;
  return intakeAt(kind, kind === "slide" ? 1 : stowDeg / (stowDeg - endDeg));
};

/** Treat contact at the limit as a fit, allowing for roundoff at the end of a swing. */
export const exceedsGap = (reachMm: number, gapMm: number) => reachMm > gapMm + 1e-8;
