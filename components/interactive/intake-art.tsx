"use client";

import { useId, useMemo } from "react";

import { intakeAt, type IntakeKind, type IntakePose } from "@/lib/intake";

import { Layers, Ramps, rampsIn } from "./illustration/art";
import { FINISH_VARS } from "./illustration/materials";
import { trace } from "./illustration/space";
import { fourBar } from "./intake-art/four-bar";
import { PLATE } from "./intake-art/head";
import { LIMIT_RAMPS, limitFor } from "./intake-art/limit";
import type { Group } from "./intake-art/machine";
import { BUMPER, CHASSIS, FLOOR_LAYERS, rollerShadow } from "./intake-art/robot";
import { slapdown } from "./intake-art/slapdown";
import { slide } from "./intake-art/slide";
import { COLORS, dyesFor, project, VIEW_BOX } from "./intake-art/studio";

interface IntakeArtProps {
  pose: IntakePose;
  /** Draws the path of the roller's center behind the machine. */
  showPath: boolean;
  /** Free space ahead of the bumper in millimeters. An upright sheet marks its end. */
  gapMm: number;
}

const DESIGNS = {
  slapdown: { machine: slapdown, label: "Slapdown intake. The head swings down over the bumper on two arms." },
  slide: { machine: slide, label: "Sliding intake. Telescoping rails carry the head down a slope over the bumper." },
  fourBar: {
    machine: fourBar,
    label: "Four-bar intake. Parallel cranks swing the head over the bumper and keep it level.",
  },
} as const;

/** Everything about one design that doesn't depend on its position. */
const setup = (kind: IntakeKind) => {
  const { back, frame, front } = DESIGNS[kind].machine(intakeAt(kind, 0));
  const layers = [FLOOR_LAYERS, CHASSIS, BUMPER, frame, ...[...back, ...front].map((group) => group.layers)].flat();
  const center = (progress: number) => {
    const { x, z } = intakeAt(kind, progress).roller;
    return project([x, -PLATE.outside, z]);
  };
  return {
    ramps: rampsIn([...layers, ...LIMIT_RAMPS]),
    style: { ...FINISH_VARS, ...dyesFor(kind) },
    path: trace(
      Array.from({ length: 49 }, (_, i) => center(i / 48)),
      true
    ),
    ends: [center(0), center(1)],
  };
};
const SETUPS = { slapdown: setup("slapdown"), slide: setup("slide"), fourBar: setup("fourBar") };

/** One robot corner with its intake part of the way through its move, drawn from a 3D model with a fixed camera. */
export const IntakeArt = ({ pose, showPath, gapMm }: IntakeArtProps) => {
  const id = useId();
  const { kind } = pose;
  const { ramps, style, path, ends } = SETUPS[kind];
  const { machine, label } = DESIGNS[kind];
  const { back, frame, front } = useMemo(() => machine(pose), [machine, pose]);
  const shadow = useMemo(() => [rollerShadow(pose.roller)], [pose.roller]);
  const limit = useMemo(() => limitFor(pose, gapMm), [pose, gapMm]);

  const groups = (list: readonly Group[]) =>
    list.map(({ layers, at }, i) => (
      <g
        key={i}
        transform={at}>
        <Layers
          layers={layers}
          id={id}
        />
      </g>
    ));

  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      role="img"
      aria-label={`${label} The roller reaches ${Math.round(pose.reachMm)} millimeters past the bumper, ${limit.over ? "beyond" : "within"} the ${gapMm} millimeter limit.`}
      className="h-auto w-full"
      fill="none"
      strokeLinejoin="round"
      style={style}>
      <defs>
        <Ramps
          id={id}
          ramps={ramps}
        />
      </defs>
      <Layers
        layers={FLOOR_LAYERS}
        id={id}
      />
      <Layers
        layers={shadow}
        id={id}
      />
      {showPath && (
        <g stroke={COLORS[kind]}>
          <path
            d={path}
            strokeWidth={1.3}
            strokeDasharray="4 3.2"
            strokeLinecap="round"
          />
          {ends.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx.toFixed(2)}
              cy={cy.toFixed(2)}
              r={2.3}
              fill={COLORS[kind]}
              stroke="none"
            />
          ))}
        </g>
      )}
      {groups(back)}
      <Layers
        layers={CHASSIS}
        id={id}
      />
      <Layers
        layers={frame}
        id={id}
      />
      <Layers
        layers={BUMPER}
        id={id}
      />
      {groups(front)}
      <Layers
        layers={limit.layers}
        id={id}
      />
    </svg>
  );
};
