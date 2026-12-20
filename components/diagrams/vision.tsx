import { TAG_PATTERN } from "@/lib/vision";

import { Arrowhead as Arrow, Figure, PartNumber } from "./figure";
import { Camera, Chassis } from "./hardware";

const INK = "var(--color-tag-ink)";
const PAPER = "var(--color-tag-paper)";
const MUTED = "var(--color-plot-muted)";
/** Anything measured from the image (corners, camera-to-tag transforms). Blue in both themes. */
const MEASURED = "var(--color-plot-4)";
const KNOWN = "var(--color-plot-2)";

/** A tag drawn at `(x, y)` with `cell` pixels per cell: white border, black border, and the illustrative data bits. */
const TagGlyph = ({ x, y, cell }: { x: number; y: number; cell: number }) => (
  <g>
    <rect
      x={x}
      y={y}
      width={cell * 10}
      height={cell * 10}
      fill={PAPER}
      stroke={MUTED}
    />
    <rect
      x={x + cell}
      y={y + cell}
      width={cell * 8}
      height={cell * 8}
      fill={INK}
    />
    {TAG_PATTERN.flatMap((row, r) =>
      row.map((bit, c) =>
        bit ? null : (
          <rect
            key={`${r}-${c}`}
            x={x + (c + 2) * cell}
            y={y + (r + 2) * cell}
            width={cell}
            height={cell}
            fill={PAPER}
          />
        )
      )
    )}
  </g>
);

