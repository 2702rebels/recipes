"use client";

import { memo, useId, type ReactNode } from "react";

import type { Rigging } from "@/lib/elevator";

import { DRIVE_COLOR, EDGE, GLINT, INK, STEER_COLOR, tone, type Finish } from "./swerve-module-art/finish";
import { TAU } from "./swerve-module-art/space";
import {
  CABLE_Y,
  DEAD_WRAPS,
  DRUM,
  DRUM_R,
  ENDS,
  MAX_PLATES,
  PITCH,
  RUN,
  SHEAVE_R,
  SHEAVES,
} from "./elevator-art/layout";
import * as parts from "./elevator-art/parts";
import { barrelStops, VISIBLE_X, type AxisName, type Layer } from "./elevator-art/solids";
import { frontPlane, leftPlane, lift, line, PER_METER, shift, VIEW_BOX } from "./elevator-art/space";

/** Geometry of one lift at the current drum position. */
interface ElevatorArtProps {
  rigging: Rigging;
  /** Rise of the moving stage above its lowest position, in meters. */
  stageM: number;
  /** Rise of the carriage above its lowest position, in meters. */
  carriageM: number;
  /** Turns wound onto the drum since the lowest position. */
  drumTurns: number;
  /** Payload in kilograms. Each plate is 1 kg. */
  payloadKg: number;
}

/** Layers that never change shape. Their array is a module constant, so React skips them while groups move. */
const Solid = memo(({ layers, id }: { layers: readonly Layer[]; id: string }) =>
  layers.map(({ d, fill, barrel, stroke, width, opacity, hollow }, i) => (
    <path
      key={i}
      d={d}
      fill={barrel ? `url(#${id}-${barrel})` : fill}
      fillRule={hollow ? "evenodd" : undefined}
      stroke={stroke}
      strokeWidth={width}
      opacity={opacity}
    />
  ))
);
Solid.displayName = "Solid";

const BARRELS: readonly [Finish, AxisName][] = [
  ["steel", "x"],
  ["steel", "y"],
  ["steel", "z"],
  ["aluminum", "x"],
  ["aluminum", "y"],
  ["anodized", "x"],
  ["rubber", "z"],
];
/** Direction each axis's gradient runs, as x1, y1, x2, y2. */
const ACROSS = { x: [0, 0, 0, 1], y: [0, 1, 1, 0], z: [1, 0, 0, 0] } as const;

