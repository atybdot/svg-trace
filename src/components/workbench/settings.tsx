import { cn } from "cn";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { RotateCcwIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { SelectField } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  ALGORITHM_OPTIONS,
  DEANTIALIAS_OPTIONS,
  GRADIENT_OPTIONS,
  MAX_COLOR_OPTIONS,
  MODEL_OPTIONS,
  NOISE_OPTIONS,
  UPSCALE_OPTIONS,
  countChangedSettings,
  initialStudioState,
  setStudioField,
  type StudioState,
} from "@/lib/studio-config";

import { NumberField, RangeField } from "./controls";

interface SettingsDialogProps {
  open: boolean;
  state: StudioState;
  onChange: (next: StudioState) => void;
  onClose: () => void;
}

const SECTIONS = [
  { id: "trace", label: "Trace" },
  { id: "cleanup", label: "Cleanup" },
  { id: "shapes", label: "Shapes and color" },
  { id: "output", label: "Output" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

const MAX_COLOR_FIELD_OPTIONS = [
  { value: "auto", label: "Auto" },
  ...MAX_COLOR_OPTIONS.map((count) => ({ value: String(count), label: String(count) })),
];

function numberOr(value: string, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : fallback;
}

interface SettingsRowProps {
  label: string;
  hint: string;
  modified: boolean;
  toggle?: boolean;
  sub?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

function SettingsRow({
  label,
  hint,
  modified,
  toggle = false,
  sub = false,
  disabled = false,
  children,
}: SettingsRowProps) {
  return (
    <div
      className={cn(
        "setting-row",
        toggle && "setting-row-toggle",
        sub && "setting-row-sub",
        disabled && "setting-row-disabled",
      )}
      aria-disabled={disabled || undefined}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 shrink-0 rounded-full bg-primary transition-opacity duration-150 ease-out-strong",
              modified ? "opacity-100" : "opacity-0",
            )}
          />
          {modified ? <span className="sr-only">Changed from default</span> : null}
        </div>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">{hint}</p>
      </div>
      <div className="flex min-w-0 items-center justify-end">{children}</div>
    </div>
  );
}

export function SettingsDialog({ open, state, onChange, onClose }: SettingsDialogProps) {
  const defaults = useMemo(() => initialStudioState(state.preset), [state.preset]);
  const changed = countChangedSettings(state);
  const canReset = changed > 0 || state.custom_palette !== null;

  const [active, setActive] = useState<SectionId>("trace");
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    trace: null,
    cleanup: null,
    shapes: null,
    output: null,
  });

  const syncActive = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) {
      return;
    }
    const threshold = scroller.scrollTop + 72;
    let current: SectionId = SECTIONS[0].id;
    for (const section of SECTIONS) {
      const node = sectionRefs.current[section.id];
      if (node && node.offsetTop <= threshold) {
        current = section.id;
      }
    }
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) {
      current = SECTIONS[SECTIONS.length - 1].id;
    }
    setActive(current);
  }, []);

  const jumpTo = (id: SectionId) => {
    const scroller = scrollRef.current;
    const section = sectionRefs.current[id];
    if (!scroller || !section) {
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({
      top: Math.max(0, section.offsetTop - 8),
      behavior: reduceMotion ? "auto" : "smooth",
    });
    setActive(id);
  };

  const setRef = (id: SectionId) => (node: HTMLElement | null) => {
    sectionRefs.current[id] = node;
  };

  const reset = () => {
    onChange(initialStudioState(state.preset));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Trace settings"
      size="settings"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={reset} disabled={!canReset}>
            <RotateCcwIcon className="size-4" />
            Reset to defaults
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {changed > 0 ? `${changed} changed` : "Defaults"}
          </span>
          <span className="min-w-0 flex-1" />
          <Button size="sm" className="ms-auto" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      <div className="settings-layout">
        <nav aria-label="Settings sections" className="settings-nav">
          {SECTIONS.map((section) => (
            <Button
              key={section.id}
              variant={active === section.id ? "secondary" : "ghost"}
              size="sm"
              className="w-full justify-start"
              aria-current={active === section.id ? "true" : undefined}
              onClick={() => jumpTo(section.id)}
            >
              {section.label}
            </Button>
          ))}
        </nav>

        <div
          ref={scrollRef}
          className="settings-scroll scroll-thin"
          data-lenis-prevent
          onScroll={syncActive}
        >
          <section
            ref={setRef("trace")}
            className="settings-section"
            aria-labelledby="settings-trace-heading"
          >
            <h2 id="settings-trace-heading" className="settings-section-title">
              Trace
            </h2>

            <SettingsRow
              label="Model"
              hint="Tunes the tracer for the kind of image."
              modified={state.model !== defaults.model}
            >
              <SelectField
                ariaLabel="Model"
                value={state.model}
                options={MODEL_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(setStudioField(state, "model", value as StudioState["model"]));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Algorithm"
              hint="How shapes are layered in the output."
              modified={state.algorithm !== defaults.algorithm}
            >
              <SelectField
                ariaLabel="Algorithm"
                value={state.algorithm}
                options={ALGORITHM_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(setStudioField(state, "algorithm", value as StudioState["algorithm"]));
                }}
              />
            </SettingsRow>

            <SettingsRow
              disabled={state.algorithm !== "overlap"}
              label="Overlap"
              hint="Extends each shape under its neighbors to hide hairline gaps."
              modified={state.overlap_px !== defaults.overlap_px}
            >
              <RangeField
                label="Overlap"
                value={state.overlap_px}
                min={1}
                max={5}
                disabled={state.algorithm !== "overlap"}
                format={(value) => `${value} px`}
                onChange={(value) => {
                  onChange(setStudioField(state, "overlap_px", value));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Roundness"
              hint="Higher values turn corners into curves."
              modified={state.roundness !== defaults.roundness}
            >
              <RangeField
                label="Roundness"
                value={state.roundness}
                min={0}
                max={5}
                onChange={(value) => {
                  onChange(setStudioField(state, "roundness", value));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Color tolerance"
              hint="Colors within this distance merge into one."
              modified={state.tolerance !== defaults.tolerance}
            >
              <RangeField
                label="Color tolerance"
                value={state.tolerance}
                min={0}
                max={100}
                format={(value) => `${value}%`}
                onChange={(value) => {
                  onChange(setStudioField(state, "tolerance", value));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Min area"
              hint="Shapes smaller than this are dropped."
              modified={state.min_area !== defaults.min_area}
            >
              <NumberField
                label="Min area"
                unit="px²"
                value={String(state.min_area)}
                step={0.1}
                onChange={(value) => {
                  onChange(setStudioField(state, "min_area", numberOr(value, state.min_area)));
                }}
              />
            </SettingsRow>
          </section>

          <section
            ref={setRef("cleanup")}
            className="settings-section"
            aria-labelledby="settings-cleanup-heading"
          >
            <h2 id="settings-cleanup-heading" className="settings-section-title">
              Cleanup
            </h2>

            <SettingsRow
              toggle
              label="Remove background"
              hint="Makes the background transparent."
              modified={state.remove_background !== defaults.remove_background}
            >
              <Switch
                aria-label="Remove background"
                checked={state.remove_background}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "remove_background", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="De-antialias"
              hint="Strips soft edge pixels before tracing."
              modified={state.deantialiasing !== defaults.deantialiasing}
            >
              <SelectField
                ariaLabel="De-antialias"
                value={state.deantialiasing}
                options={DEANTIALIAS_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(
                    setStudioField(state, "deantialiasing", value as StudioState["deantialiasing"]),
                  );
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Denoise"
              hint="Cleans speckle from the source image."
              modified={state.noise_reduction !== defaults.noise_reduction}
            >
              <SelectField
                ariaLabel="Denoise"
                value={state.noise_reduction}
                options={NOISE_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(
                    setStudioField(
                      state,
                      "noise_reduction",
                      value as StudioState["noise_reduction"],
                    ),
                  );
                }}
              />
            </SettingsRow>

            <SettingsRow
              toggle
              label="MRF edge cleanup"
              hint="Smooths jagged region borders."
              modified={state.mrf_denoise !== defaults.mrf_denoise}
            >
              <Switch
                aria-label="MRF edge cleanup"
                checked={state.mrf_denoise}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "mrf_denoise", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              toggle
              label="Accent recovery"
              hint="Restores small, high-contrast details."
              modified={state.accent_recovery !== defaults.accent_recovery}
            >
              <Switch
                aria-label="Accent recovery"
                checked={state.accent_recovery}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "accent_recovery", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Upscale"
              hint="Enlarges the source before tracing."
              modified={state.upscale !== defaults.upscale}
            >
              <SelectField
                ariaLabel="Upscale"
                value={state.upscale}
                options={UPSCALE_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(setStudioField(state, "upscale", value as StudioState["upscale"]));
                }}
              />
            </SettingsRow>
          </section>

          <section
            ref={setRef("shapes")}
            className="settings-section"
            aria-labelledby="settings-shapes-heading"
          >
            <h2 id="settings-shapes-heading" className="settings-section-title">
              Shapes and color
            </h2>

            <SettingsRow
              toggle
              label="Circle detection"
              hint="Finds round shapes and fits true circles."
              modified={state.circle_detection !== defaults.circle_detection}
            >
              <Switch
                aria-label="Circle detection"
                checked={state.circle_detection}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "circle_detection", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              toggle
              sub
              disabled={!state.circle_detection}
              label="Emit circle elements"
              hint="Writes <circle> instead of paths."
              modified={state.emit_circle_primitives !== defaults.emit_circle_primitives}
            >
              <Switch
                aria-label="Emit circle elements"
                checked={state.emit_circle_primitives}
                disabled={!state.circle_detection}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "emit_circle_primitives", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Gradients"
              hint="Detects smooth color ramps."
              modified={state.gradient_fit !== defaults.gradient_fit}
            >
              <SelectField
                ariaLabel="Gradients"
                value={state.gradient_fit}
                options={GRADIENT_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(
                    setStudioField(state, "gradient_fit", value as StudioState["gradient_fit"]),
                  );
                }}
              />
            </SettingsRow>

            <SettingsRow
              label="Color cap"
              hint="Limits the palette size."
              modified={state.max_colors !== defaults.max_colors}
            >
              <SelectField
                ariaLabel="Color cap"
                value={state.max_colors === null ? "auto" : String(state.max_colors)}
                options={MAX_COLOR_FIELD_OPTIONS}
                className="w-full"
                onChange={(value) => {
                  onChange(
                    setStudioField(state, "max_colors", value === "auto" ? null : Number(value)),
                  );
                }}
              />
            </SettingsRow>
          </section>

          <section
            ref={setRef("output")}
            className="settings-section"
            aria-labelledby="settings-output-heading"
          >
            <h2 id="settings-output-heading" className="settings-section-title">
              Output
            </h2>

            <SettingsRow
              label="Max size"
              hint="Simplifies until the SVG fits."
              modified={state.max_bytes_kb !== defaults.max_bytes_kb}
            >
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
            </SettingsRow>

            <SettingsRow
              toggle
              label="Paint by numbers"
              hint="Numbers each region for coloring."
              modified={state.paint_by_numbers !== defaults.paint_by_numbers}
            >
              <Switch
                aria-label="Paint by numbers"
                checked={state.paint_by_numbers}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "paint_by_numbers", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              toggle
              label="Standalone XML"
              hint="Adds the XML declaration so the file opens on its own."
              modified={state.standalone_xml !== defaults.standalone_xml}
            >
              <Switch
                aria-label="Standalone XML"
                checked={state.standalone_xml}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "standalone_xml", checked));
                }}
              />
            </SettingsRow>

            <SettingsRow
              toggle
              label="X-ray overlay"
              hint="Shows trace outlines over the source."
              modified={state.debug_xray !== defaults.debug_xray}
            >
              <Switch
                aria-label="X-ray overlay"
                checked={state.debug_xray}
                onCheckedChange={(checked) => {
                  onChange(setStudioField(state, "debug_xray", checked));
                }}
              />
            </SettingsRow>
          </section>
        </div>
      </div>
    </Modal>
  );
}
