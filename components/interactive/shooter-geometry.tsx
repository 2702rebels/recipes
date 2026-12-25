"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { exampleSpeed } from "@/lib/shooter";

import { ActionButton, Readout, Segmented, Slider, Widget } from "./controls";
import { ShooterArt } from "./shooter-art";
import { COLOR } from "./shooter-art/machine";
import { modelOf, motionAt, shotOf, timelineOf, type Design, type Layout, type Shot } from "./shooter-art/motion";
import { whole } from "./shooter-drive-parts";

/** The animation runs this many times slower than a real shot. */
const SLOWDOWN = 80;

/** Sets the wheel speed that gives the exit speed of the page's example shot. */
const atExampleSpeed = (design: Omit<Design, "rpm">): Design => ({
  ...design,
  rpm: Math.round(modelOf(design).required(exampleSpeed)),
});

const START = atExampleSpeed({ layout: "hood", topMm: 100, bottomMm: 100, split: 0 });
const MATCHED = atExampleSpeed({ ...START, layout: "dual" });
const EXAMPLES = [
  { label: "Matched", design: MATCHED },
  { label: "+10% split", design: { ...MATCHED, split: 10 } },
  { label: "100 / 150 mm", design: { ...MATCHED, bottomMm: 150, rpm: 1800 } },
];

const RPM_RANGE: Record<Layout, { min: number; max: number }> = {
  hood: { min: 1500, max: 5000 },
  dual: { min: 1000, max: 3000 },
};

const signed = (value: number, digits = 0) => {
  const size = Math.abs(value).toFixed(digits);
  if (Number(size) === 0) return size;
  return `${value < 0 ? "−" : "+"}${digits ? size : whole(Math.abs(value))}`;
};

const spinName = (rpm: number) => {
  if (Math.round(rpm) === 0) return "no spin";
  return rpm > 0 ? "topspin" : "backspin";
};

const explain = ({ top, spinRpm }: Shot) => {
  if (!top)
    return "The hood holds the top of the ball still, so the center moves at half the wheel's surface speed. The ball leaves with backspin.";
  if (Math.round(spinRpm) === 0) return "Both contacts move at the same speed, so the ball leaves without spin.";
  const faster = spinRpm > 0 ? "top" : "bottom";
  return `The ${faster} contact moves faster, so the ball leaves with ${spinName(spinRpm)}. The center moves at the average of the two contact speeds.`;
};

const phaseAt = (time: number, { touch }: ReturnType<typeof timelineOf>, dual: boolean) => {
  if (time <= touch)
    return `Before contact. The ${dual ? "wheels turn" : "wheel turns"} at the set speed. The ball is still.`;
  if (time < 0)
    return dual
      ? "Contact. Both wheels slip on the ball as they push it. The ball speeds up and the wheels slow down."
      : "Contact. The wheel slips on the ball as it pushes. The ball speeds up and rolls along the hood.";
  if (time === 0) return "Release. Each contact moves at the same speed as the point it touches on the ball.";
  return "In flight. The ball has left the shooter. The drawing holds the wheels at their post-shot speeds.";
};

const contactRow = (name: "Top" | "Bottom", wheel: Shot["top"]) => (
  <tr className="border-t border-fd-border">
    <th
      scope="row"
      className="py-1.5 pl-3 text-left font-medium">
      <span
        className="mr-1.5 inline-block size-2 rounded-full"
        style={{ backgroundColor: name === "Top" ? COLOR.top : COLOR.bottom }}
      />
      {name}
      <span className="font-normal text-fd-muted-foreground">{wheel ? ` ${wheel.mm} mm` : " hood"}</span>
    </th>
    <td className="py-1.5 font-mono tabular-nums">{wheel ? whole(wheel.before) : "—"}</td>
    <td className="py-1.5 font-mono tabular-nums">{wheel ? whole(wheel.after) : "—"}</td>
    <td className="py-1.5 pr-3 font-mono tabular-nums">{wheel ? wheel.afterRim.toFixed(1) : "0"}</td>
  </tr>
);