const Definitions = memo(({ id }: { id: string }) => (
  <defs>
    {BARRELS.map(([finish, axis]) => {
      const [x1, y1, x2, y2] = ACROSS[axis];
      return (
        <linearGradient
          key={`${finish}-${axis}`}
          id={`${id}-${finish}-${axis}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}>
          {barrelStops(axis, finish).map(({ offset, color }) => (
            <stop
              key={offset}
              offset={offset}
              stopColor={color}
            />
          ))}
        </linearGradient>
      );
    })}
    <radialGradient id={`${id}-shadow`}>
      <stop
        offset={0.55}
        stopColor={INK}
        stopOpacity={0.34}
      />
      <stop
        offset={1}
        stopColor={INK}
        stopOpacity={0}
      />
    </radialGradient>
  </defs>
));
Definitions.displayName = "Definitions";

const FACE_R = SHEAVE_R - 1.4;
const POCKETS = Array.from({ length: 5 }, (_, i) => {
  const at = (r: number, degrees: number) => {
    const a = ((i * 72 + degrees) / 360) * TAU;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  return `M${at(4.9, 24)}L${at(9.1, 13)}A9.1 9.1 0 0 1 ${at(9.1, 59)}L${at(4.9, 48)}A4.9 4.9 0 0 0 ${at(4.9, 24)}Z`;
}).join("");

/** Near face of a sheave. The spokes and the painted spoke turn. */
const SheaveFace = ({ x, z, turn, color }: { x: number; z: number; turn: number; color: string }) => (
  <g transform={frontPlane([x, CABLE_Y + 2, z])}>
    <circle
      r={FACE_R}
      fill={tone("aluminum", 0.62)}
      stroke={EDGE}
      strokeWidth={0.6}
    />
    <circle
      r={FACE_R - 0.9}
      stroke={GLINT}
      strokeWidth={0.6}
      opacity={0.75}
    />
    <g transform={`rotate(${((turn * 360) % 360).toFixed(1)})`}>
      <path
        d={POCKETS}
        fill={tone("cavity", 0.6)}
        stroke={EDGE}
        strokeWidth={0.4}
      />
      <path
        d={`M-1.7 -3.5L-2.2 ${-FACE_R + 0.4}L2.2 ${-FACE_R + 0.4}L1.7 -3.5Z`}
        fill={color}
        stroke={EDGE}
        strokeWidth={0.4}
      />
    </g>
    <circle
      r={3.7}
      fill={tone("steel", 0.55)}
      stroke={EDGE}
      strokeWidth={0.6}
    />
    <circle
      r={1.6}
      fill={INK}
    />
  </g>
);

/** Taut cable. The path starts at the end fitting, so the strands stay fixed to the cable as it moves. */
const Cable = ({ d, finish, secondary }: { d: string; finish: Finish; secondary?: boolean }) => (
  <g transform={frontPlane([0, CABLE_Y, 0])}>
    <path
      d={d}
      stroke={INK}
      strokeWidth={3.9}
    />
    <path
      d={d}
      stroke={secondary ? tone(finish, 0.06) : tone(finish, 0.5)}
      strokeWidth={2.7}
    />
    <path
      d={d}
      stroke={secondary ? tone(finish, 0.55) : tone(finish, 0.95)}
      strokeWidth={2.7}
      strokeDasharray={secondary ? "9 9" : "2 7"}
      opacity={secondary ? 1 : 0.6}
    />
  </g>
);

const drumPoint = (x: number, r: number, angle: number) =>
  [x, DRUM.y + r * Math.cos(angle), DRUM.z - r * Math.sin(angle)] as const;

/** Where the cable leaves the drum. It walks along the drum by one pitch per turn. */
const leaveAt = (turns: number) => DRUM.left + 1.6 + PITCH * (DEAD_WRAPS + turns);

/** Visible part of the helix between two wrap angles, measured back from where the cable leaves the drum. */
const helix = (leave: number, r: number, from: number, to: number) => {
  let d = "";
  for (let k = Math.floor(from / TAU); k <= Math.ceil(to / TAU); k++) {
    const start = Math.max(from, VISIBLE_X[0] + k * TAU);
    const end = Math.min(to, VISIBLE_X[1] + k * TAU);
    if (end - start < 0.05) continue;
    d += line(
      Array.from({ length: 9 }, (_, i) => {
        const angle = start + ((end - start) * i) / 8;
        return drumPoint(leave - (PITCH * angle) / TAU, r, angle);
      })
    );
  }
  return d;
};

/** Angle of the painted stripe below the front of the drum before it turns, in radians. */
const STRIPE_START = 0.9;

/** Painted stripe along a round part of the drum, or an empty path when it faces away. */
const stripe = (from: number, to: number, r: number, turns: number) => {
  const angle = (turns * TAU + STRIPE_START) % TAU;
  const centre = angle > Math.PI ? angle - TAU : angle;
  const [low, high] = VISIBLE_X;
  const [a, b] = [Math.max(low, centre - 0.28), Math.min(high, centre + 0.28)];
  if (b <= a) return "";
  const edge = (x: number, p: number, q: number) => [0, 1, 2, 3].map((i) => drumPoint(x, r, p + ((q - p) * i) / 3));
  return line([...edge(from, a, b), ...edge(to, b, a)], false);
};

/** Drum with the cable it has wound, its painted stripe, and the disc on the end of its shaft. */
const Drum = ({ turns, finish, color, id }: { turns: number; finish: Finish; color: string; id: string }) => {
  const leave = leaveAt(turns);
  const wound = helix(leave, DRUM_R, 0, TAU * (DEAD_WRAPS + turns));
  return (
    <>
      <Solid
        layers={parts.DRUM_BODY}
        id={id}
      />
      <path
        d={
          stripe(DRUM.right + 2.4, DRUM.right, parts.FLANGE_R, turns) + stripe(DRUM.right, DRUM.left, DRUM_R - 1, turns)
        }
        fill={color}
      />
      <path
        d={helix(leave, DRUM_R - 1, (-TAU * (DRUM.right - 0.8 - leave)) / PITCH, 0)}
        stroke={EDGE}
        strokeWidth={0.7}
        opacity={0.8}
      />
      <path
        d={wound}
        stroke={INK}
        strokeWidth={3}
      />
      <path
        d={wound}
        stroke={tone(finish, 0.5)}
        strokeWidth={1.9}
      />
      <path
        d={wound}
        stroke={tone(finish, 0.95)}
        strokeWidth={0.6}
        opacity={0.7}
      />
      <Solid
        layers={parts.DRUM_NEAR}
        id={id}
      />
      <path
        d={stripe(DRUM.left, DRUM.left - 2.4, parts.FLANGE_R, turns)}
        fill={color}
      />
      <Solid
        layers={parts.DRUM_CHEEK}
        id={id}
      />
      <Solid
        layers={parts.DISC_BODY}
        id={id}
      />
      <path
        d={stripe(parts.DISC.x + 3, parts.DISC.x, parts.DISC.r, turns)}
        fill={color}
      />
      <g transform={leftPlane([parts.DISC.x, DRUM.y, DRUM.z])}>
        <g transform={`rotate(${((((turns * TAU + STRIPE_START) % TAU) * 360) / TAU).toFixed(1)})`}>
          <path
            d={`M3 -2.2L${parts.DISC.r - 0.4} -3.3V3.3L3 2.2Z`}
            fill={color}
          />
          {[72, 144, 216, 288].map((degrees) => (
            <circle
              key={degrees}
              r={2}
              cx={7.4}
              transform={`rotate(${degrees})`}
              fill={tone("aluminum", 0.55)}
            />
          ))}
        </g>
        <circle
          r={3.4}
          fill={tone("steel", 0.7)}
          stroke={EDGE}
          strokeWidth={0.6}
        />
      </g>
    </>
  );
};

/** Cable paths in the cable plane. x runs right and y runs down from the top of the base plate. */
const cablePaths = (rigging: Rigging, stage: number, carriage: number, turns: number) => {
  const [drumRun, second, third, last] = RUN;
  const over = (x: number, y: number) => `A${SHEAVE_R} ${SHEAVE_R} 0 0 0 ${x} ${y}`;
  const under = (x: number, y: number) => `A${SHEAVE_R} ${SHEAVE_R} 0 0 1 ${x} ${y}`;
  const fixed = -SHEAVES.fixed.z;
  const lower = -SHEAVES.lower.z - stage;
  const upper = -SHEAVES.upper.z - stage;
  const toDrum = `V${fixed}${over(drumRun, fixed)}L${leaveAt(turns)} ${-DRUM.z}`;
  const fromCarriage = `M${last} ${-ENDS.carriage - carriage}V${upper}${over(third, upper)}`;
  return rigging === "cascade"
    ? { main: `M${second} ${-ENDS.stage - stage}${toDrum}`, liftCable: `${fromCarriage}V${-ENDS.anchor}` }
    : { main: `${fromCarriage}V${lower}${under(second, lower)}${toDrum}` };
};

/** Cable finishes and descriptions for the two drawings and their plot keys. */
export const RIGGINGS = {
  cascade: {
    finish: "drive",
    color: DRIVE_COLOR,
    label:
      "Cascade elevator. The drum cable runs over a fixed pulley and lifts the moving stage. A second cable runs from the base over the top of the stage and lifts the carriage.",
  },
  continuous: {
    finish: "steer",
    color: STEER_COLOR,
    label:
      "Continuous elevator. One cable runs from the drum over a fixed pulley, under the bottom pulley on the stage, over its top pulley, and down to the carriage.",
  },
} as const;

/** Two-stage elevator with a cable drum, drawn with a fixed camera and a fixed scale. */
export const ElevatorArt = ({ rigging, stageM, carriageM, drumTurns, payloadKg }: ElevatorArtProps) => {
  const id = useId();
  const { finish, color, label } = RIGGINGS[rigging];
  const isCascade = rigging === "cascade";
  const stage = stageM * PER_METER;
  const carriage = carriageM * PER_METER;
  const sheaveTurns = (travel: number) => travel / (TAU * SHEAVE_R);
  const fixedTurn = -sheaveTurns(drumTurns * TAU * DRUM_R);
  const movingTurn = sheaveTurns(carriage - stage);
  const { main, liftCable } = cablePaths(rigging, stage, carriage, drumTurns);
  const plates = Math.max(0, Math.min(MAX_PLATES, Math.round(payloadKg)));

  const solid = (layers: readonly Layer[]) => (
    <Solid
      layers={layers}
      id={id}
    />
  );
  const at = (transform: string, children: ReactNode) => <g transform={transform}>{children}</g>;
  const sheaveBack = ({ x, z }: { x: number; z: number }, height = 0) =>
    at(shift([x, 0, z + height]), solid(parts.SHEAVE_BACK));

  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      role="img"
      aria-label={label}
      className="h-auto w-full"
      fill="none"
      strokeLinejoin="round">
      <Definitions id={id} />
      <ellipse
        cx={137}
        cy={377}
        rx={124}
        ry={20}
        fill={`url(#${id}-shadow)`}
      />
      {solid(parts.BASE)}
      {solid(parts.FRAME)}
      {at(lift(stage), solid(parts.STAGE_BACK))}
      {solid(parts.FRAME_BEARING_RIGHT)}
      {at(lift(stage), solid(parts.STAGE_BEARINGS))}
      {at(
        lift(carriage),
        <>
          {solid(parts.CARRIAGE)}
          <path
            d={parts.POINTER_TIP}
            fill={color}
          />
          {solid(parts.PAYLOADS[plates])}
          {solid(parts.CARRIAGE_LUG)}
        </>
      )}
      {solid(parts.FRAME_BEARING_LEFT)}
      {at(
        lift(stage),
        <>
          {solid(parts.STAGE_TOP)}
          {solid(isCascade ? parts.STAGE_END : parts.LOWER_BOSS)}
        </>
      )}
      {solid(parts.WIRING)}
      {solid(parts.MOTOR)}
      <Drum
        turns={drumTurns}
        finish={finish}
        color={color}
        id={id}
      />
      {isCascade && solid(parts.ANCHOR)}
      {at(lift(carriage), solid(parts.CARRIAGE_END))}
      {sheaveBack(SHEAVES.fixed)}
      {sheaveBack(SHEAVES.upper, stage)}
      {!isCascade && sheaveBack(SHEAVES.lower, stage)}
      {liftCable && (
        <Cable
          d={liftCable}
          finish={finish}
          secondary
        />
      )}
      <Cable
        d={main}
        finish={finish}
      />
      <SheaveFace
        {...SHEAVES.fixed}
        turn={fixedTurn}
        color={color}
      />
      <SheaveFace
        x={SHEAVES.upper.x}
        z={SHEAVES.upper.z + stage}
        turn={-movingTurn}
        color={color}
      />
      {!isCascade && (
        <SheaveFace
          x={SHEAVES.lower.x}
          z={SHEAVES.lower.z + stage}
          turn={movingTurn}
          color={color}
        />
      )}
    </svg>
  );
};
