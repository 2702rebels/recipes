/**
 * Models for the Homing and Zeroing pages: solving a turret's angle from two geared absolute encoders (the Chinese
 * Remainder Theorem), and homing a turret with a hall effect sensor refined by the motor's absolute rotor angle.
 *
 * Angles are in turret rotations unless a name says degrees. Positive is the turret's positive direction. Both
 * encoders are assumed to be configured so they count up as the turret turns positive and read zero at turret zero.
 */

/** Greatest common divisor of two positive integers. */
export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Least common multiple of two positive integers. */
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Fractional part in [0, 1). */
export const frac = (x: number) => x - Math.floor(x);

/** Wraps `x` into [-0.5, 0.5). */
export const wrapHalf = (x: number) => x - Math.floor(x + 0.5);

/** A turret gear with two encoder pinions that mesh with it directly. */
export interface CrtGearing {
  /** Teeth on the turret gear. */
  turret: number;
  /** Teeth on encoder A's pinion. */
  a: number;
  /** Teeth on encoder B's pinion. */
  b: number;
}

/** The example on the Two Encoders page: a 200-tooth turret gear with 19- and 21-tooth encoder pinions. */
export const DEFAULT_CRT: CrtGearing = { turret: 200, a: 19, b: 21 };

/**
 * Turret rotations before both readings repeat together: lcm(a, b) teeth, divided by the turret's teeth. The solve is
 * only unique over a travel shorter than this.
 */
export const crtUniqueRange = (g: CrtGearing) => lcm(g.a, g.b) / g.turret;

/**
 * Readings of the two encoders (rotations, in [0, 1)) with the turret at `turret` rotations. Each pinion turns
 * `turret / a` (or `turret / b`) times per turret rotation. `disagreement` (turret rotations) is added to encoder B
 * only: backlash, a wrong offset, or the turret moving between the two reads.
 */
export const crtReadings = (g: CrtGearing, turret: number, disagreement = 0) => ({
  a: frac((turret * g.turret) / g.a),
  b: frac(((turret + disagreement) * g.turret) / g.b),
});

/** A turret angle that fits encoder A, and how far encoder B disagrees with it. */
export interface CrtCandidate {
  /** Turret angle (rotations). */
  turret: number;
  /**
   * Encoder B's reading minus the reading this candidate predicts, in teeth of the turret gear (the same as teeth of
   * B's pinion, since both pass the mesh together). Wrapped to half a pinion turn either way.
   */
  mismatch: number;
}

/** Outcome of {@link crtSolve}. */
export type CrtStatus = "ok" | "refused" | "ambiguous";

/** Result of {@link crtSolve}. */
export interface CrtSolution {
  /** Every turret angle in the travel that fits encoder A. */
  candidates: CrtCandidate[];
  /** Index of the candidate that best fits encoder B, or -1 if there are none. */
  best: number;
  status: CrtStatus;
  /** The solved turret angle (rotations), or NaN if the solve was refused or ambiguous. */
  turret: number;
}

/**
 * Finds the turret angle from the two readings by search. Encoder A fits one turret angle per turn of its pinion, so
 * list every one inside the travel `[min, max]`, predict encoder B for each, and keep the closest. A candidate is
 * accepted only if B agrees within `accept` teeth. Wrong candidates miss by at least one whole tooth, so a quarter
 * tooth keeps a safe margin. More than one candidate inside `accept` means the travel is longer than the unique range.
 */
export const crtSolve = (
  g: CrtGearing,
  readA: number,
  readB: number,
  min: number,
  max: number,
  accept = 0.25
): CrtSolution => {
  // One turn of pinion A is a / turret rotations of the turret.
  const step = g.a / g.turret;
  const kMin = Math.ceil(min / step - readA - 1e-9);
  const kMax = Math.floor(max / step - readA + 1e-9);
  const candidates: CrtCandidate[] = [];
  for (let k = kMin; k <= kMax; k++) {
    const turret = (k + readA) * step;
    const predictedB = frac((turret * g.turret) / g.b);
    candidates.push({ turret, mismatch: wrapHalf(readB - predictedB) * g.b });
  }
  let best = -1;
  candidates.forEach((c, i) => {
    if (best < 0 || Math.abs(c.mismatch) < Math.abs(candidates[best].mismatch)) best = i;
  });
  const within = candidates.filter((c) => Math.abs(c.mismatch) <= accept).length;
  const status: CrtStatus =
    within > 1 ? "ambiguous" : best < 0 || Math.abs(candidates[best].mismatch) > accept ? "refused" : "ok";
  return { candidates, best, status, turret: status === "ok" ? candidates[best].turret : Number.NaN };
};

/** A turret homed by a hall effect sensor that sees a magnet on the turret gear. */
export interface HallHoming {
  /** Rotor rotations per turret rotation. */
  gear: number;
  /** Width of the turret arc over which the sensor reads "magnet", in degrees, centered on home. */
  window: number;
  /** The rotor's absolute angle (rotations, in [0, 1)) with the turret exactly at home, measured once. */
  homePhase: number;
}

/** Turret degrees per rotor rotation: the distance between two turret angles with the same rotor angle. */
export const degreesPerRotorTurn = (h: HallHoming) => 360 / h.gear;

/**
 * Whether the sensor's window is narrower than one rotor turn of turret travel. If it isn't, some turret angles in the
 * window share a rotor angle with another one in the window, and the solve can pick the wrong one.
 */
export const hallWindowFits = (h: HallHoming) => h.window < degreesPerRotorTurn(h);

/** The rotor's absolute angle (rotations, in [0, 1)) with the turret `angle` degrees from home. */
export const rotorAngleAt = (h: HallHoming, angle: number) => frac(h.homePhase + (angle / 360) * h.gear);

/** Whether the sensor reads "magnet" with the turret `angle` degrees from home. */
export const hallTriggered = (h: HallHoming, angle: number) => Math.abs(angle) <= h.window / 2;

/** Result of {@link hallSolve}. */
export interface HallSolution {
  /** Every turret angle (degrees from home) within `span` of home that gives the measured rotor angle. */
  candidates: number[];
  /** The candidates inside the sensor's window. */
  inWindow: number[];
  /** The angle chosen: the candidate nearest home. */
  angle: number;
  /** True if more than one candidate is inside the window, so the choice may be a whole rotor turn off. */
  ambiguous: boolean;
}

/**
 * Turret angle from the rotor's absolute angle, given that the sensor sees the magnet. Turret angles one rotor turn
 * apart give the same rotor angle, so the reading fits a row of candidates. The window picks one, as long as it is
 * narrower than one rotor turn.
 */
export const hallSolve = (h: HallHoming, rotor: number, span = 20): HallSolution => {
  const per = degreesPerRotorTurn(h);
  const nearest = wrapHalf(rotor - h.homePhase) * per;
  const candidates: number[] = [];
  const n = Math.ceil(span / per) + 1;
  for (let k = -n; k <= n; k++) {
    const c = nearest + k * per;
    if (Math.abs(c) <= span) candidates.push(c);
  }
  const inWindow = candidates.filter((c) => hallTriggered(h, c));
  return { candidates, inWindow, angle: nearest, ambiguous: inWindow.length > 1 };
};