/** Fire a ball between a wheel and a hood, or between two wheels, and compare the speeds of its two contacts. */
export const ShooterGeometry = () => {
  const [design, setDesign] = useState(START);
  const [time, setTime] = useState(0);
  const [playFrom, setPlayFrom] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const { layout, topMm, bottomMm, rpm, split } = design;
  const dual = layout === "dual";
  const shot = useMemo(() => shotOf(design), [design]);
  const motion = useMemo(() => motionAt(shot, time), [shot, time]);
  const line = timelineOf(shot);
  const milliseconds = (position: number) => Math.round((position / shot.speed) * 10) / 10;

  useEffect(() => {
    if (playFrom === null || !stage.current) return;
    const { end } = timelineOf(shot);
    const pause = () => setPlayFrom(null);
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) pause();
    });
    observer.observe(stage.current);
    document.addEventListener("visibilitychange", pause);
    const start = performance.now();
    const tick = (now: number) => {
      const next = playFrom + (Math.max(0, now - start) * shot.speed) / SLOWDOWN;
      setTime(Math.min(end, next));
      if (next >= end) pause();
      else frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playFrom, shot]);

  /** Every change goes back to the moment of release, where the speeds are compared. */
  const change = (next: Partial<Design>) => {
    setPlayFrom(null);
    setTime(0);
    setDesign({ ...design, ...next });
  };

  const playing = playFrom !== null;
  const fresh = time === 0 || time >= line.end;
  const fire = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const stops = [line.start, line.touch / 2, 0, line.end];
      setTime(stops.find((stop) => stop > time) ?? line.start);
    } else setPlayFrom(playing ? null : fresh ? line.start : time);
  };

  const diameter = (name: string, key: "topMm" | "bottomMm") => (
    <Slider
      label={name}
      value={design[key]}
      min={75}
      max={150}
      step={5}
      format={(v) => `${v} mm`}
      onChange={(v) => change({ [key]: v })}
    />
  );

  const spin = `${signed(shot.spinRpm)} RPM ${spinName(shot.spinRpm)}`;

  return (
    <Widget title="Shooter geometry">
      <div
        ref={stage}
        className="@container grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <Segmented
            label="Contact surfaces"
            value={layout}
            options={[
              { value: "hood", label: "Wheel + hood" },
              { value: "dual", label: "Two wheels" },
            ]}
            onChange={(next) => next !== layout && change(atExampleSpeed({ ...design, layout: next }))}
          />
          {dual && (
            <div
              role="group"
              aria-label="Examples"
              className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <ActionButton
                  key={example.label}
                  onClick={() => change(example.design)}>
                  {example.label}
                </ActionButton>
              ))}
            </div>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border border-fd-border">
          <div className="illustration">
            <div className="mx-auto max-w-xl [&_svg]:block">
              <ShooterArt
                layout={layout}
                topMm={topMm}
                bottomMm={bottomMm}
                motion={motion}
                label={`Side view of a shooter with ${dual ? `a ${topMm} mm wheel above the ball and a ${bottomMm} mm wheel below it` : `a fixed hood above the ball and a ${bottomMm} mm wheel below it`}. The ball leaves to the right at ${shot.speed.toFixed(1)} m/s with ${spin}.`}
              />
            </div>
          </div>
          <table className="w-full text-center text-xs @md:text-sm">
            <thead className="border-t border-fd-border text-xs text-fd-muted-foreground">
              <tr>
                <th className="py-1.5 pl-3 text-left font-medium">Contact</th>
                <th className="py-1.5 font-medium">Set RPM</th>
                <th className="py-1.5 font-medium">After shot</th>
                <th className="py-1.5 pr-3 font-medium">Release m/s</th>
              </tr>
            </thead>
            <tbody>
              {contactRow("Top", shot.top)}
              {contactRow("Bottom", shot.bottom)}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-[auto_1fr] items-center gap-3 print:hidden">
          <ActionButton
            primary
            onClick={fire}>
            <span className="flex min-w-17 items-center justify-center gap-1">
              {playing ? (
                <Pause
                  size={14}
                  aria-hidden
                />
              ) : (
                <Play
                  size={14}
                  aria-hidden
                />
              )}
              <span className="motion-reduce:hidden">{playing ? "Pause" : fresh ? "Fire" : "Resume"}</span>
              <span className="hidden motion-reduce:inline">Next step</span>
            </span>
          </ActionButton>
          <Slider
            label="Time from release"
            value={milliseconds(time)}
            min={milliseconds(line.start)}
            max={milliseconds(line.end)}
            step={0.1}
            format={(ms) => `${signed(ms, 1)} ms`}
            onChange={(v) => {
              setPlayFrom(null);
              if (v === milliseconds(line.start)) setTime(line.start);
              else if (v === milliseconds(line.end)) setTime(line.end);
              else setTime(v * shot.speed);
            }}
          />
        </div>
        <p
          className="m-0 min-h-15 text-sm text-pretty @md:min-h-10 print:hidden"
          aria-live="polite">
          {phaseAt(time, line, dual)}
        </p>
        <div className="grid gap-x-6 gap-y-3 border-t border-fd-border pt-4 @md:grid-cols-2 print:hidden">
          <Slider
            label={dual ? "Mean wheel speed" : "Wheel speed"}
            value={rpm}
            {...RPM_RANGE[layout]}
            step={1}
            format={(v) => `${whole(v)} RPM`}
            onChange={(v) => change({ rpm: v })}
          />
          {dual && (
            <Slider
              label="Speed split"
              value={split}
              min={-50}
              max={50}
              step={1}
              format={(v) => (v === 0 ? "0%" : `${signed(v)}% (${v > 0 ? "top" : "bottom"} faster)`)}
              onChange={(v) => change({ split: v })}
            />
          )}
          {dual && diameter("Top wheel diameter", "topMm")}
          {diameter(dual ? "Bottom wheel diameter" : "Wheel diameter", "bottomMm")}
        </div>
        <p className="m-0 hidden text-sm print:block">
          {dual ? `Mean wheel speed ${whole(rpm)} RPM · Split ${signed(split)}%` : `Wheel speed ${whole(rpm)} RPM`}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Readout
            label="Ball speed"
            value={shot.speed.toFixed(2)}
            unit="m/s"
          />
          <Readout
            label={`Ball spin · ${spinName(shot.spinRpm)}`}
            value={signed(shot.spinRpm)}
            unit="RPM"
          />
        </div>
        <p className="m-0 text-sm text-pretty">{explain(shot)}</p>
        <p className="m-0 text-xs text-pretty text-fd-muted-foreground">
          Colored arrows show the surface speed of each wheel, and the center arrow shows the speed of the ball. The
          dashed slanted line joins the ball&apos;s own speeds from top to bottom. Positive spin is clockwise in this
          view. Playback is slowed {SLOWDOWN}×. To illustrate the timing, the wheels push the ball from rest over{" "}
          {shot.push} mm with steady force. The model assumes equal shaft inertia and ignores motor torque during
          contact, gravity, drag, and changes in ball shape.
        </p>
      </div>
    </Widget>
  );
};
