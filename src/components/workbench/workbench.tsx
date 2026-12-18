import { cn } from "cn";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ImagePlusIcon, LoaderSpinnerIcon, UndoIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { CodeDialog } from "@/components/workbench/code-dialog";
import { StudioHeader } from "@/components/workbench/header";
import { Inspector } from "@/components/workbench/inspector";
import { PresetTabs } from "@/components/workbench/preset-tabs";
import { SettingsForm } from "@/components/workbench/settings";
import { Viewer } from "@/components/workbench/viewer";
import { useVectorizer, type RunOutcome } from "@/hooks/use-vectorizer";
import {
  createWindowApi,
  createWorkbenchTools,
  type AgentResult,
  type AgentSettings,
  type AgentState,
} from "@/lib/agent/tools";
import { registerWorkbenchTools } from "@/lib/agent/webmcp";
import { downloadSvg, type PreparedImage } from "@/lib/image";
import { DETAIL_STEPS } from "@/lib/presets";
import {
  buildEngineConfig,
  clearCustomPalette,
  fromAgentPreset,
  initialStudioState,
  setStudioField,
  toAgentPreset,
  withCustomPalette,
  type StudioPresetId,
  type StudioState,
} from "@/lib/studio-config";

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/bmp";
const INLINE_SVG_LIMIT = 250_000;

type RunSuccess = Extract<RunOutcome, { ok: true }>;

function imageSummary(image: PreparedImage) {
  return {
    name: image.name,
    width: image.width,
    height: image.height,
    source_width: image.sourceWidth,
    source_height: image.sourceHeight,
    scaled: image.scaled,
  };
}

function nearestDetail(minArea: number) {
  let best = 0;
  for (let index = 0; index < DETAIL_STEPS.length; index += 1) {
    if (Math.abs(DETAIL_STEPS[index] - minArea) < Math.abs(DETAIL_STEPS[best] - minArea)) {
      best = index;
    }
  }
  return best;
}

function settingsSummary(state: StudioState): Required<AgentSettings> {
  return {
    preset: toAgentPreset(state.preset),
    colors: state.max_colors ?? 16,
    detail: nearestDetail(state.min_area),
    smoothing: Math.min(5, Math.max(0, Math.round(state.roundness))),
    remove_background: state.remove_background,
  };
}

function agentToStudio(settings: AgentSettings, current: StudioState): StudioState {
  const mapped = settings.preset ? fromAgentPreset(settings.preset) : current.preset;
  let next = settings.preset && mapped !== current.preset ? initialStudioState(mapped) : current;

  if (settings.colors !== undefined) {
    next = setStudioField(next, "max_colors", settings.colors);
  }
  if (settings.detail !== undefined) {
    next = setStudioField(next, "min_area", DETAIL_STEPS[settings.detail]);
  }
  if (settings.smoothing !== undefined) {
    next = setStudioField(next, "roundness", settings.smoothing);
  }
  if (settings.remove_background !== undefined) {
    next = setStudioField(next, "remove_background", settings.remove_background);
  }

  return next;
}

function summarize(outcome: RunSuccess, image: PreparedImage, state: StudioState): AgentResult {
  const svg = outcome.result.document.svg;
  const base: AgentResult = {
    ok: true,
    image: imageSummary(image),
    settings: settingsSummary(state),
    result: {
      colors: outcome.result.colors.map((color) => color.fill),
      detected_category: outcome.result.detected_category,
      elapsed_ms: Math.round(outcome.elapsedMs),
      svg_bytes: svg.length,
      svg_url: outcome.svgUrl,
      paths: (svg.match(/<path/g) ?? []).length,
      threads: outcome.threads,
    },
  };

  if (svg.length <= INLINE_SVG_LIMIT) {
    return { ...base, svg };
  }

  return {
    ...base,
    note: `The SVG is ${Math.round(svg.length / 1024)} KB. Call get_svg for the full markup.`,
  };
}

function fileNameFor(url: URL, type: string): string {
  const last = url.pathname.split("/").filter(Boolean).pop() ?? "";
  const decoded = last ? decodeURIComponent(last) : "";
  if (decoded.includes(".")) {
    return decoded;
  }
  const extension = type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
  return `image.${extension}`;
}

