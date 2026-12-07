import "@/lib/glass-theme";
import { GlassStyles } from "@/components/liquid-glass/glass-layer";
import { GlassToaster } from "@/components/liquid-glass/glass-toast";

export function ToasterIsland() {
  return (
    <>
      <GlassStyles />
      <GlassToaster side="bottom" align="end" title="Notifications" />
    </>
  );
}
