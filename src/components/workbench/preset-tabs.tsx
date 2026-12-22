import { SegmentedControl } from "@/components/ui/segmented";
import { STUDIO_PRESETS, type StudioPresetId } from "@/lib/studio-config";

interface PresetTabsProps {
  value: StudioPresetId;
  onChange: (preset: StudioPresetId) => void;
}

const OPTIONS = STUDIO_PRESETS.map((preset) => ({
  value: preset.id,
  label: preset.label,
  title: preset.hint,
}));

export function PresetTabs({ value, onChange }: PresetTabsProps) {
  return (
    <SegmentedControl ariaLabel="Preset" value={value} options={OPTIONS} onChange={onChange} />
  );
}
