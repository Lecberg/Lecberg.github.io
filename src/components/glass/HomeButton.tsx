import "@/lib/glass-theme";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { GlassButton } from "@/components/liquid-glass/glass-button";

export function HomeButton() {
  return (
    <GlassButton
      asChild
      size="md"
      material="tinted"
      tempo="quick"
      className="bg-accent text-accent-ink"
      icon={<HugeiconsIcon icon={ArrowLeft02Icon} />}
      iconPosition="start"
    >
      <a href="/" className="no-underline">
        Go to the home page
      </a>
    </GlassButton>
  );
}
