"use client";

import { ArrowDown, ArrowUp, Pause } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ELEVATOR, elevatorAt } from "@/lib/elevator";

import { ActionButton, fmt, Segmented, Slider, Widget } from "./controls";
import { ElevatorArt, RIGGINGS } from "./elevator-art";
import { LinePlot } from "./plot";
import { FINISH_VARS } from "./swerve-module-art/finish";

const CM_PER_TURN = ELEVATOR.metersPerTurn * 100;
const HANDOFF_CM = ELEVATOR.stageTurns * CM_PER_TURN;
const MAX_CM = 2 * HANDOFF_CM;
const TORQUE_MAX = Math.ceil(elevatorAt("cascade", 0, ELEVATOR.maxPayloadKg).torqueNm) + 0.5;
const MS_PER_CM = 40;
const CASCADE = RIGGINGS.cascade.color;
const CONTINUOUS = RIGGINGS.continuous.color;

type Lift = ReturnType<typeof elevatorAt>;
type Match = "turns" | "height";
type Motion = { startCm: number; direction: 1 | -1 };

const LiftView = ({ lift, label, color }: { lift: Lift; label: string; color: string }) => (
  <div className="min-w-0">
    <div className="flex items-center justify-center gap-1.5 text-sm font-semibold">
      <span
        className="size-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </div>
    <div className="mx-auto max-w-68 [&_svg]:block">
      <ElevatorArt {...lift} />
    </div>
  </div>
);

const reading = (label: string, left: string, right: string) => (
  <tr className="border-t border-fd-border text-center">
    <td className="py-1 font-mono tabular-nums">{left}</td>
    <th
      scope="row"
      className="w-[36%] py-1 text-xs font-medium text-fd-muted-foreground">
      {label}
    </th>
    <td className="py-1 font-mono tabular-nums">{right}</td>
  </tr>
);

const liftCm = (meters: number) => Math.round(meters * 1000) / 10;

const explain = (match: Match, riseCm: number) => {
  if (riseCm === MAX_CM) return "Both carriages are at the top. Cascade took three turns and continuous took six.";
  if (match === "height")
    return riseCm >= HANDOFF_CM
      ? "The carriages are level. The continuous carriage has reached its stops and now lifts the stage too."
      : "The continuous stage rests on the base. The cascade drum winds half as much cable for the same rise.";
  if (riseCm >= HANDOFF_CM) return "Cascade holds at the top. The continuous drum now supports the stage too.";
  return "With the same length of cable wound, the cascade carriage travels twice as far.";
};

