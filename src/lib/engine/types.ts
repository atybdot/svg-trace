export type Model = "clipart" | "photo" | "sketch" | "drawing";

export type Algorithm =
  | "overlap"
  | "merge"
  | "no_overlap"
  | "single"
  | "stroked_single"
  | "border"
  | "contour"
  | "centerline";

export type DeAntialiasing = "off" | "min" | "low" | "mid" | "high" | "max" | "smart";

export type NoiseReduction = "off" | "low" | "high";

export type GradientFit = "auto" | "on" | "off";

export type SortMode =
  | "by_brightness_asc"
  | "by_brightness_desc"
  | "by_area_desc"
  | "by_area_asc"
  | "by_color_asc"
  | "by_color_desc";

export interface ColorGroup {
  /** Hex string such as `#1d3fbf`. The engine serialises `Rgb8` this way. */
  fill: string;
  area_pct: number;
  pixel_count: number;
  enabled: boolean;
}
export interface VectorizeConfig {
  /** Partial view of the engine config. The Rust struct fills in defaults. */
  model?: Model;
  algorithm?: Algorithm;
  overlap_px?: number;
  roundness?: number;
  min_area?: number;
  tolerance?: number;
  max_colors?: number | null;
  /** Hex colors, for example `["#ffffff", "#111111"]`. */
  custom_palette?: string[] | null;
  deantialiasing?: DeAntialiasing;
  noise_reduction?: NoiseReduction;
  upscale_2x?: boolean;
  upscale_4x?: boolean;
  blur_filter?: number;
  step_filter?: number;
  circle_detection?: boolean;
  alpha_threshold?: number;
  crop?: { x: number; y: number; w: number; h: number } | null;
  replace_transparency?: string | null;
  chroma_key?: [string, number] | null;
  drawing_thresholds?: {
    black: [number, number] | null;
    white: [number, number] | null;
  } | null;
  remove_background?: boolean;
  background_color?: string | null;
  background_threshold?: number;
  fit_gradients?: boolean;
  gradient_fit?: GradientFit;
  accent_recovery?: boolean;
  mrf_denoise?: boolean;
  sort?: SortMode;
  curve_error_tol?: number | null;
  emit_circle_primitives?: boolean;
  centerline_min_spur?: number;
  target_max_bytes?: number | null;
  paint_by_numbers?: { min_radius: number } | null;
  debug_xray?: boolean;
  standalone_xml?: boolean;
  output_size?: { width: number; height: number; unit: string } | null;
}

export interface VectorPath {
  id: string;
  d: string;
  segment_count: number;
}

export interface VectorLayer {
  id: string;
  fill: string | null;
  stroke: string | null;
  stroke_width_10x: number | null;
  fill_rule: string;
  paths: VectorPath[];
}

export interface VectorDocument {
  width: number;
  height: number;
  viewbox: string;
  layers: VectorLayer[];
  svg: string;
}

export interface EngineTimings {
  preprocess_ms: number;
  quantize_ms: number;
  topology_ms: number;
  vectorize_ms: number;
  total_ms: number;
}

export interface VectorizeResult {
  document: VectorDocument;
  colors: ColorGroup[];
  paint_by_numbers_labels: unknown[];
  detected_category: string | null;
  timings: EngineTimings;
}

export type EngineRequest =
  | {
      id: number;
      op: "warm";
    }
  | {
      id: number;
      op: "vectorize";
      bytes: ArrayBuffer;
      config: VectorizeConfig;
    }
  | {
      id: number;
      op: "palettes";
      bytes: ArrayBuffer;
      counts: number[];
    };

export type EngineResponse =
  | {
      id: number;
      op: "vectorize";
      ok: true;
      result: VectorizeResult;
      elapsedMs: number;
      threads: number;
    }
  | {
      id: number;
      op: "palettes";
      ok: true;
      palettes: string[][];
      elapsedMs: number;
      threads: number;
    }
  | {
      id: number;
      op: "vectorize" | "palettes";
      ok: false;
      error: string;
      elapsedMs: number;
      threads: number;
    };
