import type { VectorizeResult } from "./engine/types";

export const TRACE_PATH_LIMIT = 200;
export const TRACE_ANCHOR_LIMIT = 400;
export const TRACE_PENDING_DELAY_MS = 150;
export const TRACE_REVEAL_MS = 700;
export const TRACE_CROSSFADE_MS = 150;
export const TRACE_BUSY_CROSSFADE_MS = 250;

export interface TraceGeometry {
  viewBox: string;
  width: number;
  paths: string[];
  anchors: [number, number][];
}

const ARITY: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

const PATH_TOKEN = /[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;

function isCommand(token: string): boolean {
  return token.length === 1 && token.toLowerCase() !== token.toUpperCase();
}

/** Returns the segment endpoints and subpath starts in path order. */
export function pathAnchors(d: string): [number, number][] {
  const tokens = d.match(PATH_TOKEN) ?? [];
  const points: [number, number][] = [];
  let px = 0;
  let py = 0;
  let sx = 0;
  let sy = 0;
  let command = "";
  let args: number[] = [];

  const flush = () => {
    const upper = command.toUpperCase();
    const relative = command !== upper;
    if (upper === "Z") {
      px = sx;
      py = sy;
      return;
    }
    const arity = ARITY[upper];
    if (!arity || args.length < arity) {
      return;
    }

    for (let index = 0; index + arity <= args.length; index += arity) {
      const values = args.slice(index, index + arity);
      const current = upper === "M" && index > 0 ? "L" : upper;

      if (current === "H") {
        px = (relative ? px : 0) + values[0];
      } else if (current === "V") {
        py = (relative ? py : 0) + values[0];
      } else {
        px = (relative ? px : 0) + values[arity - 2];
        py = (relative ? py : 0) + values[arity - 1];
      }

      if (current === "M" && index === 0) {
        sx = px;
        sy = py;
      }

      points.push([px, py]);
    }
  };

  for (const token of tokens) {
    if (isCommand(token)) {
      flush();
      command = token;
      args = [];
    } else if (command) {
      args.push(Number(token));
    }
  }
  flush();

  return points;
}

export function countTracePaths(result: VectorizeResult): number {
  let count = 0;
  for (const layer of result.document.layers) {
    count += layer.paths.length;
  }
  return count;
}

function boundsArea(points: [number, number][]): number {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return Number.isFinite(minX) ? Math.max(0, maxX - minX) * Math.max(0, maxY - minY) : 0;
}

function viewBoxWidth(viewBox: string, fallback: number): number {
  const parts = viewBox
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const width = parts[2];
  return parts.length === 4 && Number.isFinite(width) && width > 0 ? width : fallback;
}

/**
 * Prepares the strokes and anchor points for the done reveal.
 * Returns null for busy results, which use a plain crossfade instead.
 */
export function buildTraceGeometry(result: VectorizeResult): TraceGeometry | null {
  if (countTracePaths(result) > TRACE_PATH_LIMIT) {
    return null;
  }

  const items: { d: string; area: number; anchors: [number, number][] }[] = [];
  for (const layer of result.document.layers) {
    for (const path of layer.paths) {
      const d = path.d.trim();
      if (!d) {
        continue;
      }
      const anchors = pathAnchors(d);
      if (anchors.length === 0) {
        continue;
      }
      items.push({ d, area: boundsArea(anchors), anchors });
    }
  }

  items.sort((a, b) => b.area - a.area);

  const allAnchors: [number, number][] = [];
  for (const item of items) {
    allAnchors.push(...item.anchors);
  }
  const step = Math.max(1, Math.ceil(allAnchors.length / TRACE_ANCHOR_LIMIT));
  const anchors = allAnchors.filter((_, index) => index % step === 0);

  const viewBox =
    result.document.viewbox ||
    `0 0 ${Math.max(1, result.document.width) * 10} ${Math.max(1, result.document.height) * 10}`;

  return {
    viewBox,
    width: viewBoxWidth(viewBox, Math.max(1, result.document.width) * 10),
    paths: items.map((item) => item.d),
    anchors,
  };
}
