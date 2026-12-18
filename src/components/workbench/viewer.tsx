import { cn } from "cn";
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { Button } from "@/components/ui/button";
import { ChevronsLeftRightIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select";
import type { Status } from "@/hooks/use-vectorizer";
import type { VectorizeResult } from "@/lib/engine/types";
import type { PreparedImage } from "@/lib/image";

type ViewMode = "compare" | "svg" | "original";
type ViewerBackground = "checker" | "light" | "dark" | "mid";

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
  const drag = useRef<{ x: number; y: number; active: boolean } | null>(null);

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

  const running = status === "running";
  const hasSvg = Boolean(result && svgUrl);
  const showSvg = hasSvg && mode !== "original" && !running;
  const showOriginal = mode !== "svg" || !hasSvg || running;
  const layerStyle = {
    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
  };
  const cursorClass = zoom > 1 ? (panning ? "cursor-grabbing" : "cursor-grab") : "cursor-default";
  const inCompare = mode === "compare" && showSvg;

  return (
    <section className={cn("surface stage", BACKGROUND_CLASS[background])} aria-label="Preview">
      <div className="stage-art">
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
                <img
                  src={image.url}
                  alt={image.name}
                  draggable={false}
                  className="art-img"
                  style={layerStyle}
                />
              ) : null}
              {showSvg ? (
                <img
                  src={svgUrl ?? undefined}
                  alt={`${image.name} traced as SVG`}
                  draggable={false}
                  className="art-img"
                  style={{
                    ...layerStyle,
                    clipPath: inCompare ? `inset(0 0 0 ${wipe}%)` : undefined,
                  }}
                />
              ) : null}

              {running ? (
                <div className="trace-reveal" aria-hidden="true">
                  <div className="trace-grid">
                    {Array.from({ length: 96 }, (_, index) => (
                      <span
                        key={index}
                        style={
                          {
                            "--trace-delay": `${((index % 12) + Math.floor(index / 12)) * 26}ms`,
                          } as CSSProperties
                        }
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {mode !== "svg" && !running ? (
                <span className="art-label art-label-start">Original</span>
              ) : null}
              {showSvg || (mode === "svg" && !running) ? (
                <span className="art-label art-label-end">SVG</span>
              ) : null}

              {inCompare && !running ? (
                <div className="art-wipe" style={{ left: `${wipe}%` }}>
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

      <div className="stage-overlay stage-overlay-top">
        <div className="chip-bar min-w-0">
          <span className="max-w-24 truncate px-2 font-mono text-2xs text-foreground sm:max-w-48">
            {image.name}
          </span>
          <span className="hidden shrink-0 font-mono text-2xs text-muted-foreground tabular-nums sm:inline">
            {image.width} × {image.height}
          </span>
        </div>

        <div className="chip-bar" role="group" aria-label="View mode">
          {MODES.map((item) => (
            <Button
              key={item.value}
              size="xs"
              variant={mode === item.value ? "default" : "ghost"}
              aria-pressed={mode === item.value}
              onClick={() => setMode(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="stage-overlay stage-overlay-bottom">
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
          <span className="w-10 text-center font-mono text-2xs text-muted-foreground tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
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
          <Button
            variant="ghost"
            size="xs"
            onClick={resetView}
            aria-label="Reset zoom and pan"
            title="Fit the image"
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
          >
            Fit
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
