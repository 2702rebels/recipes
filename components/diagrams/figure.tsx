import type { ReactNode } from "react";

/** A technical illustration with a separate reading area for its caption. */
export const Figure = ({ caption, children }: { caption: ReactNode; children: ReactNode }) => (
  <figure className="recipe-figure not-prose my-6 rounded-xl border border-fd-border bg-fd-card text-fd-foreground">
    <div className="illustration p-3 sm:p-4">{children}</div>
    <figcaption className="border-t border-fd-border px-4 py-3 text-[13px] leading-relaxed text-pretty text-fd-muted-foreground">
      {caption}
    </figcaption>
  </figure>
);

/** Comparison captions stay at reading size even when the drawings wrap onto another line. */
export const Comparison = ({
  panels,
  viewBox,
}: {
  panels: { title: string; sub: string; sub2?: string; body: ReactNode }[];
  viewBox: string;
}) => (
  <div className="diagram-comparison">
    {panels.map(({ title, sub, sub2, body }) => (
      <div
        key={title}
        className="diagram-example">
        <svg
          viewBox={viewBox}
          aria-hidden="true"
          className="mx-auto h-auto w-full max-w-52">
          {body}
        </svg>
        <div className="text-xs leading-snug text-fd-muted-foreground">
          <div className="mb-1 text-[13px] font-semibold text-fd-foreground">{title}</div>
          <div>{sub}</div>
          {sub2 && <div>{sub2}</div>}
        </div>
      </div>
    ))}
  </div>
);

/** Key for the parts, arrows, or measurements used in one figure. */
export const Key = ({ items }: { items: [string, string][] }) => (
  <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs font-medium">
    {items.map(([color, label]) => (
      <span
        key={label}
        className="inline-flex items-center gap-1.5">
        <span
          aria-hidden
          className="size-2.5 rounded-[2px]"
          style={{ backgroundColor: color }}
        />
        {label}
      </span>
    ))}
  </div>
);

/** Number matching a leader or part on the drawing. */
export const PartNumber = ({ n }: { n: number }) => (
  <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-(--color-plot-4) text-[10px] font-bold text-fd-card">
    {n}
  </span>
);

/** A compact arrow tip that reverses when used at the start of a dimension line. */
export const Arrowhead = ({ id, color }: { id: string; color: string }) => (
  <marker
    id={id}
    viewBox="0 0 10 10"
    refX="9"
    refY="5"
    markerWidth="6"
    markerHeight="6"
    orient="auto-start-reverse">
    <path
      d="M0 0 10 5 0 10 2 5Z"
      fill={color}
    />
  </marker>
);
