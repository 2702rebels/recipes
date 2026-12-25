/** Cable layouts on a fixed frame with one moving stage and a carriage. */
export type Rigging = "cascade" | "continuous";

/** Lifts with identical drums and equal travel at both sliding joints. */
export const ELEVATOR = {
  metersPerTurn: 0.2,
  stageTurns: 3,
  stageKg: 3,
  carriageKg: 2,
  maxPayloadKg: 6,
} as const;

const { metersPerTurn, stageTurns, stageKg, carriageKg } = ELEVATOR;
const drumRadiusM = metersPerTurn / (2 * Math.PI);

/** Position and static load for one lift, limited to its available travel. */
export const elevatorAt = (rigging: Rigging, commandTurns: number, payloadKg: number) => {
  const cascade = rigging === "cascade";
  const drumTurns = Math.max(0, Math.min(commandTurns, cascade ? stageTurns : 2 * stageTurns));
  const stageM = (cascade ? drumTurns : Math.max(0, drumTurns - stageTurns)) * metersPerTurn;
  const carriageM = drumTurns * metersPerTurn * (cascade ? 2 : 1);

  // Each meter wound lifts the cascade carriage two meters. At the continuous handoff use the load just above it.
  const loadKg = carriageKg + payloadKg;
  const equivalentKg = cascade ? stageKg + 2 * loadKg : loadKg + (drumTurns >= stageTurns ? stageKg : 0);
  const tensionN = equivalentKg * 9.81;
  return { rigging, drumTurns, stageM, carriageM, payloadKg, tensionN, torqueNm: tensionN * drumRadiusM };
};
