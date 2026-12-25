"use client";

import { CircleCheck, Play, Square, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { flight, initialAim, initialShot, shooter, trajectory, type Aim } from "@/lib/shooter";

import { ActionButton, fmt, Slider, Widget } from "./controls";
import { whole } from "./shooter-drive-parts";
import { arrivalText, ShooterFlightArt, viewFor } from "./shooter-flight-art";

/** Playback runs this many times slower than the real shot. */
const SLOWDOWN = 3;
/** End of the wheel speed slider. It is a test range, not what a motor can reach. */
const MAX_RPM = 6000;

const hood = shooter(initialShot, false);

const solve = (aim: Aim) => {
  const plan = trajectory(aim.distance, aim.height, aim.target, aim.angle);
  const rpm = plan && hood.required(plan.speed);
  return { plan, rpm, reachable: rpm !== null && rpm <= MAX_RPM };
};

const rpmText = (rpm: number) => `${whole(rpm)} RPM`;
const meters = (v: number) => `${v.toFixed(2)} m`;

/** Explains the result of a shot, and what to change. */
const describe = (aim: Aim, { plan, rpm, reachable }: ReturnType<typeof solve>, shot: ReturnType<typeof flight>) => {
  if (plan && shot?.outcome === "hit")
    return shot.arrival!.angle > 0
      ? "On target, but the ball is still rising. A goal that opens upward needs a falling ball."
      : "On target, and the ball is falling when it arrives.";
  if (!plan) {
    if (shot?.outcome === "hit")
      return `The ball clips the target, but no speed centers it there at ${aim.angle}°. Raise the launch angle.`;
    const below = aim.target - aim.height - aim.distance * Math.tan((aim.angle * Math.PI) / 180);
    const line = below < 0.005 ? "only just meets the target" : `passes ${meters(below)} below the target`;
    return `No speed works at ${aim.angle}°. Even a straight line ${line}, and gravity pulls the ball lower. Raise the launch angle.`;
  }
  if (!reachable) {
    const need = rpm! > 20000 ? "more than 20,000 RPM" : rpmText(rpm!);
    return `This shot needs ${need}. The slider stops at ${rpmText(MAX_RPM)}. Try another launch angle or a shorter distance.`;
  }
  if (!shot) return "The wheel is stopped, so the ball stays in the launcher.";
  const { arrival, outcome, landing } = shot;
  if (!arrival)
    return `Too slow. The ball hits the floor ${meters(aim.distance - landing)} before it reaches the target.`;
  return `Too ${outcome === "high" ? "fast" : "slow"}. The ball passes ${meters(Math.abs(arrival.miss))} ${outcome === "high" ? "above" : "below"} the target.`;
};

/** Compare the path a target requires with the path that a hooded shooter's wheel speed produces. */
export const ShooterFlight = () => {
  const [aim, setAim] = useState(initialAim);
  const [rpm, setRpm] = useState(() => solve(initialAim).rpm!);
  const [linked, setLinked] = useState(true);
  // Seconds of flight shown. The ball waits in the launcher at zero.
  const [clock, setClock] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  const needed = useMemo(() => solve(aim), [aim]);
  const { plan, reachable } = needed;
  const { speed, spinRpm } = hood.fire(rpm);
  const shot = useMemo(() => flight(aim, speed), [aim, speed]);
  const view = useMemo(() => viewFor(aim, plan), [aim, plan]);
  const end = shot ? Math.min(shot.time, (view.right + 0.2) / shot.vx) : 0;

  useEffect(() => {
    if (!playing || !stage.current) return;
    const stop = () => {
      setPlaying(false);
      setClock(0);
    };
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) stop();
    });
    observer.observe(stage.current);
    document.addEventListener("visibilitychange", stop);
    // Frame timestamps can be earlier than performance.now(), so time the flight from its first frame.
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const t = (now - start) / 1000 / SLOWDOWN;
      setClock(Math.min(end, t));
      if (t >= end) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing, end]);

  const reload = () => {
    setPlaying(false);
    setClock(0);
  };
  const toggle = () => {
    if (playing) return reload();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setClock(end);
    setPlaying(true);
  };
  const change = (key: keyof Aim) => (value: number) => {
    const next = { ...aim, [key]: value };
    const goal = solve(next);
    reload();
    setAim(next);
    if (linked && goal.reachable) setRpm(goal.rpm!);
  };

  const summary = describe(aim, needed, shot);
  const good = plan !== null && shot?.outcome === "hit";
  const Icon = good ? CircleCheck : TriangleAlert;
  const arrival = shot?.arrival;
  const rows = [
    ["Launch speed", plan && (plan.speed > 50 ? "> 50 m/s" : `${fmt(plan.speed)} m/s`), `${fmt(speed)} m/s`],
    ["Wheel speed", needed.rpm && (needed.rpm > 20000 ? "> 20,000 RPM" : rpmText(needed.rpm)), rpmText(rpm)],
    [
      "Forward / up",
      plan && (plan.speed > 50 ? null : `${fmt(plan.vx)} / ${fmt(plan.vy)} m/s`),
      shot && `${fmt(shot.vx)} / ${fmt(shot.vy)} m/s`,
    ],
    ["Time to target", plan && `${fmt(plan.time)} s`, arrival && `${fmt(arrival.time)} s`],
    ["Height there", plan && meters(aim.target), arrival ? meters(arrival.height) : shot && "Hits floor first"],
    ["Arrival angle", plan && arrivalText(plan.arrival), arrival && arrivalText(arrival.angle)],
  ];

  return (
    <Widget title="Ball flight">
      <div
        ref={stage}
        className="@container grid gap-4">
        <div className="overflow-hidden rounded-xl border border-fd-border">
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-fd-border px-3 py-2 text-xs text-fd-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-6 border-t-2 border-dashed border-[var(--color-plot-3)]" />
              {plan ? "Required path" : "Straight aim line"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-6 border-t-[3px] border-[var(--color-plot-4)]" />
              This shot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-full border border-fd-muted-foreground bg-[var(--color-fuel)] opacity-60" />
              Every 0.1 s
            </span>
          </div>
          <div className="illustration rounded-none!">
            <ShooterFlightArt
              view={view}
              aim={aim}
              plan={plan}
              shot={shot}
              clock={clock}
              spinRpm={spinRpm}
              summary={summary}
            />
          </div>
          <div className="flex flex-col gap-3 border-t border-fd-border p-3 @md:flex-row @md:items-center @md:justify-between">
            <p
              className="m-0 flex items-start gap-2 text-sm text-pretty @md:min-h-10 @md:items-center"
              aria-live="polite">
              <Icon
                size={18}
                aria-hidden
                className={
                  good ? "shrink-0 text-[var(--color-plot-3)]" : "shrink-0 text-[var(--color-plot-danger-line)]"
                }
              />
              {summary}
            </p>
            <div className="shrink-0 print:hidden">
              <ActionButton
                primary
                aria-disabled={!shot}
                onClick={toggle}>
                <span className="flex items-center justify-center gap-1.5">
                  {playing ? (
                    <Square
                      size={14}
                      aria-hidden
                    />
                  ) : (
                    <Play
                      size={14}
                      aria-hidden
                    />
                  )}
                  {playing ? "Stop" : "Launch ball"}
                </span>
              </ActionButton>
            </div>
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-4 @md:grid-cols-2 print:hidden">
          <Slider
            label="Distance to target"
            value={aim.distance}
            min={1}
            max={10}
            step={0.1}
            format={(v) => `${v.toFixed(1)} m`}
            onChange={change("distance")}
          />
          <Slider
            label="Launch angle"
            value={aim.angle}
            min={15}
            max={75}
            step={1}
            format={(v) => `${v}°`}
            onChange={change("angle")}
          />
          <Slider
            label="Release height"
            value={aim.height}
            min={0.5}
            max={1.5}
            step={0.05}
            format={meters}
            onChange={change("height")}
          />
          <Slider
            label="Target height"
            value={aim.target}
            min={0.3}
            max={3.5}
            step={0.05}
            format={meters}
            onChange={change("target")}
          />
        </div>
        <div className="grid items-end gap-3 border-t border-fd-border pt-4 @md:grid-cols-[1fr_auto] print:hidden">
          <Slider
            label="Wheel speed"
            value={rpm}
            min={0}
            max={MAX_RPM}
            step={10}
            format={rpmText}
            onChange={(v) => {
              reload();
              setLinked(false);
              setRpm(v);
            }}
          />
          <ActionButton
            aria-disabled={linked || !reachable}
            onClick={() => {
              reload();
              setLinked(true);
              setRpm(needed.rpm!);
            }}>
            Use required speed
          </ActionButton>
        </div>

        <p className="m-0 hidden text-sm print:block">
          Distance {meters(aim.distance)} · Launch angle {aim.angle}° · Release height {meters(aim.height)} · Target
          height {meters(aim.target)}
        </p>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-fd-border text-xs text-fd-muted-foreground">
              <td />
              <th
                scope="col"
                className="py-1.5 text-end font-medium">
                Required
              </th>
              <th
                scope="col"
                className="py-1.5 text-end font-medium">
                This shot
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, target, now]) => (
              <tr
                key={label}
                className="border-b border-fd-border last:border-0">
                <th
                  scope="row"
                  className="py-1.5 text-start font-normal">
                  {label}
                </th>
                <td className="py-1.5 ps-2 text-end font-mono text-xs tabular-nums @md:text-sm">{target || "—"}</td>
                <td className="py-1.5 ps-2 text-end font-mono text-xs tabular-nums @md:text-sm">{now || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="m-0 text-xs text-fd-muted-foreground">
          The robot, ball, and target are to scale, and the floor marks are 1 m apart. The shooter has one{" "}
          {initialShot.bottomMm} mm wheel and a fixed hood. Its ball is {initialShot.ball} mm wide and{" "}
          {initialShot.mass} g. Wheel speed is before the shot, and choosing one here doesn&apos;t mean a motor can
          reach it. The model ignores air drag, lift from spin, and wheel slip. Playback is slowed {SLOWDOWN}×.
        </p>
      </div>
    </Widget>
  );
};
