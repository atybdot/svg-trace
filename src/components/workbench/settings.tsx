import { SelectField } from "@/components/ui/select";
import {
  ALGORITHM_OPTIONS,
  DEANTIALIAS_OPTIONS,
  GRADIENT_OPTIONS,
  MAX_COLOR_OPTIONS,
  MODEL_OPTIONS,
  NOISE_OPTIONS,
  UPSCALE_OPTIONS,
  setStudioField,
  type StudioState,
} from "@/lib/studio-config";

import { NumberField, RangeField, ToggleField } from "./controls";

interface SettingsProps {
  state: StudioState;
  onChange: (next: StudioState) => void;
}

function numberOr(value: string, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : fallback;
}

export function SettingsForm({ state, onChange }: SettingsProps) {
  const maxColorOptions = [
    { value: "auto", label: "Auto" },
    ...MAX_COLOR_OPTIONS.map((count) => ({ value: String(count), label: String(count) })),
  ];

  return (
    <div className="grid gap-x-8 gap-y-4 px-4 py-4 sm:grid-cols-2">
      <SelectField
        label="Model"
        value={state.model}
        options={MODEL_OPTIONS}
        onChange={(value) => {
          onChange(setStudioField(state, "model", value as StudioState["model"]));
        }}
      />
      <SelectField
        label="Algorithm"
        value={state.algorithm}
        options={ALGORITHM_OPTIONS}
        onChange={(value) => {
          onChange(setStudioField(state, "algorithm", value as StudioState["algorithm"]));
        }}
      />
      <RangeField
        label="Overlap"
        value={state.overlap_px}
        min={1}
        max={5}
        onChange={(value) => {
          onChange(setStudioField(state, "overlap_px", value));
        }}
        format={(value) => `${value} px`}
      />
      <RangeField
        label="Roundness"
        value={state.roundness}
        min={0}
        max={5}
        onChange={(value) => {
          onChange(setStudioField(state, "roundness", value));
        }}
      />
      <RangeField
        label="Color tolerance"
        value={state.tolerance}
        min={0}
        max={100}
        onChange={(value) => {
          onChange(setStudioField(state, "tolerance", value));
        }}
        format={(value) => `${value}%`}
      />
      <ToggleField
        label="Remove background"
        checked={state.remove_background}
        onChange={(checked) => {
          onChange(setStudioField(state, "remove_background", checked));
        }}
      />

      <NumberField
        label="Min area"
        unit="px²"
        value={String(state.min_area)}
        step={0.1}
        onChange={(value) => {
          onChange(setStudioField(state, "min_area", numberOr(value, state.min_area)));
        }}
      />
      <SelectField
        label="De-antialias"
        value={state.deantialiasing}
        options={DEANTIALIAS_OPTIONS}
        onChange={(value) => {
          onChange(setStudioField(state, "deantialiasing", value as StudioState["deantialiasing"]));
        }}
      />
      <SelectField
        label="Denoise"
        value={state.noise_reduction}
        options={NOISE_OPTIONS}
        onChange={(value) => {
          onChange(
            setStudioField(state, "noise_reduction", value as StudioState["noise_reduction"]),
          );
        }}
      />
      <ToggleField
        label="Circle detection"
        checked={state.circle_detection}
        onChange={(checked) => {
          onChange(setStudioField(state, "circle_detection", checked));
        }}
      />
      <ToggleField
        label="Emit circle elements"
        checked={state.emit_circle_primitives}
        onChange={(checked) => {
          onChange(setStudioField(state, "emit_circle_primitives", checked));
        }}
      />
      <ToggleField
        label="MRF edge cleanup"
        checked={state.mrf_denoise}
        onChange={(checked) => {
          onChange(setStudioField(state, "mrf_denoise", checked));
        }}
      />
      <ToggleField
        label="Accent recovery"
        checked={state.accent_recovery}
        onChange={(checked) => {
          onChange(setStudioField(state, "accent_recovery", checked));
        }}
      />

      <SelectField
        label="Color cap"
        value={state.max_colors === null ? "auto" : String(state.max_colors)}
        options={maxColorOptions}
        onChange={(value) => {
          onChange(setStudioField(state, "max_colors", value === "auto" ? null : Number(value)));
        }}
      />
      <SelectField
        label="Gradients"
        value={state.gradient_fit}
        options={GRADIENT_OPTIONS}
        onChange={(value) => {
          onChange(setStudioField(state, "gradient_fit", value as StudioState["gradient_fit"]));
        }}
      />

      <NumberField
        label="Max size"
        unit="KB"
        value={state.max_bytes_kb === null ? "" : String(state.max_bytes_kb)}
        placeholder="No limit"
        min={1}
        onChange={(value) => {
          onChange(
            setStudioField(
              state,
              "max_bytes_kb",
              value === "" ? null : numberOr(value, state.max_bytes_kb ?? 0),
            ),
          );
        }}
      />
      <SelectField
        label="Upscale"
        value={state.upscale}
        options={UPSCALE_OPTIONS}
        onChange={(value) => {
          onChange(setStudioField(state, "upscale", value as StudioState["upscale"]));
        }}
      />
      <ToggleField
        label="Paint by numbers"
        checked={state.paint_by_numbers}
        onChange={(checked) => {
          onChange(setStudioField(state, "paint_by_numbers", checked));
        }}
      />
      <ToggleField
        label="X-ray overlay"
        checked={state.debug_xray}
        onChange={(checked) => {
          onChange(setStudioField(state, "debug_xray", checked));
        }}
      />
      <ToggleField
        label="Standalone XML"
        checked={state.standalone_xml}
        onChange={(checked) => {
          onChange(setStudioField(state, "standalone_xml", checked));
        }}
      />
    </div>
  );
}
