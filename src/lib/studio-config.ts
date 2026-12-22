import type {
  Algorithm,
  DeAntialiasing,
  GradientFit,
  Model,
  NoiseReduction,
  VectorizeConfig,
} from "./engine/types";
import type { PresetId } from "./presets";

export type StudioPresetId = "auto" | "clipart" | "gradient" | "photo" | "line";

export const STUDIO_PRESETS: { id: StudioPresetId; label: string; hint: string }[] = [
  {
    id: "auto",
    label: "Auto",
    hint: "Reads the image and lets the engine choose the method.",
  },
  {
    id: "clipart",
    label: "Clipart",
    hint: "Flat shapes, clean edges, a small palette.",
  },
  {
    id: "gradient",
    label: "Gradient",
    hint: "Smooth shading kept as gradients over flat shapes.",
  },
  {
    id: "photo",
    label: "Photo",
    hint: "Continuous tone, smaller shapes, more colors.",
  },
  {
    id: "line",
    label: "Line",
    hint: "Sketches and ink traced as strokes.",
  },
];

export const MODEL_OPTIONS: { value: Model; label: string }[] = [
  { value: "clipart", label: "Clipart" },
  { value: "photo", label: "Photo" },
  { value: "sketch", label: "Sketch" },
  { value: "drawing", label: "Drawing" },
];

export const ALGORITHM_OPTIONS: { value: Algorithm; label: string }[] = [
  { value: "overlap", label: "Overlap" },
  { value: "merge", label: "Merge" },
  { value: "no_overlap", label: "No overlap" },
  { value: "single", label: "Single" },
  { value: "stroked_single", label: "Stroked single" },
  { value: "border", label: "Border" },
  { value: "contour", label: "Contour" },
  { value: "centerline", label: "Centerline" },
];

export const DEANTIALIAS_OPTIONS: { value: DeAntialiasing; label: string }[] = [
  { value: "smart", label: "Smart" },
  { value: "off", label: "Off" },
  { value: "min", label: "Min" },
  { value: "low", label: "Low" },
  { value: "mid", label: "Mid" },
  { value: "high", label: "High" },
  { value: "max", label: "Max" },
];

export const NOISE_OPTIONS: { value: NoiseReduction; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "low", label: "Low" },
  { value: "high", label: "High" },
];

export const GRADIENT_OPTIONS: { value: GradientFit; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

export const UPSCALE_OPTIONS: { value: StudioConfig["upscale"]; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "2x", label: "2×" },
  { value: "4x", label: "4×" },
];

export const MAX_COLOR_OPTIONS = [8, 12, 16, 24, 32, 48, 64] as const;

export interface StudioConfig {
  preset: StudioPresetId;
  model: Model;
  algorithm: Algorithm;
  overlap_px: number;
  roundness: number;
  min_area: number;
  tolerance: number;
  max_colors: number | null;
  max_bytes_kb: number | null;
  custom_palette: string[] | null;
  deantialiasing: DeAntialiasing;
  noise_reduction: NoiseReduction;
  gradient_fit: GradientFit;
  circle_detection: boolean;
  emit_circle_primitives: boolean;
  mrf_denoise: boolean;
  accent_recovery: boolean;
  upscale: "off" | "2x" | "4x";
  paint_by_numbers: boolean;
  debug_xray: boolean;
  standalone_xml: boolean;
  remove_background: boolean;
}

export type StudioField = Exclude<keyof StudioConfig, "preset">;

export interface StudioState extends StudioConfig {
  /** Fields changed since the preset was chosen. Auto only sends these. */
  touched: Partial<Record<StudioField, true>>;
}

type PresetValues = Omit<StudioConfig, "preset">;

const BASE_VALUES: PresetValues = {
  model: "clipart",
  algorithm: "overlap",
  overlap_px: 2,
  roundness: 5,
  min_area: 5,
  tolerance: 20,
  max_colors: null,
  max_bytes_kb: null,
  custom_palette: null,
  deantialiasing: "smart",
  noise_reduction: "off",
  gradient_fit: "auto",
  circle_detection: true,
  emit_circle_primitives: true,
  mrf_denoise: true,
  accent_recovery: true,
  upscale: "off",
  paint_by_numbers: false,
  debug_xray: false,
  standalone_xml: true,
  remove_background: false,
};

