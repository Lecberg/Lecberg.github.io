import { Switch } from "@/components/liquid-glass/controls/Switch";
import { useAccentHex, useDarkMode } from "@/lib/glass-theme";

export function ThemeSwitch() {
  const [dark, setDark] = useDarkMode();
  const accent = useAccentHex();

  return (
    <div className="ml-1 flex items-center">
      <Switch
        label="Dark"
        labelSide="left"
        size="sm"
        checked={dark}
        onChange={setDark}
        color={accent}
      />
    </div>
  );
}
