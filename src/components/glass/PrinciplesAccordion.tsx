import "@/lib/glass-theme";
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from "@/components/liquid-glass/glass-accordion";
import { BackdropGrid } from "@/components/glass/BackdropGrid";

export type Principle = {
  value: string;
  title: string;
  text: string;
};

export function PrinciplesAccordion({ rules }: { rules: Principle[] }) {
  return (
    <div className="relative isolate flex w-full items-center justify-center overflow-clip rounded-2xl border border-line/70 px-4 py-10 sm:px-8 sm:py-12">
      <BackdropGrid cols={21} rows={10} cellSize={40} />
      <GlassAccordion
        variant="tiles"
        tempo="quick"
        defaultValue={[rules[0]?.value ?? "no-invented-facts"]}
        keepMounted
        hiddenUntilFound
        className="w-full max-w-2xl"
      >
        {rules.map((r) => (
          <GlassAccordionItem key={r.value} value={r.value}>
            <GlassAccordionTrigger>{r.title}</GlassAccordionTrigger>
            <GlassAccordionContent>{r.text}</GlassAccordionContent>
          </GlassAccordionItem>
        ))}
      </GlassAccordion>
    </div>
  );
}
