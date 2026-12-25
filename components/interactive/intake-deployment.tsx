"use client";

import { ArrowLeft, ArrowRight, Pause, TriangleAlert, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { exceedsGap, furthestReach, INTAKE, intakeAt, type IntakeKind } from "@/lib/intake";

import { ActionButton, Slider, Widget } from "./controls";
import { IntakeArt } from "./intake-art";
import { COLORS } from "./intake-art/studio";
import { LinePlot } from "./plot";

const designs = [
  { kind: "slapdown", label: "Slapdown" },
  { kind: "slide", label: "Slide" },
  { kind: "fourBar", label: "Four-bar" },
] as const;

const intakes = designs.map((design) => ({
  ...design,
  color: COLORS[design.kind],
  peak: furthestReach(design.kind).reachMm,
  points: Array.from({ length: 101 }, (_, i): [number, number] => [i, intakeAt(design.kind, i / 100).reachMm]),
}));

const STROKE_MS = 4000;
type Motion = { from: number; to: 0 | 100 };

const measure = (label: string, value: string, over = false) => (
  <div className="flex flex-col items-center justify-between gap-0.5 @lg:flex-row">
    <dt className="text-xs text-fd-muted-foreground">{label}</dt>
    <dd className="m-0 inline-flex items-center gap-1 font-mono tabular-nums">
      {over && (
        <>
          <TriangleAlert
            size={13}
            aria-hidden
            className="text-[var(--color-plot-danger-line)]"
          />
          <span className="sr-only">Beyond available space. </span>
        </>
      )}
      {value}
    </dd>
  </div>
);

const reachReading = (reach: number, gap: number) => {
  const over = exceedsGap(reach, gap);
  const mm = Math.round(reach);
  return measure("Reach", `${over && mm === gap ? ">" : ""}${mm} mm`, over);
};

const summary = (gap: number) => {
  const fits = intakes.filter((v) => !exceedsGap(v.peak, gap)).map((v) => v.label.toLowerCase());
  if (fits.length === 0) return "All three rollers cross the wall during deployment.";
  if (fits.length === 3) return "All three rollers stay within the available space.";
  if (fits.length === 1) return `Only the ${fits[0]} stays within the available space for the whole move.`;
  return `The ${fits[0]} and ${fits[1]} stay within the available space for the whole move.`;
};

/** Compare the path and swept reach of three intakes with the same deployed roller position. */
export const IntakeDeployment = () => {
  const [percent, setPercent] = useState(75);
  const [gap, setGap] = useState(300);
  const [focus, setFocus] = useState<IntakeKind | null>(null);
  const [showPath, setShowPath] = useState(true);
  const [motion, setMotion] = useState<Motion | null>(null);
  const stage = useRef<HTMLDivElement>(null);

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
      const distance = Math.round((Math.max(0, now - start) * 100) / STROKE_MS);
      if (distance >= Math.abs(motion.to - motion.from)) {
        setPercent(motion.to);
        pause();
        return;
      }
      setPercent(motion.from + (motion.to === 100 ? distance : -distance));
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [motion]);

  const drive = (to: 0 | 100) => {
    const active = motion?.to === to;
    const Icon = active ? Pause : to === 0 ? ArrowLeft : ArrowRight;
    return (
      <ActionButton
        aria-disabled={!active && percent === to}
        onClick={() => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setMotion(null);
            setPercent(to);
          } else setMotion(active ? null : { from: percent, to });
        }}>
        <span className="flex min-w-15 items-center justify-center gap-1">
          <Icon
            size={14}
            aria-hidden
          />
          {active ? "Pause" : to === 0 ? "Stow" : "Deploy"}
        </span>
      </ActionButton>
    );
  };

  const views = useMemo(
    () => intakes.map((design) => ({ ...design, pose: intakeAt(design.kind, percent / 100) })),
    [percent]
  );
  const visible = views.filter((v) => !focus || v.kind === focus);

  return (
    <Widget title="Intake deployment">
      <div
        className="@container grid gap-3"
        ref={stage}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fd-muted-foreground print:hidden">
          <span>{focus ? "Select the intake to compare all three." : "Select an intake to enlarge it."}</span>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showPath}
              onChange={(e) => setShowPath(e.currentTarget.checked)}
              className="accent-fd-primary"
            />
            Roller paths
          </label>
        </div>
        <div
          className={cn(
            "grid divide-x divide-fd-border overflow-hidden rounded-xl border border-fd-border",
            focus ? "grid-cols-1" : "grid-cols-3"
          )}>
          {visible.map(({ kind, label, color, peak, pose }) => (
            <div
              key={kind}
              className="min-w-0">
              <div className="illustration relative py-2">
                <button
                  type="button"
                  aria-label={focus ? `Compare all three intakes (${label} enlarged)` : `Enlarge ${label}`}
                  onClick={() => setFocus(focus ? null : kind)}
                  className={cn(
                    "absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-primary print:hidden",
                    focus ? "cursor-zoom-out" : "cursor-zoom-in"
                  )}
                />
                <span className="flex items-center justify-center gap-1 text-xs font-medium @md:gap-2 @md:text-sm">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {label}
                  {focus ? (
                    <ZoomOut
                      size={14}
                      aria-hidden
                      className="print:hidden"
                    />
                  ) : (
                    <ZoomIn
                      size={14}
                      aria-hidden
                      className="hidden text-fd-muted-foreground @sm:block print:hidden"
                    />
                  )}
                </span>
                <span className="mx-auto block max-w-md [&_svg]:block">
                  <IntakeArt
                    pose={pose}
                    showPath={showPath}
                    gapMm={gap}
                  />
                </span>
              </div>
              <dl
                aria-label={label}
                className={cn(
                  "m-0 grid gap-2 border-t border-fd-border px-1 py-2 text-xs @md:px-3 @md:text-sm",
                  focus && "grid-cols-2 gap-x-6"
                )}>
                {reachReading(pose.reachMm, gap)}
                {measure("Floor gap", `${Math.round(pose.floorGapMm)} mm`)}
                {measure("Head tilt", `${Math.round(pose.headDeg)}°`)}
                {measure("Peak reach", `${Math.round(peak)} mm`)}
              </dl>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 items-center gap-2 @md:grid-cols-[auto_1fr_auto] print:hidden">
          {drive(0)}
          <div className="col-span-2 row-start-1 @md:col-span-1 @md:col-start-2">
            <Slider
              label="Deployment"
              value={percent}
              min={0}
              max={100}
              step={1}
              format={(v) => `${v}%`}
              onChange={(v) => {
                setMotion(null);
                setPercent(v);
              }}
            />
          </div>
          {drive(100)}
        </div>
        <p className="m-0 hidden text-sm print:block">
          Deployment {percent}% · Space past bumper {gap} mm
        </p>
        <div className="border-t border-fd-border pt-3 print:hidden">
          <Slider
            label="Space past bumper"
            value={gap}
            min={250}
            max={INTAKE.maxGapMm}
            step={10}
            format={(v) => `${v} mm`}
            onChange={setGap}
          />
        </div>
        <p
          className="m-0 text-sm text-pretty"
          aria-live="polite">
          {summary(gap)}
        </p>
        <p className="m-0 text-xs text-fd-muted-foreground @md:hidden">Roller reach (mm)</p>
        <LinePlot
          className="@max-md:[&_[data-axis=y]]:hidden @max-md:[&_text]:text-[16px] @max-md:[&>svg]:overflow-visible"
          xMax={100}
          yMax={INTAKE.maxGapMm}
          xLabel="Deployment (%)"
          yLabel="Reach (mm)"
          ariaLabel={`Roller reach past the bumper. ${views.map((v) => v.label + " peaks at " + Math.round(v.peak) + " mm").join(". ")}. Available space is ${gap} mm.`}
          series={views.map(({ label, color, points, pose }) => ({
            label,
            color,
            points,
            cursor: [percent, pose.reachMm],
          }))}
          markers={[{ y: gap, color: "var(--color-fd-foreground)" }]}
          bands={[
            {
              label: "Beyond available space",
              color: "var(--color-plot-danger)",
              polygon: [
                [0, gap],
                [100, gap],
                [100, INTAKE.maxGapMm],
                [0, INTAKE.maxGapMm],
              ],
            },
          ]}
        />
      </div>
    </Widget>
  );
};