export function Workbench() {
  const {
    image,
    result,
    svgUrl,
    status,
    error,
    lastMs,
    threads,
    lastConfigKey,
    activeConfigKey,
    load,
    run,
    suggestPalettes,
    clear,
  } = useVectorizer();

  const [config, setConfig] = useState<StudioState>(() => initialStudioState("auto"));
  const [dragging, setDragging] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [suggested, setSuggested] = useState<string[][] | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [historyDepth, setHistoryDepth] = useState(0);

  const configRef = useRef(config);
  const historyRef = useRef<StudioState[]>([]);
  const failedKeyRef = useRef<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const copiedTimer = useRef<number | null>(null);
  const loadToken = useRef(0);
  const suggestToken = useRef(0);
  const live = useRef({ image, result, svgUrl, status, lastMs, threads, config });

  useEffect(() => {
    live.current = { image, result, svgUrl, status, lastMs, threads, config };
    configRef.current = config;
  }, [image, result, svgUrl, status, lastMs, threads, config]);

  const changeConfig = useCallback((updater: (current: StudioState) => StudioState) => {
    const previous = configRef.current;
    const next = updater(previous);
    if (next === previous) {
      return;
    }
    configRef.current = next;
    historyRef.current = [...historyRef.current.slice(-49), previous];
    setHistoryDepth(historyRef.current.length);
    setConfig(next);
  }, []);

  const undo = useCallback(() => {
    const previous = historyRef.current.pop();
    if (!previous) {
      return;
    }
    setHistoryDepth(historyRef.current.length);
    configRef.current = previous;
    setConfig(previous);
  }, []);

  const engineConfig = useMemo(() => buildEngineConfig(config), [config]);
  const configKey = useMemo(() => JSON.stringify(engineConfig), [engineConfig]);
  const running = status === "running";
  const canRun = Boolean(image) && !running && !preparing;

  const label = preparing
    ? "Loading"
    : running
      ? "Tracing"
      : result
        ? "Trace again"
        : "Trace to SVG";

  const statusPlain = preparing ? "Loading image" : running ? "Tracing" : "";

  // Auto-apply: settings changes retrace after a short idle, latest config wins.
  useEffect(() => {
    if (!image || preparing) {
      return;
    }
    if (
      lastConfigKey === configKey ||
      activeConfigKey === configKey ||
      failedKeyRef.current === configKey
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void run(engineConfig).then((outcome) => {
        if (outcome.ok) {
          failedKeyRef.current = null;
        } else if (outcome.error !== "Cancelled") {
          failedKeyRef.current = configKey;
        }
      });
    }, 280);

    return () => window.clearTimeout(timer);
  }, [image, preparing, lastConfigKey, activeConfigKey, configKey, engineConfig, run]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.key.toLowerCase() !== "z") {
        return;
      }
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.isContentEditable)
      ) {
        return;
      }
      if (historyRef.current.length === 0) {
        return;
      }
      event.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo]);

  useEffect(() => {
    const prevent = (event: DragEvent) => event.preventDefault();
    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => {
      window.removeEventListener("dragover", prevent);
      window.removeEventListener("drop", prevent);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copiedTimer.current) {
        window.clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  const accept = useCallback(
    async (file: File) => {
      const token = loadToken.current + 1;
      loadToken.current = token;
      suggestToken.current += 1;
      setDragging(false);
      setPreparing(true);
      setSuggested(null);

      const next = clearCustomPalette(live.current.config);
      setConfig(next);

      try {
        await load(file);
        if (token !== loadToken.current) {
          return;
        }
        setPreparing(false);
        await run(buildEngineConfig(next));
      } catch (cause) {
        if (token === loadToken.current) {
          const message = cause instanceof Error ? cause.message : "That image could not be loaded";
          toast.error(message);
        }
      } finally {
        if (token === loadToken.current) {
          setPreparing(false);
        }
      }
    },
    [load, run],
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const data = event.clipboardData;
      if (!data) {
        return;
      }

      let file: File | null = null;
      for (const item of Array.from(data.items ?? [])) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const candidate = item.getAsFile();
          if (candidate) {
            file = candidate;
            break;
          }
        }
      }

      if (!file) {
        file =
          Array.from(data.files ?? []).find((candidate) => candidate.type.startsWith("image/")) ??
          null;
      }

      if (file) {
        event.preventDefault();
        void accept(file);
        return;
      }

      const html = data.getData("text/html");
      const src = html?.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
      if (src && /^(data:image\/|blob:|https?:)/i.test(src)) {
        event.preventDefault();
        void (async () => {
          try {
            const response = await fetch(src, { mode: "cors", credentials: "omit" });
            if (!response.ok) {
              throw new Error("Paste failed");
            }
            const blob = await response.blob();
            if (!blob.type.startsWith("image/")) {
              throw new Error("Paste failed");
            }
            const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "png";
            await accept(new File([blob], `pasted-image.${extension}`, { type: blob.type }));
          } catch {
            toast.error("Could not read the pasted image. Copy the image itself and try again.");
          }
        })();
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [accept]);

  const handleRun = useCallback(() => {
    if (!canRun) {
      return;
    }
    void run(engineConfig);
  }, [canRun, run, engineConfig]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        handleRun();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRun]);

  const choose = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const onPreset = useCallback(
    (preset: StudioPresetId) => {
      changeConfig(() => initialStudioState(preset));
    },
    [changeConfig],
  );

  const onCopy = useCallback(async () => {
    if (!result) {
      return;
    }
    try {
      await navigator.clipboard.writeText(result.document.svg);
      setCopied(true);
      toast.success("SVG copied");
      if (copiedTimer.current) {
        window.clearTimeout(copiedTimer.current);
      }
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard is blocked. Download the file instead.");
    }
  }, [result]);

  const onDownload = useCallback(() => {
    if (!result) {
      return;
    }
    downloadSvg(result.document.svg, image?.name ?? "vector");
  }, [result, image]);

  const onSuggest = useCallback(async () => {
    if (!live.current.image || suggesting) {
      return;
    }
    const token = suggestToken.current + 1;
    suggestToken.current = token;
    setSuggesting(true);
    try {
      const palettes = await suggestPalettes([4, 8, 12, 16]);
      if (token === suggestToken.current) {
        setSuggested(palettes.filter((palette) => palette.length > 0));
      }
    } catch (cause) {
      if (token === suggestToken.current) {
        toast.error(cause instanceof Error ? cause.message : "Could not sample the image");
      }
    } finally {
      if (token === suggestToken.current) {
        setSuggesting(false);
      }
    }
  }, [suggestPalettes, suggesting]);

  const onUsePalette = useCallback(
    (colors: string[]) => {
      changeConfig((current) => withCustomPalette(current, colors));
    },
    [changeConfig],
  );

  const onClearPalette = useCallback(() => {
    changeConfig((current) => clearCustomPalette(current));
  }, [changeConfig]);

  const onStartOver = useCallback(() => {
    loadToken.current += 1;
    suggestToken.current += 1;
    clear();
    historyRef.current = [];
    setHistoryDepth(0);
    setConfig((current) => clearCustomPalette(current));
    setSuggested(null);
    setSuggesting(false);
    setPreparing(false);
  }, [clear]);

  const describeState = useCallback((): AgentState => {
    const current = live.current;
    return {
      has_image: Boolean(current.image),
      status: current.status,
      image: current.image ? imageSummary(current.image) : null,
      settings: settingsSummary(current.config),
      result: current.result
        ? {
            colors: current.result.colors.length,
            bytes: current.result.document.svg.length,
            elapsed_ms: Math.round(current.lastMs ?? 0),
            svg_url: current.svgUrl,
            detected_category: current.result.detected_category,
            threads: current.threads,
          }
        : null,
      threads: current.threads,
      cross_origin_isolated: window.crossOriginIsolated,
    };
  }, []);

  const readSvg = useCallback(() => {
    const current = live.current;
    if (!current.result) {
      return null;
    }
    return {
      name: `${(current.image?.name ?? "vector").replace(/\.[^.]+$/, "")}.svg`,
      bytes: current.result.document.svg.length,
      svg: current.result.document.svg,
    };
  }, []);

  const vectorizeUrl = useCallback(
    async (imageUrl: string, settings: AgentSettings) => {
      if (live.current.status === "running") {
        throw new Error("A run is already in progress. Call get_state, then try again.");
      }

      let url: URL;
      try {
        url = new URL(imageUrl, window.location.href);
      } catch {
        throw new Error("image_url is not a valid URL.");
      }

      if (!["http:", "https:", "data:", "blob:"].includes(url.protocol)) {
        throw new Error("image_url must use http, https, data, or blob.");
      }

      let response: Response;
      try {
        response = await fetch(url, { mode: "cors", credentials: "omit" });
      } catch {
        throw new Error("Could not fetch the image. The URL must allow CORS, or pass a data: URL.");
      }

      if (!response.ok) {
        throw new Error(`Image fetch failed with HTTP ${response.status}.`);
      }

      const blob = await response.blob();
      const type = (blob.type || response.headers.get("content-type") || "").split(";")[0].trim();

      if (!type.startsWith("image/")) {
        throw new Error("The URL did not return an image.");
      }

      const next = agentToStudio(settings, live.current.config);
      setConfig(next);
      suggestToken.current += 1;
      setSuggested(null);

      const prepared = await load(new File([blob], fileNameFor(url, type), { type }));
      const outcome = await run(buildEngineConfig(next));

      if (!outcome.ok) {
        throw new Error(outcome.error);
      }

      live.current = {
        ...live.current,
        image: prepared,
        result: outcome.result,
        svgUrl: outcome.svgUrl,
        status: "done",
        lastMs: outcome.elapsedMs,
        threads: outcome.threads,
        config: next,
      };

      return summarize(outcome, prepared, next);
    },
    [load, run],
  );

  const revectorize = useCallback(
    async (settings: AgentSettings) => {
      const current = live.current;
      if (!current.image) {
        throw new Error("No image loaded. Call vectorize_image first.");
      }
      if (current.status === "running") {
        throw new Error("A run is already in progress. Call get_state, then try again.");
      }

      const next = agentToStudio(settings, current.config);
      setConfig(next);

      const outcome = await run(buildEngineConfig(next));
      if (!outcome.ok) {
        throw new Error(outcome.error);
      }

      live.current = {
        ...live.current,
        image: current.image,
        result: outcome.result,
        svgUrl: outcome.svgUrl,
        status: "done",
        lastMs: outcome.elapsedMs,
        threads: outcome.threads,
        config: next,
      };

      return summarize(outcome, current.image, next);
    },
    [run],
  );

  useEffect(() => {
    const tools = createWorkbenchTools({
      vectorize: vectorizeUrl,
      revectorize,
      state: describeState,
      svg: readSvg,
      clear: onStartOver,
    });

    const unregister = registerWorkbenchTools(tools);
    window.webstorizer = createWindowApi(tools);

    return () => {
      unregister();
      delete window.webstorizer;
    };
  }, [describeState, onStartOver, readSvg, revectorize, vectorizeUrl]);

  const quickControls = [
    {
      label: "Overlap",
      field: "overlap_px" as const,
      value: config.overlap_px,
      min: 1,
      max: 5,
      format: (value: number) => `${value} px`,
    },
    {
      label: "Roundness",
      field: "roundness" as const,
      value: config.roundness,
      min: 0,
      max: 5,
      format: (value: number) => String(value),
    },
    {
      label: "Tolerance",
      field: "tolerance" as const,
      value: config.tolerance,
      min: 0,
      max: 100,
      format: (value: number) => `${value}%`,
    },
  ];

  return (
    <>
      <input
        ref={inputRef}
        id="studio-file"
        type="file"
        accept={ACCEPT}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void accept(file);
          }
        }}
      />

      <div className="studio-shell" id="studio">
        <StudioHeader
          hasImage={Boolean(image)}
          hasResult={Boolean(result)}
          preparing={preparing}
          running={running}
          copied={copied}
          onOpen={choose}
          onCopy={onCopy}
          onStartOver={onStartOver}
          onDownload={onDownload}
        />

        <main className="studio-main">
          <div
            className="studio-workspace"
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setDragging(false);
              }
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files[0];
              if (file) {
                void accept(file);
              }
            }}
          >
            <p className="sr-only" role="status" aria-live="polite">
              {statusPlain}
            </p>

            <section className="surface ribbon" aria-label="Controls">
              <div className="ribbon-presets scroll-thin">
                <PresetTabs value={config.preset} onChange={onPreset} />
              </div>

              <div className="ribbon-quick hidden xl:flex">
                {quickControls.map((control) => (
                  <div key={control.field} className="w-36">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-2xs font-medium text-foreground">{control.label}</span>
                      <span className="font-mono text-2xs text-muted-foreground tabular-nums">
                        {control.format(control.value)}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Slider
                        ariaLabel={control.label}
                        value={[control.value]}
                        min={control.min}
                        max={control.max}
                        step={1}
                        onValueChange={(next) => {
                          const value = Array.isArray(next) ? next[0] : next;
                          changeConfig((current) => setStudioField(current, control.field, value));
                        }}
                        className="w-full"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="ribbon-actions">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={undo}
                  disabled={historyDepth === 0}
                  aria-label="Undo last setting change"
                  title="Undo (Ctrl+Z)"
                >
                  <UndoIcon />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open settings"
                  title="All settings"
                >
                  Settings
                </Button>
                <Button size="sm" className="w-32" onClick={handleRun} disabled={!canRun}>
                  {running || preparing ? <LoaderSpinnerIcon /> : null}
                  {label}
                </Button>
              </div>
            </section>

            {image ? (
              <Viewer
                key={image.url}
                image={image}
                result={result}
                svgUrl={svgUrl}
                status={status}
              />
            ) : (
              <section className="surface stage" aria-label="Preview">
                <div className="stage-art">
                  <label
                    htmlFor="studio-file"
                    className={cn(
                      "flex w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-box border border-dashed px-6 py-12 text-center transition-colors duration-200 ease-out-strong",
                      dragging
                        ? "border-foreground/40 bg-foreground/5"
                        : "border-muted-foreground/30 hover:border-foreground/25",
                    )}
                  >
                    <span className="grid size-12 place-items-center rounded-full bg-tray text-muted-foreground">
                      <ImagePlusIcon />
                    </span>
                    <span className="mt-4 text-3xl leading-none font-semibold tracking-tight">
                      Drop an image
                    </span>
                    <span className="mt-2 text-sm text-muted-foreground">
                      PNG, JPEG, WebP · paste or drop
                    </span>
                    <span className="mt-5 inline-flex h-9 items-center rounded-ctl bg-primary px-4 text-sm font-medium text-primary-foreground">
                      Choose image
                    </span>
                  </label>
                </div>
              </section>
            )}

            <Inspector
              image={image}
              result={result}
              status={status}
              lastMs={lastMs}
              threads={threads}
              suggested={suggested}
              suggesting={suggesting}
              customPalette={config.custom_palette}
              onSuggest={onSuggest}
              onUsePalette={onUsePalette}
              onClearPalette={onClearPalette}
              onOpenCode={() => setCodeOpen(true)}
            />

            {error && image ? (
              <div
                role="alert"
                className="fixed top-16 left-1/2 z-40 w-11/12 max-w-md -translate-x-1/2 rounded-ctl border border-destructive/30 bg-background px-3 py-2 text-xs text-destructive"
              >
                {error}
              </div>
            ) : null}

            <Toaster position="bottom-right" offset={{ bottom: 16, right: 16 }} />
          </div>
        </main>
      </div>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings"
        wide
        actions={
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={undo}
            disabled={historyDepth === 0}
            aria-label="Undo last setting change"
            title="Undo (Ctrl+Z)"
          >
            <UndoIcon />
          </Button>
        }
      >
        <SettingsForm state={config} onChange={(next) => changeConfig(() => next)} />
      </Modal>

      <CodeDialog
        open={codeOpen}
        onClose={() => setCodeOpen(false)}
        svg={result?.document.svg ?? ""}
      />
    </>
  );
}
