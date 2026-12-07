import type { CSSProperties } from "react";

type BackdropGridProps = {
  cols?: number;
  rows?: number;
  cellSize?: number;
  className?: string;
  withGlow?: boolean;
};

/**
 * Plain-DOM faded architectural hairline grid so WebGL2 clear glass has real lines
 * and colour to refract (the backdrop painter sees DOM backgrounds/gradients, not pseudo-elements).
 */
export function BackdropGrid({
  cols = 15,
  rows = 9,
  cellSize = 40,
  className = "",
  withGlow = true,
}: BackdropGridProps) {
  const fade = (col: number, row: number) => {
    const distance = Math.hypot(
      (col - (cols - 1) / 2) / (cols / 2),
      (row - (rows - 1) / 2) / (rows / 2),
    );
    return Math.min(1, Math.max(0, (1 - distance) / 0.45));
  };

  const gridStyle: CSSProperties = {
    gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
  };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 overflow-clip ${className}`}
    >
      {withGlow && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 58% at 50% 45%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 72%)",
          }}
        />
      )}
      <div
        className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2"
        style={gridStyle}
      >
        {Array.from({ length: cols * rows }, (_, i) => (
          <span
            key={i}
            className="relative"
            style={{
              width: cellSize,
              height: cellSize,
              opacity: fade(i % cols, Math.floor(i / cols)),
            }}
          >
            <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
            <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
          </span>
        ))}
      </div>
    </div>
  );
}
