import "@/lib/glass-theme";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  Maximize01Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { GlassStyles } from "@/components/liquid-glass/glass-layer";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from "@/components/liquid-glass/glass-button-group";

export type GalleryItem = {
  fullSrc: string;
  thumbSrc: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

export function ScreenshotLightbox({ items }: { items: GalleryItem[] }) {
  const [active, setActive] = useState<number | null>(null);
  const current = active !== null ? items[active] : null;

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        setActive((i) => (i !== null && i > 0 ? i - 1 : i));
      } else if (e.key === "ArrowRight") {
        setActive((i) => (i !== null && i < items.length - 1 ? i + 1 : i));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, items.length]);

  return (
    <>
      <GlassStyles />
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        {items.map((g, i) => (
          <figure
            key={g.fullSrc}
            className="md:[&:last-child:nth-child(odd)]:col-span-2"
          >
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Open screenshot ${i + 1}: ${g.caption}`}
              className="group relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-line bg-surface text-left transition hover:border-accent/60"
            >
              <img
                src={g.thumbSrc}
                width={g.width}
                height={g.height}
                alt={g.alt}
                loading="lazy"
                decoding="async"
                className="max-h-[640px] w-auto object-contain transition duration-300 group-hover:scale-[1.01]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-sm transition group-hover:border-accent/50"
              >
                <HugeiconsIcon icon={Maximize01Icon} className="size-3.5" />
                <span>Inspect</span>
              </span>
            </button>
            <figcaption className="mt-2 text-sm text-muted">{g.caption}</figcaption>
          </figure>
        ))}
      </div>

      <GlassDialog
        open={active !== null}
        onOpenChange={(open) => {
          if (!open) setActive(null);
        }}
      >
        <GlassDialogContent className="w-[min(60rem,calc(100%-2rem))]">
          <GlassDialogTitle>
            {active !== null ? `Screenshot ${active + 1} of ${items.length}` : "Screenshot"}
          </GlassDialogTitle>
          <GlassDialogDescription>
            {current?.caption ?? ""}
          </GlassDialogDescription>

          {current && (
            <>
              <div className="flex items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-black/5 dark:border-white/15 dark:bg-white/5">
                <img
                  src={current.fullSrc}
                  alt={current.alt}
                  className="max-h-[54dvh] w-auto max-w-full object-contain"
                />
              </div>
              {items.length > 1 && active !== null && (
                <div className="flex justify-center">
                  <GlassButtonGroup
                    aria-label="Navigate screenshots"
                    size="sm"
                    material="tinted"
                    tempo="quick"
                    className="bg-black/8 text-neutral-900 dark:bg-white/15 dark:text-white"
                  >
                    <GlassButtonGroupItem
                      aria-label="Previous screenshot"
                      disabled={active === 0}
                      onClick={() => setActive(Math.max(0, active - 1))}
                    >
                      <HugeiconsIcon icon={ArrowLeft02Icon} />
                    </GlassButtonGroupItem>
                    <GlassButtonGroupItem
                      aria-label="Next screenshot"
                      disabled={active === items.length - 1}
                      onClick={() => setActive(Math.min(items.length - 1, active + 1))}
                    >
                      <HugeiconsIcon icon={ArrowRight02Icon} />
                    </GlassButtonGroupItem>
                  </GlassButtonGroup>
                </div>
              )}
            </>
          )}

          <GlassDialogFooter>
            <GlassDialogClose>Close</GlassDialogClose>
            {current && (
              <GlassDialogClose
                variant="solid"
                onClick={() => {
                  window.open(current.fullSrc, "_blank", "noopener,noreferrer");
                }}
              >
                Open Full Size
              </GlassDialogClose>
            )}
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </>
  );
}
