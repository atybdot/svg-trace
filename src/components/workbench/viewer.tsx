import { cn } from "cn";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { ChevronsLeftRightIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented";
import { SelectField } from "@/components/ui/select";
import { EdgeHighlight } from "@/components/workbench/edge-highlight";
import type { Status } from "@/hooks/use-vectorizer";
import type { VectorizeResult } from "@/lib/engine/types";
import type { PreparedImage } from "@/lib/image";
import {
  buildTraceGeometry,
  countTracePaths,
  TRACE_BUSY_CROSSFADE_MS,
  TRACE_CROSSFADE_MS,
  TRACE_PATH_LIMIT,
  TRACE_PENDING_DELAY_MS,
  TRACE_REVEAL_MS,
} from "@/lib/trace-effect";

type ViewMode = "compare" | "svg" | "original";
type ViewerBackground = "checker" | "light" | "dark" | "mid";
type DoneKind = "reveal" | "crossfade";
type TracePhase = "idle" | "pending" | DoneKind | "settled";

interface DoneAnimation {
  kind: DoneKind;
  ms: number;
  id: number;
}

interface TimelineState {
  status: Status;
  doneAnim: DoneAnimation | null;
  settled: boolean;
  hasRevealed: boolean;
}

const CROSSFADE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DRAW_EASE = "cubic-bezier(0.33, 1, 0.68, 1)";
const DIM_OPACITY = 0.85;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

function opacityOf(element: Element | null, fallback: number): number {
  if (!element) {
    return fallback;
  }
  const value = Number.parseFloat(getComputedStyle(element).opacity);
  return Number.isFinite(value) ? value : fallback;
}

function pendingProgress(elapsedMs: number, reduced: boolean): number {
  if (elapsedMs < TRACE_PENDING_DELAY_MS) {
    return 0;
  }
  if (reduced) {
    return 1;
  }
  const progress = Math.min(1, (elapsedMs - TRACE_PENDING_DELAY_MS) / 200);
  return 1 - (1 - progress) ** 3;
}

const MODES: { value: ViewMode; label: string }[] = [
  { value: "compare", label: "Compare" },
  { value: "svg", label: "SVG" },
  { value: "original", label: "Original" },
];

const BACKGROUND_CLASS: Record<ViewerBackground, string> = {
  checker: "viewer-checker",
  light: "viewer-light",
  dark: "viewer-dark",
  mid: "viewer-mid",
};

const BACKGROUND_OPTIONS = [
  { value: "checker", label: "Checker" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "mid", label: "Mid" },
];

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;

function onHandlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
  event.stopPropagation();
  event.currentTarget.setPointerCapture(event.pointerId);
}

function onHandlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
    event.currentTarget.releasePointerCapture(event.pointerId);
  }
}

interface ViewerProps {
  image: PreparedImage;
  result: VectorizeResult | null;
  svgUrl: string | null;
  status: Status;
}