const PRESET_VALUES: Record<StudioPresetId, PresetValues> = {
  auto: BASE_VALUES,
  clipart: {
    ...BASE_VALUES,
    model: "clipart",
    algorithm: "overlap",
    overlap_px: 2,
    tolerance: 18,
    min_area: 5,
    deantialiasing: "smart",
    noise_reduction: "off",
    gradient_fit: "off",
    mrf_denoise: true,
  },
  gradient: {
    ...BASE_VALUES,
    model: "photo",
    algorithm: "overlap",
    overlap_px: 2,
    tolerance: 22,
    min_area: 4,
    deantialiasing: "off",
    noise_reduction: "off",
    gradient_fit: "on",
    mrf_denoise: true,
  },
  photo: {
    ...BASE_VALUES,
    model: "photo",
    algorithm: "overlap",
    overlap_px: 2,
    tolerance: 8,
    min_area: 4,
    deantialiasing: "off",
    noise_reduction: "off",
    gradient_fit: "off",
    mrf_denoise: true,
  },
  line: {
    ...BASE_VALUES,
    model: "drawing",
    algorithm: "overlap",
    overlap_px: 3,
    tolerance: 20,
    min_area: 5,
    deantialiasing: "smart",
    noise_reduction: "off",
    gradient_fit: "off",
    mrf_denoise: true,
  },
};

const SETTINGS_FIELDS: StudioField[] = [
  "model",
  "algorithm",
  "overlap_px",
  "roundness",
  "tolerance",
  "min_area",
  "remove_background",
  "deantialiasing",
  "noise_reduction",
  "mrf_denoise",
  "accent_recovery",
  "upscale",
  "circle_detection",
  "emit_circle_primitives",
  "gradient_fit",
  "max_colors",
  "max_bytes_kb",
  "paint_by_numbers",
  "standalone_xml",
  "debug_xray",
];

export function initialStudioState(preset: StudioPresetId = "auto"): StudioState {
  return { preset, ...PRESET_VALUES[preset], touched: {} };
}

export function countChangedSettings(state: StudioState): number {
  const defaults = initialStudioState(state.preset);
  return SETTINGS_FIELDS.filter((field) => state[field] !== defaults[field]).length;
}

export function setStudioField<K extends StudioField>(
  state: StudioState,
  field: K,
  value: StudioState[K],
): StudioState {
  return {
    ...state,
    [field]: value,
    touched: { ...state.touched, [field]: true },
  };
}

export function clearCustomPalette(state: StudioState): StudioState {
  const touched = { ...state.touched };
  delete touched.custom_palette;
  delete touched.max_colors;
  return { ...state, custom_palette: null, touched };
}

export function withCustomPalette(state: StudioState, colors: string[]): StudioState {
  return {
    ...state,
    custom_palette: colors,
    max_colors: null,
    touched: { ...state.touched, custom_palette: true, max_colors: true },
  };
}

/** Auto lets detection work, so only output and explicitly touched fields are sent. */
const DETECTION_FIELDS: StudioField[] = [
  "model",
  "algorithm",
  "overlap_px",
  "roundness",
  "min_area",
  "tolerance",
  "deantialiasing",
  "noise_reduction",
  "gradient_fit",
];

export function buildEngineConfig(state: StudioState): VectorizeConfig {
  const auto = state.preset === "auto";
  const config: Record<string, unknown> = {};

  for (const field of DETECTION_FIELDS) {
    if (!auto || state.touched[field]) {
      config[field] = state[field];
    }
  }

  if (state.gradient_fit !== "auto" || !auto || state.touched.gradient_fit) {
    config.fit_gradients = state.gradient_fit === "on";
  }

  if (state.max_colors !== null) {
    config.max_colors = state.max_colors;
  }
  if (state.max_bytes_kb !== null) {
    config.target_max_bytes = Math.max(1, Math.round(state.max_bytes_kb * 1024));
  }
  if (state.custom_palette !== null) {
    config.custom_palette = state.custom_palette;
  }

  config.circle_detection = state.circle_detection;
  config.emit_circle_primitives = state.emit_circle_primitives;
  config.mrf_denoise = state.mrf_denoise;
  config.accent_recovery = state.accent_recovery;
  config.remove_background = state.remove_background;
  config.upscale_2x = state.upscale === "2x";
  config.upscale_4x = state.upscale === "4x";
  config.paint_by_numbers = state.paint_by_numbers ? { min_radius: 4 } : null;
  config.debug_xray = state.debug_xray;
  config.standalone_xml = state.standalone_xml;

  return config as VectorizeConfig;
}

export function toAgentPreset(id: StudioPresetId): PresetId {
  switch (id) {
    case "auto":
      return "auto";
    case "clipart":
      return "logo";
    case "gradient":
    case "photo":
      return "photo";
    case "line":
      return "line";
  }
}

export function fromAgentPreset(id: PresetId): StudioPresetId {
  switch (id) {
    case "auto":
      return "auto";
    case "logo":
      return "clipart";
    case "photo":
      return "photo";
    case "line":
      return "line";
  }
}
