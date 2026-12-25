"use client";

import { Check, CircleDot, Play, Square, Timer, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { exampleSpeed, initialDrive, initialShot } from "@/lib/shooter";
import {
  advance,
  FEED_WINDOW_MS,
  isSettled,
  playOut,
  recovery,
  startRun,
  station,
  streamShots,
  type Drive,
  type FeedRun,
  type ShotSettings,
  type Station,
} from "@/lib/shooter-drive";

import { ActionButton, fmt, MotorPicker, Segmented, Slider, Widget } from "./controls";
import type { Layout } from "./shooter-art/motion";
import {
  BallMass,
  ElectricalSettings,
  hoodPath,
  InertiaSlider,
  MoreSettings,
  PrintedSettings,
  RatioSlider,
  ShooterScene,
  useReducedMotion,
  whole,
} from "./shooter-drive-parts";
import { px } from "./vision-views";

const WHEEL = "var(--color-plot-4)";
const FULL = "var(--color-plot-3)";
const SLOW = "var(--color-plot-2)";
const MUTED = "var(--color-plot-muted)";
const CARD = "var(--color-fd-card)";

/** Playback slowdown. A 48 ms recovery takes about a second on screen. */
const SLOWDOWN = 20;
/** Balls fed at once when the reader prefers reduced motion. */
const REDUCED_BALLS = 10;
/** Ball in a stream whose speed the page text quotes. */
const SAMPLE_BALL = 10;
/** Number of shots in the feed-rate comparison. */
const LONG_STREAM = 60;

/** Share of the target exit speed a ball is missing, in percent. */
const slowBy = (speed: number) => 100 * (1 - speed / exampleSpeed);
const isFull = (speed: number) => slowBy(speed) < 0.05;

const W = 640;
const H = 324;
const PAD = { left: 62, right: 36 };
const RPM_TOP = 34;
const RPM_BOTTOM = 178;
const SPEED_TOP = 222;
const SPEED_BOTTOM = 278;
/** Empty space to the right of the current instant, in ms. */
const AHEAD_MS = 20;

/** Wheel speed and each ball's exit speed on one time axis. It scrolls with a live run and fits all of a snapshot. */
const FeedChart = ({ run, at, low }: { run: FeedRun; at: Station; low: number }) => {
  const first = run.trace[0][0];
  const end = run.ms + AHEAD_MS;
  const from = run.snapshot ? first : Math.max(first, end - FEED_WINDOW_MS);
  const span = Math.max(FEED_WINDOW_MS, end - from);
  const x = (ms: number) => px(PAD.left + ((ms - from) / span) * (W - PAD.left - PAD.right));

  const floor = Math.max(0, Math.floor((Math.min(low, ...run.trace.map(([, rpm]) => rpm)) - 50) / 500) * 500);
  const top = at.goal + (at.goal - floor) * 0.08;
  const y = (rpm: number) => px(RPM_BOTTOM - ((rpm - floor) / (top - floor)) * (RPM_BOTTOM - RPM_TOP));
  const step = at.goal - floor > 2000 ? 1000 : at.goal - floor > 800 ? 500 : 250;
  const rpmTicks = Array.from({ length: Math.floor((at.goal - floor) / step) + 1 }, (_, i) => floor + i * step);

  const slowest = Math.floor((exampleSpeed * floor) / at.goal);
  const v = (speed: number) =>
    px(SPEED_BOTTOM - ((speed - slowest) / (exampleSpeed - slowest)) * (SPEED_BOTTOM - SPEED_TOP));
  const tick = [50, 100, 200, 500].find((ms) => span / ms <= 6) ?? 1000;
  const start = Math.max(0, Math.ceil(from / tick) * tick);
  const times = Array.from({ length: Math.floor((from + span - start) / tick) + 1 }, (_, i) => start + i * tick);
  const shown = run.trace.filter(([ms]) => ms >= from);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Wheel speed over time, with how far each ball falls short of the target exit speed below"
      className="block h-auto w-full overflow-visible @max-md:[&_text]:text-[18px]">
      {rpmTicks.map((rpm) => (
        <g key={rpm}>
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(rpm)}
            y2={y(rpm)}
            className="stroke-fd-border"
          />
          <text
            x={PAD.left - 8}
            y={y(rpm)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-fd-muted-foreground text-[11px]">
            {whole(rpm)}
          </text>
        </g>
      ))}
      <text
        x={PAD.left}
        y={16}
        className="fill-fd-foreground text-xs font-medium">
        Wheel speed (RPM)
      </text>
      <text
        x={W - PAD.right}
        y={16}
        textAnchor="end"
        className="fill-fd-muted-foreground text-xs">
        Setpoint {whole(at.goal)}
      </text>
      <line
        x1={PAD.left}
        x2={W - PAD.right}
        y1={y(at.goal)}
        y2={y(at.goal)}
        stroke={MUTED}
        strokeDasharray="4 4"
      />
      <path
        d={shown.map(([ms, rpm], i) => `${i ? "L" : "M"}${x(ms)} ${y(rpm)}`).join("")}
        fill="none"
        stroke={WHEEL}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle
        cx={x(run.ms)}
        cy={y(run.rpm)}
        r={5}
        fill={WHEEL}
        stroke={CARD}
        strokeWidth={2}
      />

      <text
        x={PAD.left}
        y={SPEED_TOP - 18}
        className="fill-fd-foreground text-xs font-medium">
        Exit speed (m/s)
      </text>
      <text
        x={W - PAD.right}
        y={SPEED_TOP - 18}
        textAnchor="end"
        className="fill-fd-muted-foreground text-xs">
        Target {exampleSpeed.toFixed(2)}
      </text>
      {[slowest, exampleSpeed].map((speed) => (
        <g key={speed}>
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={v(speed)}
            y2={v(speed)}
            stroke={MUTED}
            strokeOpacity={speed === slowest ? 0.6 : 1}
            strokeDasharray={speed === slowest ? undefined : "4 4"}
          />
          <text
            x={PAD.left - 8}
            y={v(speed)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-fd-muted-foreground text-[11px]">
            {fmt(speed)}
          </text>
        </g>
      ))}
      {run.balls
        .filter(({ ms }) => ms >= from)
        .map(({ n, ms, speed }) => {
          const color = isFull(speed) ? FULL : SLOW;
          return (
            <g key={n}>
              <line
                x1={x(ms)}
                x2={x(ms)}
                y1={v(exampleSpeed)}
                y2={v(speed)}
                stroke={color}
                strokeWidth={3}
              />
              <circle
                cx={x(ms)}
                cy={v(speed)}
                r={5.5}
                fill={isFull(speed) ? color : CARD}
                stroke={color}
                strokeWidth={2.5}
              />
            </g>
          );
        })}
      {times.map((ms) => (
        <text
          key={ms}
          x={x(ms)}
          y={SPEED_BOTTOM + 18}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-[11px]">
          {whole(ms)}
        </text>
      ))}
      <text
        x={(PAD.left + W - PAD.right) / 2}
        y={H - 3}
        textAnchor="middle"
        className="fill-fd-muted-foreground text-xs">
        Real time since the first ball (ms)
      </text>
    </svg>
  );
};

const waitFor = (ms: number) => (Number.isFinite(ms) ? `${ms} ms` : "over 5 s");

interface Dip {
  label: string;
  goal: number;
  drop: number;
  reachable: boolean;
  /** Infinite when the recovery takes more than 5 s or never ends. */
  ms: number;
  points: [number, number][];
}

/** One shot from the setpoint and its recovery. */
const dipFor = (label: string, shot: ShotSettings, dual: boolean, drive: Drive): Dip => {
  const at = station(shot, dual, drive, exampleSpeed);
  const { after } = at.fire(at.goal);
  const { goal, inertia, reachable } = at;
  return { label, goal, reachable, drop: goal - after, ...recovery(drive, inertia, after, goal) };
};

/** Recoveries drawn at one scale, so a deeper dip or a longer wait looks that way. */
const DipComparison = ({ dips }: { dips: Dip[] }) => {
  const span = 1.15 * Math.max(40, ...dips.map(({ ms }) => (Number.isFinite(ms) ? ms : 0)));
  const deep = Math.max(...dips.map(({ drop }) => drop));
  const x = (ms: number) => px(16 + (ms / span) * 180);
  const y = (below: number) => px(8 + (below / deep) * 60);
  return (
    <div className="grid grid-cols-3 divide-x divide-fd-border overflow-hidden rounded-lg border border-fd-border">
      {dips.map(({ label, goal, drop, reachable, ms, points }) => {
        const line = points
          .filter((_, i) => i % Math.ceil(points.length / 60) === 0 || i === points.length - 1)
          .map(([t, rpm]) => `L${x(t)} ${y(goal - rpm)}`)
          .join("");
        return (
          <div
            key={label}
            className="min-w-0 p-2 text-xs @md:p-3">
            <div className="font-medium">{label}</div>
            <svg
              viewBox="0 0 200 76"
              aria-hidden
              className="my-1 block h-auto w-full">
              <path
                d="M0 8H200"
                stroke={MUTED}
                strokeDasharray="4 4"
              />
              {reachable && (
                <path
                  d={`M0 8H${x(0)}${line}H200`}
                  fill="none"
                  stroke={WHEEL}
                  strokeWidth={3}
                  strokeLinejoin="round"
                />
              )}
            </svg>
            <dl className="m-0 grid gap-x-2 @md:grid-cols-[1fr_auto]">
              <dt className="text-fd-muted-foreground">Setpoint</dt>
              <dd className="m-0 font-mono tabular-nums">{whole(goal)} RPM</dd>
              <dt className="text-fd-muted-foreground">Drop</dt>
              <dd className="m-0 font-mono tabular-nums">{whole(drop)} RPM</dd>
              <dt className="text-fd-muted-foreground">Recovery</dt>
              <dd className="m-0 font-mono tabular-nums">{reachable ? waitFor(ms) : "Can't reach"}</dd>
            </dl>
          </div>
        );
      })}
    </div>
  );
};

const outlook = (at: Station, interval: number, ms: number, shots: { speed: number }[]) => {
  if (!at.reachable)
    return `The drive runs out of voltage at ${whole(at.hold)} RPM and never reaches the ${whole(at.goal)} RPM setpoint. Even the first ball leaves slow. Lower the ratio or raise the loaded voltage. More motors won't raise the ceiling.`;
  if (interval >= ms)
    return `A ball every ${interval} ms leaves ${interval - ms} ms to spare after the ${ms} ms recovery. Every ball leaves at ${exampleSpeed.toFixed(2)} m/s.`;
  const last = shots[LONG_STREAM - 1].speed;
  return `The wheel needs ${waitFor(ms)}, but a ball arrives every ${interval} ms. Ball 2 leaves at ${shots[1].speed.toFixed(2)} m/s, ball ${SAMPLE_BALL} at ${shots[SAMPLE_BALL - 1].speed.toFixed(2)} m/s, and ball ${LONG_STREAM} at ${last.toFixed(2)} m/s. That's ${slowBy(last).toFixed(1)}% below target.`;
};

const spacing = initialShot.ball * 1.1;

/** Balls in the feeder and in the air. The next one reaches the release point as its gap closes. */
const sceneBalls = (run: FeedRun, shot: ShotSettings, dual: boolean, right: number) => {
  const entry = dual ? spacing : hoodPath(shot) + 30;
  const next = (run.balls.at(-1)?.n ?? 0) + 1;
  const waiting = [0, 1, 2].map((i) => ({
    key: next + i,
    s: i + run.gap < 1 ? -entry * run.gap : -entry - (i + run.gap - 1) * spacing,
  }));
  const flying = run.balls
    .map(({ n, ms, speed }) => ({ key: n, s: speed * (run.ms - ms) }))
    .filter(({ s }) => s < right + shot.ball);
  return [...waiting, ...flying];
};

/** Fire one ball or run a stream, and watch the wheel slow down and recover between shots. */
export const ShooterRecovery = () => {
  const [layout, setLayout] = useState<Layout>("hood");
  const [shot, setShot] = useState<ShotSettings>(initialShot);
  const [drive, setDrive] = useState<Drive>(initialDrive);
  const [interval, setFeedInterval] = useState(40);
  const dual = layout === "dual";
  const at = useMemo(() => station(shot, dual, drive, exampleSpeed), [shot, dual, drive]);
  // The page opens on one finished shot.
  const [run, setRun] = useState(() => playOut(at, interval, 1));
  const [inView, setInView] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const active = !run.snapshot && !isSettled(at, run);
  // Turning on reduced motion partway through a stream freezes it, so the controls treat it as stopped.
  const streaming = !reduced && run.feeder === "stream";
  const animating = active && inView && !reduced;

  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!animating) return;
    let last: number | null = null;
    let due = 0;
    const tick = (now: number) => {
      // A slow frame or a hidden tab must not make the run jump ahead.
      due += Math.min(50, now - (last ?? now)) / SLOWDOWN;
      last = now;
      const steps = Math.floor(due);
      if (steps > 0) {
        due -= steps;
        setRun((prev) => advance(at, prev, interval, steps));
      }
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animating, at, interval]);

  /** Redraw a snapshot with the same number of balls. Other finished runs become one shot. */
  const redraw = (next: Station, every: number) => playOut(next, every, run.snapshot ? run.balls.length : 1);
  /** Start over with new settings, so every point on the chart comes from the same shooter. */
  const change = (next: { shot?: ShotSettings; dual?: boolean; drive?: Drive }) => {
    const changed = station(next.shot ?? shot, next.dual ?? dual, next.drive ?? drive, exampleSpeed);
    setRun(streaming ? startRun(changed, "stream") : redraw(changed, interval));
  };
  /** A live stream changes pace without starting over. */
  const changeInterval = (next: number) => {
    setFeedInterval(next);
    if (run.snapshot) setRun(redraw(at, next));
  };
  const changeShot = (next: ShotSettings) => {
    setShot(next);
    change({ shot: next });
  };
  const changeDrive = (next: Drive) => {
    setDrive(next);
    change({ drive: next });
  };

  const fireOne = () => {
    if (reduced) setRun(playOut(at, interval, 1));
    else setRun((prev) => (active ? { ...prev, feeder: "one" } : startRun(at, "one")));
  };
  const toggleStream = () => {
    if (reduced) setRun(playOut(at, interval, REDUCED_BALLS));
    else if (streaming) setRun((prev) => ({ ...prev, feeder: "off" }));
    else setRun((prev) => (active ? { ...prev, feeder: "stream" } : startRun(at, "stream")));
  };

  const dips = useMemo(
    () => [
      dipFor("Your settings", shot, dual, drive),
      dipFor("Double the inertia", { ...shot, inertia: 2 * shot.inertia }, dual, drive),
      drive.count === 4
        ? dipFor("One fewer motor", shot, dual, { ...drive, count: 3 })
        : dipFor("One more motor", shot, dual, { ...drive, count: drive.count + 1 }),
    ],
    [shot, dual, drive]
  );
  const shots = useMemo(() => streamShots(at, interval, LONG_STREAM), [at, interval]);
  // A live chart leaves room for the slowest wheel to come, so its axis doesn't jump. A snapshot already has every point.
  const low = run.snapshot ? at.hold : shots[streaming || run.balls.length > 1 ? LONG_STREAM - 1 : 0].after;

  const viewBox: [number, number, number, number] = dual ? [-330, -212, 1000, 424] : [-230, -122, 1000, 350];
  const lastBall = run.balls.at(-1);
  const ready = at.reachable && run.rpm >= at.goal;
  const State = ready ? Check : at.reachable ? Timer : TriangleAlert;

  return (
    <Widget title="Recovery and feed rate">
      <div className="@container grid gap-4">
        <div className="grid gap-4 @md:grid-cols-2 print:hidden">
          <Segmented
            label="Contact surfaces"
            value={layout}
            onChange={(next: Layout) => {
              setLayout(next);
              change({ dual: next === "dual" });
            }}
            options={[
              { value: "hood", label: "Wheel + hood" },
              { value: "dual", label: "Two wheels" },
            ]}
          />
          <Segmented
            label="Motors per shaft"
            value={String(drive.count)}
            onChange={(count) => changeDrive({ ...drive, count: Number(count) })}
            options={["1", "2", "3", "4"].map((n) => ({ value: n, label: n }))}
          />
          <InertiaSlider
            value={shot}
            onChange={changeShot}
          />
          <Slider
            label="Time between balls"
            value={interval}
            min={20}
            max={200}
            step={2}
            format={(v) => `${v} ms (${fmt(1000 / v)} balls/s)`}
            onChange={changeInterval}
          />
        </div>

        <PrintedSettings
          shot={shot}
          dual={dual}
          drive={drive}>
          {interval} ms between balls ·{" "}
        </PrintedSettings>

        <div
          ref={stage}
          className="overflow-hidden rounded-xl border border-fd-border">
          <div className="illustration">
            <ShooterScene
              shot={shot}
              dual={dual}
              turns={run.turns}
              balls={sceneBalls(run, shot, dual, viewBox[0] + viewBox[2])}
              viewBox={viewBox}
              ariaLabel={`${dual ? "Two-wheel" : "Hooded"} shooter with balls waiting in the feeder and leaving to the right`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-fd-border px-3 py-2 text-sm">
            <div className="flex flex-wrap gap-2 print:hidden">
              <ActionButton
                onClick={fireOne}
                aria-disabled={streaming}>
                <span className="flex items-center gap-1.5">
                  <CircleDot
                    size={14}
                    aria-hidden
                  />
                  Fire one
                </span>
              </ActionButton>
              <ActionButton
                primary
                onClick={toggleStream}>
                <span className="flex min-w-28 items-center justify-center gap-1.5">
                  {streaming ? (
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
                  {reduced ? `Feed ${REDUCED_BALLS} balls` : streaming ? "Stop feeding" : "Keep feeding"}
                </span>
              </ActionButton>
            </div>
            <div>
              <span className="flex items-center gap-1.5">
                <State
                  size={15}
                  aria-hidden
                  style={{ color: ready ? FULL : at.reachable ? SLOW : "var(--color-plot-danger-line)" }}
                />
                {ready ? "At setpoint" : at.reachable ? "Recovering" : "Can't reach setpoint"}
                <span className="font-mono tabular-nums">{whole(run.rpm)} RPM</span>
              </span>
              <span className="block min-h-5 text-fd-muted-foreground">
                {lastBall && (
                  <>
                    Ball {whole(lastBall.n)} left at{" "}
                    <span className="font-mono text-fd-foreground tabular-nums">{lastBall.speed.toFixed(2)} m/s</span>
                    {isFull(lastBall.speed) ? "" : `, ${slowBy(lastBall.speed).toFixed(1)}% slow`}
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="border-t border-fd-border p-2 @md:p-3">
            <FeedChart
              run={run}
              at={at}
              low={low}
            />
          </div>
        </div>

        <p
          className="m-0 text-sm text-pretty"
          aria-live="polite">
          {outlook(at, interval, dips[0].ms, shots)}
        </p>
        <DipComparison dips={dips} />

        <MoreSettings label="Motor, gearing, voltage, and ball">
          <MotorPicker
            motor={drive.motor}
            commutation={drive.mode}
            onMotorChange={(motor) => changeDrive({ ...drive, motor })}
            onCommutationChange={(mode) => changeDrive({ ...drive, mode })}
          />
          <RatioSlider
            value={drive}
            onChange={changeDrive}
          />
          <ElectricalSettings
            value={drive}
            onChange={changeDrive}
          />
          <BallMass
            value={shot}
            onChange={changeShot}
          />
        </MoreSettings>
        <p className="m-0 text-xs text-pretty text-fd-muted-foreground">
          Playback is slowed {SLOWDOWN}×, and the chart shows real time. Balls waiting in the feeder are schematic. The
          setpoint gives an {exampleSpeed.toFixed(2)} m/s shot from a {shot.bottomMm} mm wheel, so it changes with
          inertia. The model treats contact as instantaneous, then applies all available motor torque until the wheel is
          back at its setpoint. It ignores friction, supply current limits, and controller delay, so expect a real
          shooter to need longer.
        </p>
      </div>
    </Widget>
  );
};
