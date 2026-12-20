import { BookOpen, Camera, Cog, Crosshair, Gauge, GraduationCap, LocateFixed, Move, ScanSearch } from "lucide-react";
import Link from "next/link";

import type { ReactNode } from "react";

const SECTIONS: { title: string; href: string; description: string; icon: ReactNode }[] = [
  {
    title: "Software Practices",
    href: "/docs/practices/software",
    description: "Start small, test on the field, and learn from other teams' code.",
    icon: <BookOpen className="size-5" />,
  },
  {
    title: "CTRE Control Modes",
    href: "/docs/guides/ctre",
    description: "Tune a Kraken X60 or X44 in volts or stator amps.",
    icon: <Gauge className="size-5" />,
  },
  {
    title: "Robot Mechanisms",
    href: "/docs/mechanisms",
    description: "Follow a game piece from pickup to scoring and see how the subsystems work together.",
    icon: <Cog className="size-5" />,
  },
  {
    title: "Homing and Zeroing",
    href: "/docs/homing",
    description: "Find a mechanism's starting position with stops, sensors, or encoders.",
    icon: <Crosshair className="size-5" />,
  },
  {
    title: "Vision",
    href: "/docs/vision",
    description: "Use AprilTags and a calibrated camera to estimate the robot's pose.",
    icon: <Camera className="size-5" />,
  },
  {
    title: "Object Detection",
    href: "/docs/object-detection",
    description: "Find game pieces with color thresholds or a trained detector.",
    icon: <ScanSearch className="size-5" />,
  },
  {
    title: "Localization",
    href: "/docs/localization",
    description: "Combine wheel, gyro, and vision measurements to track position and heading.",
    icon: <LocateFixed className="size-5" />,
  },
  {
    title: "Swerve Drive",
    href: "/docs/swerve-drive",
    description: "Turn a driver command into four wheel speeds and angles, then tune the drivetrain.",
    icon: <Move className="size-5" />,
  },
  {
    title: "Training",
    href: "/docs/training",
    description: "Try three exercises in your browser. No robot required.",
    icon: <GraduationCap className="size-5" />,
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-6 py-16">
      <section className="flex flex-col items-start gap-5">
        <span className="rounded-full border border-fd-border px-3 py-1 text-xs text-fd-muted-foreground">
          FRC Team 2702 · Rebels
        </span>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Recipes for FRC</h1>
        <p className="max-w-2xl text-lg text-fd-muted-foreground">
          Learn how Team 2702 programs and tunes an FRC robot. Try the simulators in your browser or print a tuning
          procedure to take to practice.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/docs"
            className="rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground">
            Start reading
          </Link>
          <Link
            href="/docs/guides/ctre/procedures"
            className="rounded-lg border border-fd-border px-4 py-2 text-sm font-medium hover:bg-fd-accent">
            Tune a mechanism
          </Link>
          <Link
            href="/docs/guides/ctre/motion-magic-expo"
            className="rounded-lg border border-fd-border px-4 py-2 text-sm font-medium hover:bg-fd-accent">
            Try the Expo explorer
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SECTIONS.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex flex-col gap-2 rounded-xl border border-fd-border bg-fd-card p-5 transition-colors hover:bg-fd-accent">
            <span className="text-fd-primary">{s.icon}</span>
            <span className="font-semibold">{s.title}</span>
            <span className="text-sm text-fd-muted-foreground">{s.description}</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