/** Labeled parts of an FRC AprilTag: borders, data bits, corners, and size. */
export const AprilTagAnatomy = () => {
  const cell = 22;
  const x0 = 40;
  const y0 = 30;
  const labels = [
    { x: 9.5, y: 0.5, name: "White border", detail: "Separates the tag from the background" },
    { x: 8.5, y: 2.5, name: "Black border", detail: "One cell wide. The detector looks for this outline." },
    { x: 6.5, y: 5.5, name: "6 × 6 data cells", detail: "The 36 bits encode the tag ID." },
    { x: 9, y: 9, name: "Four corners", detail: "The pose solver uses their pixel coordinates." },
  ];
  const corners: [number, number][] = [
    [x0 + cell, y0 + cell],
    [x0 + 9 * cell, y0 + cell],
    [x0 + 9 * cell, y0 + 9 * cell],
    [x0 + cell, y0 + 9 * cell],
  ];
  return (
    <Figure caption="Measure across the black square, excluding the white border. The sample pattern illustrates the grid and does not encode a real tag.">
      <div className="grid items-center gap-3 @md:grid-cols-[1fr_1fr]">
        <svg
          viewBox="18 12 310 286"
          role="img"
          aria-label="AprilTag anatomy: white border, black border, six by six data bits, four corners, and the 6.5 inch black square"
          className="mx-auto h-auto w-full max-w-xs">
          <rect
            x={x0 - 5}
            y={y0 - 5}
            width={230}
            height={230}
            rx={4}
            stroke="var(--color-metal)"
            fill="var(--color-metal)"
            fillOpacity={0.4}
          />
          <TagGlyph
            x={x0}
            y={y0}
            cell={cell}
          />
          <path
            d="M84 74H216V206H84Z"
            stroke={MEASURED}
            strokeWidth={1.8}
            strokeDasharray="4 3"
            fill={MEASURED}
            fillOpacity={0.09}
          />
          {corners.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={5}
              fill="none"
              stroke={MEASURED}
              strokeWidth={2.5}
            />
          ))}
          {/* Size of the black square. */}
          <line
            x1={x0 + cell}
            x2={x0 + 9 * cell}
            y1={y0 + 10 * cell + 16}
            y2={y0 + 10 * cell + 16}
            stroke={MUTED}
            markerStart="url(#tag-dim)"
            markerEnd="url(#tag-dim)"
          />
          <defs>
            <Arrow
              id="tag-dim"
              color={MUTED}
            />
          </defs>
          <text
            x={x0 + 5 * cell}
            y={y0 + 10 * cell + 34}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[12px]">
            6.5 in (165.1 mm)
          </text>
          {labels.map(({ x, y, name }, i) => {
            const dx = x0 + x * cell,
              dy = y0 + y * cell;
            const endY = 46 + 60 * i;
            return (
              <g key={name}>
                <path
                  d={`M${dx} ${dy}H270L287 ${endY}H305`}
                  fill="none"
                  stroke={MEASURED}
                  strokeWidth={1.65}
                />
                <circle
                  cx={dx}
                  cy={dy}
                  r={3.2}
                  fill={MEASURED}
                />
                <circle
                  cx={305}
                  cy={endY}
                  r={11}
                  fill={MEASURED}
                />
                <text
                  x={305}
                  y={endY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-fd-card text-[13px] font-bold">
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <ol className="m-0 grid list-none gap-3 p-0">
          {labels.map(({ name, detail }, i) => (
            <li
              key={name}
              className="flex items-baseline gap-2 text-xs">
              <PartNumber n={i + 1} />
              <div>
                <div className="text-[13px] font-semibold">{name}</div>
                <div className="text-fd-muted-foreground">{detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Figure>
  );
};

/** Top-down view of the field, tag, robot, and camera frames, with the transforms that link them. */
export const FrameChain = () => (
  <Figure
    caption={
      <>
        In the 2027 frame, field center is (0, 0) and +x points toward blue. The field layout and camera mount give the
        orange transforms. The solver measures the blue transform from the image.
      </>
    }>
    <svg
      viewBox="0 0 640 338"
      role="img"
      aria-label="Field axes at midfield with positive x toward the blue wall. Arrows link the field, tag, robot, and camera frames."
      className="mx-auto h-auto w-full max-w-2xl">
      <defs>
        <Arrow
          id="fc-known"
          color={KNOWN}
        />
        <Arrow
          id="fc-meas"
          color={MEASURED}
        />
        <Arrow
          id="fc-axis"
          color={MUTED}
        />
      </defs>
      {/* Faint construction lines keep the origin and the alliance walls easy to locate. */}
      <path
        d="M20 20H620V310H20Z"
        fill="var(--color-plot-zone-1)"
        opacity={0.4}
      />
      <path
        d="M320 20V310 M20 165H620"
        stroke={MUTED}
        strokeOpacity=".3"
        strokeDasharray="5 6"
      />
      <path
        d="M25 56V273M615 56V273"
        stroke="var(--color-metal)"
        strokeWidth="6"
        strokeDasharray="68 6"
        opacity=".6"
      />
      <rect
        x={20}
        y={20}
        width={600}
        height={290}
        rx={8}
        fill="none"
        className="stroke-fd-border"
        strokeWidth={2}
      />
      <g className="fill-fd-muted-foreground text-xs font-medium">
        <text
          x={34}
          y={43}>
          Red wall
        </text>
        <text
          x={606}
          y={43}
          textAnchor="end">
          Blue wall
        </text>
      </g>
      {/* Field center, with blue on the right. */}
      <circle
        cx={320}
        cy={165}
        r={10}
        fill="none"
        stroke={MUTED}
      />
      <circle
        cx={320}
        cy={165}
        r={3}
        fill={MUTED}
      />
      <line
        x1={320}
        y1={165}
        x2={358}
        y2={165}
        stroke={MUTED}
        strokeWidth={2}
        markerEnd="url(#fc-axis)"
      />
      <line
        x1={320}
        y1={165}
        x2={320}
        y2={105}
        stroke={MUTED}
        strokeWidth={2}
        markerEnd="url(#fc-axis)"
      />
      <text
        x={341}
        y={156}
        className="fill-fd-muted-foreground text-[12px]">
        +x
      </text>
      <text
        x={296}
        y={114}
        className="fill-fd-muted-foreground text-[12px]">
        +y
      </text>
      <text
        x={307}
        y={165}
        textAnchor="end"
        className="fill-fd-foreground text-[13px] font-medium">
        F (field center)
      </text>
      {/* Tag on the right wall, facing left. */}
      <rect
        x={600}
        y={92}
        width={12}
        height={36}
        fill={INK}
        className="dark:fill-fd-foreground"
      />
      <line
        x1={600}
        y1={110}
        x2={560}
        y2={110}
        stroke={MUTED}
        strokeWidth={2}
        markerEnd="url(#fc-axis)"
      />
      <text
        x={588}
        y={146}
        textAnchor="middle"
        className="fill-fd-foreground text-[13px] font-medium">
        A (tag)
      </text>
      {/* Robot with its camera. */}
      <g transform="translate(154 245) rotate(-15)">
        <g transform="rotate(90) scale(.63)">
          <Chassis wheels />
        </g>
        <path
          d="M0 0H30"
          stroke={MUTED}
          strokeWidth={2}
          markerEnd="url(#fc-axis)"
        />
        <circle
          r={3.5}
          fill={MUTED}
        />
        <g transform="translate(44 -20) scale(.54)">
          <Camera />
        </g>
      </g>
      <text
        x={154}
        y={304}
        textAnchor="middle"
        className="fill-fd-foreground text-[13px] font-medium">
        R (robot)
      </text>
      <text
        x={150}
        y={181}
        textAnchor="middle"
        className="fill-fd-foreground text-[13px] font-medium">
        C (camera)
      </text>
      {/* Transforms. */}
      <path
        d="M320,165 Q425,24 594,99"
        fill="none"
        stroke={KNOWN}
        strokeWidth={2}
        strokeDasharray="6 4"
        markerEnd="url(#fc-known)"
      />
      <text
        x={455}
        y={62}
        textAnchor="middle"
        fill={KNOWN}
        className="text-[13px]">
        Field → tag (layout)
      </text>
      <path
        d="M154,245 L184,216"
        fill="none"
        stroke={KNOWN}
        strokeWidth={2}
        markerEnd="url(#fc-known)"
      />
      <text
        x={214}
        y={254}
        fill={KNOWN}
        className="text-[12px]">
        Robot → camera (mount)
      </text>
      <path
        d="M192,214 L594,120"
        fill="none"
        stroke={MEASURED}
        strokeWidth={2.5}
        markerEnd="url(#fc-meas)"
      />
      <text
        x={484}
        y={200}
        textAnchor="middle"
        fill={MEASURED}
        className="text-[13px] font-medium">
        Camera → tag (PnP)
      </text>
    </svg>
  </Figure>
);

/** Side-by-side sketch of relative positioning (one tag) and global positioning (field pose from all tags). */
export const RelativeGlobalDiagram = () => {
  const robot = (x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${90 + rot}) scale(.32)`}>
      <Chassis wheels />
    </g>
  );
  const tag = (x: number, y: number, vertical = true) => (
    <rect
      x={vertical ? x - 4 : x - 14}
      y={vertical ? y - 14 : y - 4}
      width={vertical ? 8 : 28}
      height={vertical ? 28 : 8}
      fill={INK}
      className="dark:fill-fd-foreground"
    />
  );
  return (
    <Figure caption="Relative positioning measures a target from one tag. Global positioning combines mapped tags and odometry to track the robot on the field.">
      <div className="grid gap-2 @md:grid-cols-2">
        <svg
          viewBox="0 0 320 260"
          role="img"
          aria-label="Using one tag as a local reference"
          className="mx-auto h-auto w-full max-w-xs">
          <defs>
            <Arrow
              id="rg-meas"
              color={MEASURED}
            />
            <Arrow
              id="rg-known"
              color={KNOWN}
            />
          </defs>
          {/* Relative. */}
          <text
            x={160}
            y={22}
            textAnchor="middle"
            className="fill-fd-foreground text-[14px] font-semibold">
            Relative
          </text>
          <rect
            x={10}
            y={34}
            width={300}
            height={214}
            rx={8}
            fill="none"
            className="stroke-fd-border"
            strokeDasharray="4 4"
          />
          <path
            d="M98 172 279 72V165Z"
            fill={MEASURED}
            opacity=".08"
          />
          {tag(280, 120)}
          <circle
            cx={236}
            cy={120}
            r={6}
            fill="none"
            stroke={KNOWN}
            strokeWidth={2.5}
          />
          <text
            x={236}
            y={100}
            textAnchor="middle"
            fill={KNOWN}
            className="text-[11px]">
            target
          </text>
          {robot(80, 180, -20)}
          <line
            x1={98}
            y1={172}
            x2={272}
            y2={124}
            stroke={MEASURED}
            strokeWidth={2.5}
            markerEnd="url(#rg-meas)"
          />
          <text
            x={150}
            y={130}
            textAnchor="middle"
            fill={MEASURED}
            className="text-[12px]">
            camera → tag
          </text>
          <line
            x1={276}
            y1={120}
            x2={246}
            y2={120}
            stroke={KNOWN}
            strokeWidth={2}
            markerEnd="url(#rg-known)"
          />
          <text
            x={160}
            y={234}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            No field layout. Only this tag counts.
          </text>
        </svg>
        <svg
          viewBox="335 0 320 260"
          role="img"
          aria-label="Using several tags and the field layout to estimate robot pose"
          className="mx-auto h-auto w-full max-w-xs">
          <defs>
            <Arrow
              id="global-meas"
              color={MEASURED}
            />
            <Arrow
              id="global-known"
              color={KNOWN}
            />
          </defs>
          <text
            x={495}
            y={22}
            textAnchor="middle"
            className="fill-fd-foreground text-[14px] font-semibold">
            Global
          </text>
          <rect
            x={340}
            y={34}
            width={310}
            height={214}
            rx={8}
            fill="none"
            className="stroke-fd-border"
            strokeWidth={2}
          />
          <path
            d="M495 35V246M342 141H648"
            stroke={MUTED}
            strokeOpacity=".3"
            strokeDasharray="4 6"
          />
          <path
            d="M435 101 500 52 632 99 632 168Z"
            fill={MEASURED}
            opacity=".07"
          />
          {tag(640, 90)}
          {tag(640, 170)}
          {tag(500, 44, false)}
          {tag(350, 140)}
          <circle
            cx={596}
            cy={90}
            r={6}
            fill="none"
            stroke={KNOWN}
            strokeWidth={2.5}
          />
          {robot(418, 98, 10)}
          <circle
            cx={495}
            cy={141}
            r={3}
            fill={KNOWN}
          />
          <line
            x1={495}
            y1={141}
            x2={438}
            y2={108}
            stroke={KNOWN}
            strokeWidth={2}
            strokeDasharray="6 4"
            markerEnd="url(#global-known)"
          />
          <text
            x={399}
            y={145}
            fill={KNOWN}
            className="text-[11px]">
            field pose
          </text>
          <text
            x={495}
            y={164}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            field center
          </text>
          {[
            [632, 99],
            [632, 168],
            [500, 52],
          ].map(([x, y], i) => (
            <line
              key={i}
              x1={435}
              y1={101}
              x2={x}
              y2={y}
              stroke={MEASURED}
              strokeWidth={1.5}
              strokeOpacity={0.8}
              markerEnd="url(#global-meas)"
            />
          ))}
          <text
            x={495}
            y={234}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            Field layout and odometry
          </text>
        </svg>
      </div>
    </Figure>
  );
};

/** Side view of the pinhole model: similar triangles give the image coordinate of a point. */
export const PinholeDiagram = () => (
  <Figure
    caption={
      <>
        The small and large triangles share the same ray. Place the image plane in front of the pinhole and the signed
        offset is y = f · Y / Z. Both offsets are negative here because camera +y points down.
      </>
    }>
    <svg
      viewBox="0 0 640 230"
      role="img"
      aria-label="Pinhole camera side view with similar triangles"
      className="mx-auto h-auto w-full max-w-2xl">
      <defs>
        <Arrow
          id="ph-dim"
          color={MUTED}
        />
      </defs>
      {/* Both triangles share the same ray. */}
      <path
        d="M60 170 540 50V170Z"
        fill={KNOWN}
        fillOpacity=".09"
      />
      <path
        d="M60 170 180 140V170Z"
        fill={MEASURED}
        fillOpacity=".24"
      />
      <path
        d="M60 170V30M540 50V30M60 202V220M180 204V220"
        stroke={MUTED}
        strokeOpacity=".45"
        strokeDasharray="3 3"
      />
      <path
        d="M528 170V158H540 M170 170V160H180"
        stroke={MUTED}
        fill="none"
      />
      <g transform="translate(60 170)">
        <Camera />
      </g>
      {/* Optical axis. */}
      <line
        x1={40}
        y1={170}
        x2={620}
        y2={170}
        stroke={MUTED}
        strokeDasharray="5 5"
      />
      <text
        x={612}
        y={188}
        textAnchor="end"
        className="fill-fd-muted-foreground text-[11px]">
        optical axis (z)
      </text>
      {/* Ray, drawn first so the pinhole and the point sit on top of it. */}
      <line
        x1={60}
        y1={170}
        x2={540}
        y2={50}
        stroke={KNOWN}
        strokeWidth={2}
      />
      {/* Pinhole. */}
      <circle
        cx={60}
        cy={170}
        r={5}
        className="fill-fd-foreground"
      />
      <text
        x={60}
        y={196}
        textAnchor="middle"
        className="fill-fd-foreground text-[12px]">
        pinhole
      </text>
      {/* Image plane. */}
      <rect
        x={174}
        y={60}
        height={140}
        width={12}
        rx={2}
        fill={MEASURED}
        opacity={0.15}
      />
      <path
        d="M175 64V198"
        stroke={MEASURED}
        strokeWidth={4}
        strokeDasharray="1 6"
      />
      <line
        x1={180}
        y1={60}
        x2={180}
        y2={200}
        stroke={MEASURED}
        strokeWidth={3}
      />
      <text
        x={180}
        y={50}
        textAnchor="middle"
        fill={MEASURED}
        className="text-[12px]">
        image plane
      </text>
      {/* Where the ray crosses the image plane, on top of both. */}
      <circle
        cx={180}
        cy={140}
        r={4}
        fill={KNOWN}
      />
      {/* Object. */}
      <path
        d="M515 164H547V176H515Z"
        fill="var(--color-metal)"
        stroke={MUTED}
      />
      <line
        x1={540}
        y1={170}
        x2={540}
        y2={50}
        className="stroke-fd-foreground"
        strokeWidth={3}
      />
      <circle
        cx={540}
        cy={50}
        r={5}
        fill={KNOWN}
      />
      <text
        x={552}
        y={54}
        fill={KNOWN}
        className="text-[12px]">
        P
      </text>
      {/* Dimensions. */}
      <line
        x1={60}
        y1={215}
        x2={180}
        y2={215}
        stroke={MUTED}
        markerStart="url(#ph-dim)"
        markerEnd="url(#ph-dim)"
      />
      <text
        x={120}
        y={210}
        textAnchor="middle"
        className="fill-fd-muted-foreground text-[12px]">
        f
      </text>
      <line
        x1={60}
        y1={30}
        x2={540}
        y2={30}
        stroke={MUTED}
        markerStart="url(#ph-dim)"
        markerEnd="url(#ph-dim)"
      />
      <text
        x={300}
        y={24}
        textAnchor="middle"
        className="fill-fd-muted-foreground text-[12px]">
        Z (depth)
      </text>
      <line
        x1={200}
        y1={170}
        x2={200}
        y2={142}
        stroke={MUTED}
        markerStart="url(#ph-dim)"
        markerEnd="url(#ph-dim)"
      />
      <text
        x={208}
        y={160}
        className="fill-fd-muted-foreground text-[12px]">
        y
      </text>
      <line
        x1={560}
        y1={170}
        x2={560}
        y2={58}
        stroke={MUTED}
        markerStart="url(#ph-dim)"
        markerEnd="url(#ph-dim)"
      />
      <text
        x={568}
        y={120}
        className="fill-fd-muted-foreground text-[12px]">
        Y
      </text>
    </svg>
  </Figure>
);

/** Exposure timing of eight rows, with identical exposure durations in both panels. */
export const ShutterTimeline = () => (
  <Figure caption="Each blue bar shows one row’s exposure. A global shutter starts every row together. A rolling shutter delays each row, even when the exposure time is the same.">
    <div className="grid gap-4 @md:grid-cols-2">
      {["Global shutter", "Rolling shutter"].map((title, rolling) => (
        <div key={title}>
          <div className="text-center text-sm font-semibold">{title}</div>
          <svg
            viewBox="0 0 320 214"
            role="img"
            aria-label={rolling ? "Exposure starts later for each successive row" : "All rows start at the same time"}
            className="mx-auto h-auto w-full max-w-xs">
            <defs>
              <Arrow
                id={`time-${rolling}`}
                color={MUTED}
              />
            </defs>
            {[86, 122, 158, 194, 230, 266].map((x) => (
              <path
                key={x}
                d={`M${x} 30V181`}
                stroke={MUTED}
                strokeDasharray="2 4"
                opacity={0.45}
              />
            ))}
            <g className="fill-fd-muted-foreground text-xs">
              <text
                x={74}
                y={43}
                textAnchor="end">
                Top row
              </text>
              <text
                x={74}
                y={155}
                textAnchor="end">
                Bottom row
              </text>
              <path
                d="M86 30V25H146V30"
                stroke={MUTED}
                fill="none"
              />
              <text
                x={116}
                y={19}
                textAnchor="middle">
                Exposure
              </text>
              <text
                x={301}
                y={204}
                textAnchor="end">
                Time
              </text>
            </g>
            {Array.from({ length: 8 }, (_, i) => (
              <g
                key={i}
                transform={`translate(86 ${34 + 16 * i})`}>
                <rect
                  width={216}
                  height={10}
                  rx={2}
                  fill={MUTED}
                  fillOpacity={0.08}
                />
                <rect
                  x={rolling * 18 * i}
                  width={60}
                  height={10}
                  rx={2}
                  fill={MEASURED}
                  opacity={0.78}
                />
                <path
                  d={`M${rolling * 18 * i} 0V10`}
                  stroke={MEASURED}
                  strokeWidth={3}
                />
              </g>
            ))}
            {rolling === 1 ? (
              <>
                <path
                  d="M86 161V166H212V161"
                  stroke={KNOWN}
                  strokeWidth={1.7}
                  fill="none"
                />
                <text
                  x={149}
                  y={180}
                  fill={KNOWN}
                  textAnchor="middle"
                  className="text-xs font-medium">
                  Readout time
                </text>
              </>
            ) : (
              <>
                <path
                  d="M86 32V165"
                  stroke={MEASURED}
                  strokeDasharray="3 3"
                />
                <text
                  x={86}
                  y={180}
                  fill={MEASURED}
                  className="text-xs font-medium">
                  All rows start together
                </text>
              </>
            )}
            <path
              d="M81 188H304"
              stroke={MUTED}
              strokeWidth={1.6}
              markerEnd={`url(#time-${rolling})`}
            />
          </svg>
        </div>
      ))}
    </div>
  </Figure>
);
