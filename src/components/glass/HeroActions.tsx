import "@/lib/glass-theme";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight02Icon,
  Copy01Icon,
  GithubIcon,
  Linkedin01Icon,
  Mail01Icon,
} from "@hugeicons/core-free-icons";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
} from "@/components/liquid-glass/glass-button-group";
import { toast } from "@/components/liquid-glass/glass-toast";

const EMAIL = "u3664746@connect.hku.hk";

export function HeroActions() {
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      toast.success("Email copied", { description: EMAIL });
    } catch {
      toast.info("Email address", { description: EMAIL });
    }
  };

  return (
    <div className="mt-8 flex flex-wrap items-center gap-2.5">
      <GlassButton
        asChild
        size="md"
        material="tinted"
        tempo="quick"
        className="bg-accent text-accent-ink"
        icon={<HugeiconsIcon icon={ArrowRight02Icon} />}
        iconPosition="end"
      >
        <a href="#projects" className="no-underline">
          See the projects
        </a>
      </GlassButton>

      <GlassButtonGroup
        aria-label="Profiles"
        size="md"
        material="clear"
        tempo="quick"
      >
        <GlassButtonGroupItem asChild>
          <a href="https://github.com/Lecberg" className="no-underline">
            <HugeiconsIcon icon={GithubIcon} />
            <span>GitHub</span>
          </a>
        </GlassButtonGroupItem>
        <GlassButtonGroupItem asChild>
          <a href="https://www.linkedin.com/in/-ryan-ma-" className="no-underline">
            <HugeiconsIcon icon={Linkedin01Icon} />
            <span>LinkedIn</span>
          </a>
        </GlassButtonGroupItem>
      </GlassButtonGroup>

      <GlassButtonGroup
        aria-label="Email contact"
        size="md"
        material="clear"
        tempo="quick"
      >
        <GlassButtonGroupItem asChild>
          <a href={`mailto:${EMAIL}`} className="no-underline">
            <HugeiconsIcon icon={Mail01Icon} />
            <span>Email</span>
          </a>
        </GlassButtonGroupItem>
        <GlassButtonGroupItem
          aria-label="Copy email address"
          onClick={() => void copyEmail()}
        >
          <HugeiconsIcon icon={Copy01Icon} />
        </GlassButtonGroupItem>
      </GlassButtonGroup>
    </div>
  );
}
