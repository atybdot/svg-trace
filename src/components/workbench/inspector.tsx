import { cn } from "cn";
import { useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { CheckIcon, ChevronRightIcon, LoaderSpinnerIcon } from "@/components/ui/icons";
import type { Status } from "@/hooks/use-vectorizer";
import type { VectorizeResult } from "@/lib/engine/types";
import { formatBytes, formatDuration } from "@/lib/format";
import type { PreparedImage } from "@/lib/image";

import { categoryLabel, segmentsFor, svgBytesFor } from "./stats";

interface InspectorProps {
  image: PreparedImage | null;
  result: VectorizeResult | null;
  status: Status;
  lastMs: number | null;
  threads: number | null;
  suggested: string[][] | null;
  suggesting: boolean;
  customPalette: string[] | null;
  onSuggest: () => void;
  onUsePalette: (colors: string[]) => void;
  onClearPalette: () => void;
  onOpenCode: () => void;
}

async function copyColor(hex: string) {
  try {
    await navigator.clipboard.writeText(hex);
    toast.success(`Copied ${hex}`);
  } catch {
    toast.error("Clipboard is blocked.");
  }
}

function samePalette(a: string[] | null, b: string[]) {
  return a !== null && a.length === b.length && a.every((color, index) => color === b[index]);
}

export function Inspector({
  image,
  result,
  status,
  lastMs,
  threads,
  suggested,
  suggesting,
  customPalette,
  onSuggest,
  onUsePalette,
  onClearPalette,
  onOpenCode,
}: InspectorProps) {
  const [statsOpen, setStatsOpen] = useState(false);
  const running = status === "running";
  const bytes = svgBytesFor(result);
  const segments = segmentsFor(result);
  const time = result && lastMs !== null ? formatDuration(lastMs) : "—";
  const colors = result?.colors.length ?? 0;

  const stats = [
    { label: "Time", value: time },
    { label: "Colors", value: result ? String(colors) : "—" },
    { label: "Segments", value: result ? String(segments) : "—" },
    { label: "Size", value: result ? formatBytes(bytes) : "—" },
    { label: "Category", value: result ? categoryLabel(result.detected_category) : "—" },
    { label: "Threads", value: threads ? String(threads) : "—" },
  ];

  return (
    <section className="surface deck" aria-label="Output">
      <div className="deck-head">
        <Button
          variant="ghost"
          size="xs"
          aria-expanded={statsOpen}
          aria-controls="nerd-stats"
          onClick={() => setStatsOpen((open) => !open)}
        >
          <span
            className={cn(
              "flex transition-transform duration-150 ease-out-strong",
              statsOpen && "rotate-90",
            )}
          >
            <ChevronRightIcon className="size-3.5" />
          </span>
          Stats for nerds
        </Button>

        <div className="deck-actions">
          {customPalette ? (
            <Button variant="ghost" size="xs" onClick={onClearPalette}>
              Clear
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="xs"
              onClick={onSuggest}
              disabled={!image || running || suggesting}
            >
              {suggesting ? <LoaderSpinnerIcon /> : null}
              {suggesting ? "Sampling" : "Suggest"}
            </Button>
          )}
          <Button variant="outline" size="xs" onClick={onOpenCode} disabled={!result}>
            Code
          </Button>
        </div>
      </div>

      <dl id="nerd-stats" className={cn("deck-stats", !statsOpen && "hidden")}>
        {stats.map((stat) => (
          <div key={stat.label} className="tile">
            <dt className="text-2xs text-muted-foreground">{stat.label}</dt>
            <dd
              className="mt-1 font-mono text-sm leading-none text-foreground tabular-nums"
              title={stat.value}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {suggested && suggested.length > 0 ? (
        <div className="suggested-list flex flex-wrap gap-1.5">
          {suggested.map((palette) => {
            const selected = samePalette(customPalette, palette);
            return (
              <Button
                key={palette.join("-")}
                variant={selected ? "secondary" : "ghost"}
                size="row"
                aria-pressed={selected}
                aria-label={`Use a palette of ${palette.length} colors`}
                onClick={() => onUsePalette(palette)}
                className="min-w-32 flex-1"
              >
                <span className="flex min-w-0 flex-1 items-center gap-0.5">
                  {palette.map((color) => (
                    <span
                      key={color}
                      className="h-4 min-w-0 flex-1 rounded-sm"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                  {palette.length}
                </span>
                {selected ? <CheckIcon className="size-3.5 shrink-0" /> : null}
              </Button>
            );
          })}
        </div>
      ) : null}

      <ul className="palette-list">
        {result?.colors.map((color, index) => (
          <li key={`${color.fill}-${index}`} className="group relative inline-flex">
            <Button
              variant="outline"
              size="swatch"
              style={
                {
                  backgroundColor: color.fill,
                  "--swatch-delay": `${Math.min(index, 8) * 20}ms`,
                } as CSSProperties
              }
              aria-label={`Copy ${color.fill}, ${color.area_pct.toFixed(1)}%`}
              onClick={() => {
                void copyColor(color.fill);
              }}
            />
            <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 translate-y-1 rounded-ctl border border-border bg-popover px-2 py-1 font-mono text-2xs whitespace-nowrap text-foreground opacity-0 transition-[opacity,transform,visibility] duration-150 ease-out-strong group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
              {color.fill} · {color.area_pct.toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
