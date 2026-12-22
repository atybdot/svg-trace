import {
  setupGlimmAstro,
  type AstroNavigate,
  type AstroSweepApi,
  type SweepOptions,
} from "glimm-adapters/astro";

export type { SweepOptions };

let api: AstroSweepApi | null = null;

const DEFAULTS: SweepOptions = {
  palette: "ember",
  easing: "ease",
  sweepMs: 1500,
  outroMs: 320,
  midpoint: 0.56,
  waveAmount: 0,
  rippleAmount: 0.5,
  waveSpeed: 0.6,
  swellAmount: 0.45,
  brightness: 0.95,
};

const THEME_SWEEP: SweepOptions = {
  palette: "ember",
  easing: "ease",
  sweepMs: 1250,
  outroMs: 380,
  midpoint: 0.52,
  peakAlpha: 0.92,
  waveAmount: 0,
  rippleAmount: 0.3,
  waveSpeed: 0.4,
  swellAmount: 0.35,
};

export function mountGlimm(canvas: HTMLCanvasElement, navigate: AstroNavigate): AstroSweepApi {
  const instance = setupGlimmAstro({
    canvas,
    navigate,
    mode: "reveal",
    defaults: DEFAULTS,
  });
  api = instance;
  return instance;
}

export function sweepGlimm(commit: () => void | Promise<void> = () => {}, options?: SweepOptions) {
  if (!api) {
    void commit();
    return null;
  }
  return api.sweep(commit, options);
}

export function sweepTheme(theme: "light" | "dark", commit: () => void | Promise<void>) {
  return sweepGlimm(commit, {
    ...THEME_SWEEP,
    brightness: theme === "dark" ? 0.86 : 0.98,
  });
}
