"use client";

import { useEffect, useId, useMemo, useRef, type DOMAttributes } from "react";

import { crtReadings, type CrtGearing } from "@/lib/homing";

import { Layers, Ramps, rampsIn } from "./illustration/art";
import { edgeOf, FINISH_VARS } from "./illustration/materials";
import type { Axis } from "./illustration/space";
import { balls, BENCH, DIAL, GAP } from "./turret-art/bench";
import { CENTER, FACE, PINION_ZERO, plane, trainFor, VIEW_BOX, Z } from "./turret-art/layout";
import {
  hand,
  hub,
  markedTooth,
  mount,
  pinionTop,
  pinionWalls,
  pointer,
  ringPockets,
  ringTop,
  sheen,
  walls,
  WEB_FLOOR,
  WEB_TOP,
  type Top,
} from "./turret-art/train";

interface GearTopProps extends Top {
  id: string;
  name: string;
  axis: Axis;
  /** Turn since zero, counterclockwise in degrees. */
  turn: number;
}

/** Turns the finished top of a gear without redrawing it. The reflection turns back, so it stays still in the room. */
const GearTop = ({ id, name, axis: { o }, turn, outline, tip, finish, details }: GearTopProps) => (
  <g transform={`${plane([o[0], o[1], Z.gearTop], [1, 0, 0], [0, 1, 0])} rotate(${turn.toFixed(3)})`}>
    <linearGradient
      id={`${id}-${name}`}
      href={`#${id}-${sheen(finish).key}`}
      gradientUnits="userSpaceOnUse"
      x1={(-tip).toFixed(2)}
      x2={tip.toFixed(2)}
      y1={0}
      y2={0}
      gradientTransform={`rotate(${(-turn).toFixed(3)})`}
    />
    <path
      d={outline}
      fill={`url(#${id}-${name})`}
      fillRule="evenodd"
      stroke={edgeOf(finish)}
      strokeWidth={0.45}
    />
    <Layers
      layers={details}
      id={id}
    />
  </g>
);

/** Parts that stay still for one set of tooth counts. */
const partsFor = (gearing: CrtGearing) => {
  const train = trainFor(gearing);
  const mounts = train.pinions.flatMap(mount);
  const hubs = train.pinions.flatMap(hub);
  const tops = { ring: ringTop(train), pinions: train.pinions.map(pinionTop) };
  const sheens = [WEB_TOP, tops.ring, ...tops.pinions].map(({ finish }) => ({ fill: sheen(finish) }));
  // The gears' sides use the same ramps at every angle.
  const ramps = rampsIn([...BENCH, ...DIAL, ...mounts, ...hubs, ...walls(train, 0), ...sheens]);
  return { train, mounts, hubs, tops, ramps };
};

interface TurretArtProps {
  gearing: CrtGearing;
  /** Actual turret angle in degrees, positive counterclockwise from above. It may pass a full turn. */
  angleDeg: number;
  /** Only the ring captures a drag. The rest of the illustration can scroll. */
  ringEvents: Pick<
    DOMAttributes<SVGCircleElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onLostPointerCapture"
  >;
}

/** Turret ring gear on a bench with two encoder pinions, drawn from a 3D model with a fixed camera. */
export const TurretArt = ({ gearing, angleDeg, ringEvents }: TurretArtProps) => {
  const id = useId();
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    // Chrome can start a page scroll despite touch-action on an SVG shape.
    const target = ring.current;
    if (!target) return;
    const keepDrag = (event: TouchEvent) => {
      if (event.cancelable && event.touches.length === 1) event.preventDefault();
    };
    target.addEventListener("touchstart", keepDrag, { passive: false });
    return () => target.removeEventListener("touchstart", keepDrag);
  }, []);
  const { turret, a, b } = gearing;
  const { train, mounts, hubs, tops, ramps } = useMemo(() => partsFor({ turret, a, b }), [turret, a, b]);
  const passed = (angleDeg * turret) / 360;
  const fraction = passed - Math.floor(passed);
  const sides = useMemo(() => walls(train, fraction), [train, fraction]);
  const moving = useMemo(() => {
    const readings = crtReadings({ turret, a, b }, angleDeg / 360);
    // The readings count up with the turret, but pinions outside the ring turn the other way.
    const turns = train.pinions.map(({ name }) => -360 * readings[name]);
    return {
      turns,
      hands: train.pinions.flatMap((pinion, i) => hand(pinion, PINION_ZERO + turns[i])),
      marks: train.pinions.flatMap((pinion, i) => markedTooth(pinion, PINION_ZERO + turns[i])),
      windows: [
        WEB_FLOOR,
        ...ringPockets(angleDeg),
        ...train.pinions.flatMap((pinion, i) => pinionWalls(pinion, turns[i])),
      ],
      balls: balls(angleDeg),
      pointer: pointer(angleDeg),
    };
  }, [train, turret, a, b, angleDeg]);

  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      role="img"
      aria-label={`Turret ring gear with ${turret} teeth at ${Number(angleDeg.toFixed(2))} degrees. It turns the orange ${a}-tooth pinion A on the left and the blue ${b}-tooth pinion B on the right.`}
      className="h-auto w-full"
      fill="none"
      strokeLinejoin="round"
      style={FINISH_VARS}>
      <defs>
        <Ramps
          id={id}
          ramps={ramps}
        />
        <clipPath id={`${id}-gap`}>
          <path
            d={GAP}
            clipRule="evenodd"
          />
        </clipPath>
      </defs>
      <Layers
        layers={BENCH}
        id={id}
      />
      <Layers
        layers={mounts}
        id={id}
      />
      <Layers
        layers={moving.hands}
        id={id}
      />
      <Layers
        layers={sides}
        id={id}
      />
      <Layers
        layers={moving.marks}
        id={id}
      />
      <g clipPath={`url(#${id}-gap)`}>
        <path
          d={GAP}
          fill="var(--cavity-3)"
        />
        <Layers
          layers={moving.balls}
          id={id}
        />
      </g>
      <Layers
        layers={DIAL}
        id={id}
      />
      <Layers
        layers={moving.windows}
        id={id}
      />
      <GearTop
        {...WEB_TOP}
        id={id}
        name="web"
        axis={CENTER}
        turn={angleDeg % 360}
      />
      <GearTop
        {...tops.ring}
        id={id}
        name="ring"
        axis={CENTER}
        turn={angleDeg % 360}
      />
      {train.pinions.map(({ name, axis }, i) => (
        <GearTop
          {...tops.pinions[i]}
          key={name}
          id={id}
          name={name}
          axis={axis}
          turn={moving.turns[i]}
        />
      ))}
      <Layers
        layers={hubs}
        id={id}
      />
      <Layers
        layers={moving.pointer}
        id={id}
      />
      <circle
        ref={ring}
        transform={plane([0, 0, Z.gearTop], [1, 0, 0], [0, 1, 0])}
        r={(FACE.bore + tops.ring.tip) / 2}
        strokeWidth={tops.ring.tip - FACE.bore}
        stroke="transparent"
        pointerEvents="stroke"
        className="cursor-grab touch-none active:cursor-grabbing"
        {...ringEvents}
      />
    </svg>
  );
};
