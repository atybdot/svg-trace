import { Button } from "@/components/ui/button";
import { STUDIO_PRESETS, type StudioPresetId } from "@/lib/studio-config";

interface PresetTabsProps {
  value: StudioPresetId;
  onChange: (preset: StudioPresetId) => void;
}

export function PresetTabs({ value, onChange }: PresetTabsProps) {
  return (
    <div role="group" aria-label="Preset" className="flex items-center gap-1">
      {STUDIO_PRESETS.map((preset) => {
        const selected = preset.id === value;
        return (
          <Button
            key={preset.id}
            type="button"
            size="sm"
            variant={selected ? "default" : "ghost"}
            aria-pressed={selected}
            title={preset.hint}
            onClick={() => onChange(preset.id as StudioPresetId)}
          >
            {preset.label}
          </Button>
        );
      })}
    </div>
  );
}
