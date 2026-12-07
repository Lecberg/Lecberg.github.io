import "@/lib/glass-theme";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, GithubIcon } from "@hugeicons/core-free-icons";
import { GlassButton } from "@/components/liquid-glass/glass-button";

type CaseStudyActionsProps = {
  code: string;
  demo?: string;
  demoLabel?: string;
};

export function CaseStudyActions({ code, demo, demoLabel }: CaseStudyActionsProps) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2.5">
      {demo && (
        <GlassButton
          asChild
          size="md"
          material="tinted"
          tempo="quick"
          className="bg-accent text-accent-ink"
          icon={<HugeiconsIcon icon={ArrowUpRight01Icon} />}
          iconPosition="end"
        >
          <a href={demo} className="no-underline">
            {demoLabel ?? "Live demo"}
          </a>
        </GlassButton>
      )}
      <GlassButton
        asChild
        size="md"
        material="clear"
        tempo="quick"
        icon={<HugeiconsIcon icon={GithubIcon} />}
        iconPosition="start"
      >
        <a href={code} className="no-underline">
          Code on GitHub
        </a>
      </GlassButton>
    </div>
  );
}
