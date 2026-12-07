import "@/lib/glass-theme";
import { GlassBadge } from "@/components/liquid-glass/glass-badge";
import { useDarkMode } from "@/lib/glass-theme";

export function DemoBadge({ className = "" }: { className?: string }) {
  const [dark] = useDarkMode();

  return (
    <GlassBadge
      className={`bg-accent text-accent-ink ${className}`}
      dotColor={dark ? "#0d1b2a" : "#ffffff"}
    >
      Live
    </GlassBadge>
  );
}
