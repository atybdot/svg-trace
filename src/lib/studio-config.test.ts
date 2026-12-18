import { describe, expect, it } from "vite-plus/test";

import {
  buildEngineConfig,
  clearCustomPalette,
  initialStudioState,
  setStudioField,
  withCustomPalette,
} from "./studio-config";

describe("studio config", () => {
  it("keeps Auto free of detection overrides", () => {
    const config = buildEngineConfig(initialStudioState("auto"));

    expect(config.model).toBeUndefined();
    expect(config.algorithm).toBeUndefined();
    expect(config.min_area).toBeUndefined();
    expect(config.roundness).toBeUndefined();
    expect(config.max_colors).toBeUndefined();
    expect(config.standalone_xml).toBe(true);
    expect(config.circle_detection).toBe(true);
    expect(config.emit_circle_primitives).toBe(true);
    expect(config.mrf_denoise).toBe(true);
    expect(config.accent_recovery).toBe(true);
    expect(config.remove_background).toBe(false);
  });

  it("sends a detection field once Auto is touched", () => {
    const state = setStudioField(initialStudioState("auto"), "tolerance", 12);
    const config = buildEngineConfig(state);

    expect(config.tolerance).toBe(12);
    expect(config.model).toBeUndefined();
  });

  it("matches the Clipart preset", () => {
    const config = buildEngineConfig(initialStudioState("clipart"));

    expect(config.model).toBe("clipart");
    expect(config.algorithm).toBe("overlap");
    expect(config.overlap_px).toBe(2);
    expect(config.tolerance).toBe(18);
    expect(config.min_area).toBe(5);
    expect(config.deantialiasing).toBe("smart");
    expect(config.noise_reduction).toBe("off");
    expect(config.gradient_fit).toBe("off");
    expect(config.mrf_denoise).toBe(true);
  });

  it("matches the Gradient preset", () => {
    const config = buildEngineConfig(initialStudioState("gradient"));

    expect(config.model).toBe("photo");
    expect(config.tolerance).toBe(22);
    expect(config.min_area).toBe(4);
    expect(config.deantialiasing).toBe("off");
    expect(config.gradient_fit).toBe("on");
    expect(config.fit_gradients).toBe(true);
    expect(config.mrf_denoise).toBe(true);
  });

  it("matches the Photo preset", () => {
    const config = buildEngineConfig(initialStudioState("photo"));

    expect(config.model).toBe("photo");
    expect(config.tolerance).toBe(8);
    expect(config.min_area).toBe(4);
    expect(config.deantialiasing).toBe("off");
    expect(config.gradient_fit).toBe("off");
  });

  it("matches the Line preset", () => {
    const config = buildEngineConfig(initialStudioState("line"));

    expect(config.model).toBe("drawing");
    expect(config.overlap_px).toBe(3);
    expect(config.tolerance).toBe(20);
    expect(config.min_area).toBe(5);
    expect(config.deantialiasing).toBe("smart");
    expect(config.gradient_fit).toBe("off");
  });

  it("passes a chosen palette and clears it again", () => {
    const palette = ["#111111", "#f2f2ef"];
    const chosen = withCustomPalette(initialStudioState("auto"), palette);
    const config = buildEngineConfig(chosen);

    expect(config.custom_palette).toEqual(palette);
    expect(config.max_colors).toBeUndefined();

    const cleared = buildEngineConfig(clearCustomPalette(chosen));
    expect(cleared.custom_palette).toBeUndefined();
  });

  it("converts the max size in kilobytes to bytes", () => {
    const state = setStudioField(initialStudioState("auto"), "max_bytes_kb", 40);
    expect(buildEngineConfig(state).target_max_bytes).toBe(40 * 1024);
  });
});