export function Viewer({ image, result, svgUrl, status }: ViewerProps) {
  const [mode, setMode] = useState<ViewMode>("compare");
  const [background, setBackground] = useState<ViewerBackground>("checker");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const [wipe, setWipe] = useState(50);
  const [fit, setFit] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const areaRef = useRef<HTMLDivElement>(null);
  const originalRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLImageElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const edgeCanvasRef = useRef<HTMLCanvasElement>(null);
  const traceOverlayRef = useRef<SVGSVGElement>(null);
  const pendingOpacity = useRef({ original: 1, canvas: 0 });
  const drag = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const [timeline, setTimeline] = useState<TimelineState>(() => ({
    status,
    doneAnim: null,
    settled: status === "done",
    hasRevealed: status === "done",
  }));
  const reducedMotion = useReducedMotion();
  const running = status === "running";
  const artReady = fit.width > 0;
  const traceGeometry = useMemo(() => (result ? buildTraceGeometry(result) : null), [result]);

  // Pick the full reveal or a quick crossfade during render when a run lands.
  if (timeline.status !== status) {
    if (status === "running") {
      setTimeline({ ...timeline, status, doneAnim: null, settled: false });
    } else if (timeline.status === "running" && status === "done" && result) {
      const firstTrace = !timeline.hasRevealed;
      let kind: DoneKind = "crossfade";
      let ms = TRACE_CROSSFADE_MS;

      if (firstTrace) {
        if (countTracePaths(result) > TRACE_PATH_LIMIT) {
          ms = TRACE_BUSY_CROSSFADE_MS;
        } else if (!reducedMotion) {
          kind = "reveal";
          ms = TRACE_REVEAL_MS;
        }
      }

      setTimeline({
        status,
        doneAnim: { kind, ms, id: (timeline.doneAnim?.id ?? 0) + 1 },
        settled: false,
        hasRevealed: true,
      });
    } else {
      setTimeline({ ...timeline, status });
    }
  }

  const { doneAnim, settled } = timeline;

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) {
      return;
    }

    const update = () => {
      const rect = area.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      const scale = Math.min(rect.width / image.width, rect.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      setFit({
        left: (rect.width - width) / 2,
        top: (rect.height - height) / 2,
        width,
        height,
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(area);
    return () => observer.disconnect();
  }, [image.width, image.height]);

  // Pending: dim the source slightly and fade in the edge outline after 150ms.
  useLayoutEffect(() => {
    if (!running || !artReady) {
      return;
    }

    const original = originalRef.current;
    const canvas = edgeCanvasRef.current;
    const opacityCarry = pendingOpacity.current;
    const fromOriginal = opacityOf(original, 1);
    const fromCanvas = opacityOf(canvas, 0);
    const startedAt = performance.now();
    const animations: Animation[] = [];
    const fade = (element: Element | null, from: number, to: number) => {
      if (!element) {
        return;
      }
      animations.push(
        element.animate([{ opacity: from }, { opacity: to }], {
          delay: TRACE_PENDING_DELAY_MS,
          duration: reducedMotion ? 0 : 200,
          easing: CROSSFADE_EASE,
          fill: "both",
        }),
      );
    };

    fade(original, fromOriginal, DIM_OPACITY);
    fade(canvas, fromCanvas, 1);

    return () => {
      const progress = pendingProgress(performance.now() - startedAt, reducedMotion);
      opacityCarry.original = fromOriginal + (DIM_OPACITY - fromOriginal) * progress;
      opacityCarry.canvas = fromCanvas + (1 - fromCanvas) * progress;
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [running, reducedMotion, artReady]);

  // Done: drive the finite timeline, then hand the viewer back to its resting styles.
  useLayoutEffect(() => {
    if (!doneAnim) {
      return;
    }

    const { kind, ms } = doneAnim;
    const reveal = kind === "reveal";
    const animations: Animation[] = [];
    const play = (
      target: Element | null,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      if (target) {
        animations.push(target.animate(keyframes, options));
      }
    };

    const canvas = edgeCanvasRef.current;
    const original = originalRef.current;
    const resultImage = resultRef.current;
    const divider = dividerRef.current;
    const overlay = traceOverlayRef.current;
    const from = pendingOpacity.current;

    play(canvas, [{ opacity: from.canvas }, { opacity: 0 }], {
      duration: reveal ? 250 : ms,
      easing: "linear",
      fill: "both",
    });

    play(original, [{ opacity: from.original }, { opacity: 1 }], {
      delay: reveal ? 350 : 0,
      duration: reveal ? 250 : ms,
      easing: CROSSFADE_EASE,
      fill: "both",
    });

    play(resultImage, [{ opacity: 0 }, { opacity: 1 }], {
      delay: reveal ? 350 : 0,
      duration: reveal ? 250 : ms,
      easing: reveal ? CROSSFADE_EASE : "linear",
      fill: "both",
    });

    play(divider, [{ opacity: 0 }, { opacity: 1 }], {
      delay: reveal ? 500 : 0,
      duration: reveal ? 200 : ms,
      easing: "linear",
      fill: "both",
    });

    if (reveal && overlay) {
      const strokes = overlay.querySelectorAll<SVGPathElement>("[data-trace-stroke]");
      strokes.forEach((stroke, index) => {
        play(stroke, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          delay: (index / strokes.length) * 150,
          duration: 200,
          easing: DRAW_EASE,
          fill: "both",
        });
      });

      const anchors = overlay.querySelectorAll<SVGRectElement>("[data-trace-anchor]");
      anchors.forEach((anchor, index) => {
        play(
          anchor,
          [
            { opacity: 0, transform: "scale(0)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          {
            delay: 150 + (index / anchors.length) * 100,
            duration: 150,
            easing: DRAW_EASE,
            fill: "both",
          },
        );
      });

      play(overlay, [{ opacity: 1 }, { opacity: 0 }], {
        delay: 500,
        duration: 200,
        easing: "linear",
        fill: "both",
      });
    }

    const timer = window.setTimeout(() => {
      setTimeline((current) =>
        current.doneAnim?.id === doneAnim.id
          ? { ...current, doneAnim: null, settled: true }
          : current,
      );
    }, ms);

    return () => {
      window.clearTimeout(timer);
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [doneAnim]);

  const setZoomLevel = (next: number) => {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(next.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 });
    }
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onAreaPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || zoom <= 1) {
      return;
    }
    if ((event.target as Element).closest('[role="slider"]')) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX - pan.x,
      y: event.clientY - pan.y,
      active: true,
    };
    setPanning(true);
  };

  const onAreaPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current?.active) {
      return;
    }
    setPan({
      x: event.clientX - current.x,
      y: event.clientY - current.y,
    });
  };

  const onAreaPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) {
      drag.current.active = false;
      drag.current = null;
    }
    setPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const setWipeFromClientX = (clientX: number) => {
    const area = areaRef.current;
    if (!area || fit.width <= 0) {
      return;
    }
    const rect = area.getBoundingClientRect();
    const x = clientX - (rect.left + fit.left);
    setWipe(Math.min(100, Math.max(0, (x / fit.width) * 100)));
  };

  const onHandlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      setWipeFromClientX(event.clientX);
    }
  };

  const onHandleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 10 : 2;
    let next: number | null = null;
    if (event.key === "ArrowLeft") {
      next = wipe - step;
    } else if (event.key === "ArrowRight") {
      next = wipe + step;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = 100;
    }
    if (next !== null) {
      event.preventDefault();
      setWipe(Math.min(100, Math.max(0, next)));
    }
  };

  const hasSvg = Boolean(result && svgUrl);
  const showSvg = hasSvg && mode !== "original" && !running;
  const showOriginal = mode !== "svg" || !hasSvg || running;
  const phase: TracePhase = running
    ? "pending"
    : doneAnim
      ? doneAnim.kind
      : settled
        ? "settled"
        : "idle";
  const resting = phase === "settled" || phase === "idle";
  const showTraceOverlay = doneAnim?.kind === "reveal" && Boolean(traceGeometry) && showSvg;
  const anchorUnit = traceGeometry && fit.width > 0 ? traceGeometry.width / fit.width : 1;
  const layerStyle = {
    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
  };
  const cursorClass = zoom > 1 ? (panning ? "cursor-grabbing" : "cursor-grab") : "cursor-default";
  const inCompare = mode === "compare" && showSvg;

  return (
    <section className="surface stage" aria-label="Preview">
      <div className="viewer-bar">
        <div className="chip-bar min-w-0">
          <span className="max-w-32 truncate px-2 font-mono text-2xs text-foreground sm:max-w-56">
            {image.name}
          </span>
          <span className="hidden shrink-0 px-2 font-mono text-2xs text-muted-foreground tabular-nums sm:inline">
            {image.width} × {image.height}
          </span>
        </div>
        <SegmentedControl
          ariaLabel="View mode"
          value={mode}
          options={MODES}
          onChange={(next) => setMode(next)}
        />
      </div>

      <div className={cn("stage-art", BACKGROUND_CLASS[background])}>
        <div
          ref={areaRef}
          className={cn("art-area", cursorClass, zoom > 1 ? "touch-none" : "")}
          onPointerDown={onAreaPointerDown}
          onPointerMove={onAreaPointerMove}
          onPointerUp={onAreaPointerEnd}
          onPointerCancel={onAreaPointerEnd}
          onDoubleClick={resetView}
        >
          {fit.width > 0 ? (
            <div
              className="art-fit"
              style={{ left: fit.left, top: fit.top, width: fit.width, height: fit.height }}
            >
              {showOriginal ? (
                <div ref={originalRef} className="art-layer" style={layerStyle}>
                  <img src={image.url} alt={image.name} draggable={false} className="art-img" />
                </div>
              ) : null}
              {showSvg ? (
                <img
                  ref={resultRef}
                  src={svgUrl ?? undefined}
                  alt={`${image.name} traced as SVG`}
                  draggable={false}
                  className="art-img trace-result"
                  style={{
                    ...layerStyle,
                    opacity: resting ? 1 : 0,
                    clipPath: inCompare ? `inset(0 0 0 ${wipe}%)` : undefined,
                  }}
                />
              ) : null}

              <EdgeHighlight
                src={image.url}
                active={running}
                reducedMotion={reducedMotion}
                canvasRef={edgeCanvasRef}
                style={layerStyle}
              />

              {showTraceOverlay && traceGeometry ? (
                <svg
                  ref={traceOverlayRef}
                  className="trace-vector-layer"
                  viewBox={traceGeometry.viewBox}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  style={layerStyle}
                >
                  <g className="trace-vector-strokes">
                    {traceGeometry.paths.map((d, index) => (
                      <path
                        key={index}
                        d={d}
                        pathLength={1}
                        data-trace-stroke=""
                        className="trace-vector-stroke"
                      />
                    ))}
                  </g>
                  <g>
                    {traceGeometry.anchors.map(([x, y], index) => {
                      const size = 5 * anchorUnit;
                      return (
                        <rect
                          key={index}
                          x={x - size / 2}
                          y={y - size / 2}
                          width={size}
                          height={size}
                          data-trace-anchor=""
                          className="trace-vector-anchor"
                        />
                      );
                    })}
                  </g>
                </svg>
              ) : null}

              {mode !== "svg" && !running ? (
                <span className="art-label art-label-start">Original</span>
              ) : null}
              {showSvg || (mode === "svg" && !running) ? (
                <span className="art-label art-label-end">SVG</span>
              ) : null}

              {inCompare && !running ? (
                <div
                  ref={dividerRef}
                  className="art-wipe art-wipe-trace"
                  style={{
                    left: `${wipe}%`,
                    opacity: resting ? 1 : 0,
                    pointerEvents: resting ? undefined : "none",
                  }}
                >
                  <span className="art-wipe-line" aria-hidden="true" />
                  <Button
                    variant="outline"
                    size="round"
                    role="slider"
                    aria-label="Compare original and SVG"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(wipe)}
                    className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 hover:-translate-y-1/2"
                    onPointerDown={onHandlePointerDown}
                    onPointerMove={onHandlePointerMove}
                    onPointerUp={onHandlePointerUp}
                    onPointerCancel={onHandlePointerUp}
                    onKeyDown={onHandleKeyDown}
                  >
                    <ChevronsLeftRightIcon className="size-4" />
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="viewer-bar">
        <div className="chip-bar">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              setZoomLevel(zoom / 1.25);
            }}
            aria-label="Zoom out"
            title="Zoom out"
            disabled={zoom <= ZOOM_MIN}
          >
            <MinusIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={resetView}
            aria-label="Reset zoom and pan"
            title="Fit the image"
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
            className="min-w-12"
          >
            <span className="font-mono text-2xs tabular-nums">{Math.round(zoom * 100)}%</span>
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              setZoomLevel(zoom * 1.25);
            }}
            aria-label="Zoom in"
            title="Zoom in"
            disabled={zoom >= ZOOM_MAX}
          >
            <PlusIcon />
          </Button>
        </div>

        <SelectField
          ariaLabel="Viewer background"
          compact
          value={background}
          options={BACKGROUND_OPTIONS}
          onChange={(next) => setBackground(next as ViewerBackground)}
          className="w-32"
        />
      </div>
    </section>
  );
}
