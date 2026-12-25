/** Tooth counts of the illustrated gear pairs, in driving and driven order. */
export const MODULE_GEARS = {
  drive: [15, 45],
  steer: [12, 60],
  bevel: [16, 36],
} as const;

const reduction = ([input, output]: readonly [number, number]) => output / input;
const coupling = reduction(MODULE_GEARS.drive);
const driveRatio = coupling * reduction(MODULE_GEARS.bevel);
const steerRatio = reduction(MODULE_GEARS.steer);
const circumferenceMm = Math.PI * 4 * 25.4;

/** Rotor position and speed at the last speed or visibility change. A null timestamp means motion is paused. */
export interface DriveState {
  turns: number;
  rpm: number;
  sinceMs: number | null;
}

/** Total rotor angle in turns at a frame or input event, independent of the display frame rate. */
export const driveTurnsAt = ({ turns, rpm, sinceMs }: DriveState, nowMs: number) =>
  turns + (rpm * Math.max(0, nowMs - (sinceMs ?? nowMs))) / 60000;

/** Signed turns and wheel travel in millimeters since reset. Only shaft motion relative to the fork rolls the wheel. */
export const moduleMotion = ({ driveTurns, azimuthDeg }: { driveTurns: number; azimuthDeg: number }) => {
  const azimuthTurns = azimuthDeg / 360;
  const wheelTurns = (driveTurns - coupling * azimuthTurns) / driveRatio;
  return {
    azimuthTurns,
    wheelTurns,
    driveTurns,
    steerTurns: steerRatio * azimuthTurns,
    travelMm: wheelTurns * circumferenceMm,
  };
};