/** Compare two lifts with a shared drum command or at the same carriage height. */
export const ElevatorRigging = () => {
  const [match, setMatch] = useState<Match>("turns");
  const [payloadKg, setPayloadKg] = useState(2);
  const [riseCm, setRiseCm] = useState(40);
  const [motion, setMotion] = useState<Motion | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sameTurns = match === "turns";
  const turns = riseCm / CM_PER_TURN;
  const cascade = elevatorAt("cascade", sameTurns ? turns : turns / 2, payloadKg);
  const continuous = elevatorAt("continuous", turns, payloadKg);
  const lowTorque = elevatorAt("continuous", 0, payloadKg).torqueNm;
  const highTorque = elevatorAt("continuous", ELEVATOR.stageTurns, payloadKg).torqueNm;

  useEffect(() => {
    if (!motion || !stage.current) return;
    const pause = () => setMotion(null);
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) pause();
    });
    observer.observe(stage.current);
    document.addEventListener("visibilitychange", pause);
    const start = performance.now();
    const tick = (now: number) => {
      const next = motion.startCm + motion.direction * Math.round((now - start) / MS_PER_CM);
      setRiseCm(Math.min(MAX_CM, Math.max(0, next)));
      if ((next <= 0 && motion.direction === -1) || (next >= MAX_CM && motion.direction === 1)) pause();
      else frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [motion]);

  const drive = (direction: 1 | -1) => {
    const active = motion?.direction === direction;
    const Icon = active ? Pause : direction === 1 ? ArrowUp : ArrowDown;
    return (
      <ActionButton
        disabled={!active && riseCm === (direction === 1 ? MAX_CM : 0)}
        onClick={() => setMotion(active ? null : { startCm: riseCm, direction })}>
        <span className="flex min-w-13 items-center justify-center gap-1">
          <Icon
            size={14}
            aria-hidden
          />
          {active ? "Pause" : direction === 1 ? "Raise" : "Lower"}
        </span>
      </ActionButton>
    );
  };

  return (
    <Widget title="Two ways to rig an elevator">
      <div
        ref={stage}
        className="@container grid gap-3">
        <div className="grid gap-3 @md:grid-cols-[auto_1fr] @md:gap-6 print:hidden">
          <Segmented
            label="Match"
            value={match}
            options={[
              { value: "turns", label: "Drum turns" },
              { value: "height", label: "Carriage rise" },
            ]}
            onChange={(choice: Match) => {
              setMotion(null);
              setMatch(choice);
            }}
          />
          <Slider
            label="Payload on each lift"
            value={payloadKg}
            min={0}
            max={ELEVATOR.maxPayloadKg}
            step={1}
            format={(v) => `${v} kg`}
            onChange={setPayloadKg}
          />
        </div>
        <div className="hidden print:block">
          {sameTurns ? "Shared drum command" : "Equal carriage rise"} · {payloadKg} kg payload on each lift
        </div>
        <div className="overflow-hidden rounded-lg border border-fd-border">
          <div
            className="illustration grid grid-cols-2 divide-x divide-fd-border py-2"
            style={FINISH_VARS}>
            <LiftView
              lift={cascade}
              label="Cascade"
              color={CASCADE}
            />
            <LiftView
              lift={continuous}
              label="Continuous"
              color={CONTINUOUS}
            />
          </div>
          <table className="w-full table-fixed text-xs @md:text-sm">
            <thead className="sr-only">
              <tr>
                <th>Cascade</th>
                <th>Measurement</th>
                <th>Continuous</th>
              </tr>
            </thead>
            <tbody>
              {reading("Carriage rise", `${liftCm(cascade.carriageM)} cm`, `${liftCm(continuous.carriageM)} cm`)}
              {reading("Stage rise", `${liftCm(cascade.stageM)} cm`, `${liftCm(continuous.stageM)} cm`)}
              {reading("Drum turns", fmt(cascade.drumTurns, 4), fmt(continuous.drumTurns, 4))}
              {reading("Drum cable tension", `${cascade.tensionN.toFixed(1)} N`, `${continuous.tensionN.toFixed(1)} N`)}
              {reading("Holding torque", `${cascade.torqueNm.toFixed(2)} N·m`, `${continuous.torqueNm.toFixed(2)} N·m`)}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 items-center gap-2 @md:grid-cols-[auto_1fr_auto] print:hidden">
          {drive(-1)}
          <div className="col-span-2 row-start-1 @md:col-span-1 @md:col-start-2">
            <Slider
              label={sameTurns ? "Drum command" : "Carriage rise"}
              value={sameTurns ? turns : riseCm}
              min={0}
              max={sameTurns ? MAX_CM / CM_PER_TURN : MAX_CM}
              step={sameTurns ? 1 / CM_PER_TURN : 1}
              format={(v) => (sameTurns ? `${v.toFixed(2)} turns` : `${v} cm`)}
              onChange={(v) => {
                setMotion(null);
                setRiseCm(sameTurns ? Math.round(v * CM_PER_TURN) : v);
              }}
            />
          </div>
          {drive(1)}
        </div>
        <p className="m-0 text-sm text-pretty">{explain(match, riseCm)}</p>
        <LinePlot
          className="@max-md:[&_text]:text-[18px]"
          xMax={MAX_CM}
          yMax={TORQUE_MAX}
          xLabel="Carriage rise (cm)"
          yLabel="Drum torque (N·m)"
          ariaLabel={`Cascade needs ${cascade.torqueNm.toFixed(2)} newton meters throughout. Continuous steps from ${lowTorque.toFixed(2)} to ${highTorque.toFixed(2)} newton meters at ${HANDOFF_CM} centimeters.`}
          series={[
            {
              label: "Cascade",
              color: CASCADE,
              points: [
                [0, cascade.torqueNm],
                [MAX_CM, cascade.torqueNm],
              ],
              cursor: [liftCm(cascade.carriageM), cascade.torqueNm],
            },
            {
              label: "Continuous",
              color: CONTINUOUS,
              points: [
                [0, lowTorque],
                [HANDOFF_CM, lowTorque],
                [HANDOFF_CM, highTorque],
                [MAX_CM, highTorque],
              ],
              cursor: [liftCm(continuous.carriageM), continuous.torqueNm],
            },
          ]}
        />
      </div>
    </Widget>
  );
};
