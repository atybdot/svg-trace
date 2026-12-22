import { describe, expect, it } from "vite-plus/test";

import type { VectorizeResult } from "./engine/types";
import {
  buildTraceGeometry,
  pathAnchors,
  TRACE_ANCHOR_LIMIT,
  TRACE_PATH_LIMIT,
} from "./trace-effect";

function traceResult(paths: string[], viewbox = "0 0 100 100"): VectorizeResult {
  return {
    document: {
      width: 10,
      height: 10,
      viewbox,
      layers: [
        {
          id: "l0",
          fill: "#000000",
          stroke: null,
          stroke_width_10x: null,
          fill_rule: "evenodd",
          paths: paths.map((d, index) => ({
            id: `p${index}`,
            d,
            segment_count: 1,
          })),
        },
      ],
      svg: "<svg/>",
    },
    colors: [],
    paint_by_numbers_labels: [],
    detected_category: null,
    timings: {
      preprocess_ms: 0,
      quantize_ms: 0,
      topology_ms: 0,
      vectorize_ms: 0,
      total_ms: 0,
    },
  };
}

describe("pathAnchors", () => {
  it("tracks absolute endpoints across line and curve commands", () => {
    expect(pathAnchors("M10 20 L30 40 H50 V60 C60 70 70 80 80 90 Z")).toEqual([
      [10, 20],
      [30, 40],
      [50, 40],
      [50, 60],
      [80, 90],
    ]);
  });

  it("tracks relative commands and repeated coordinates", () => {
    expect(pathAnchors("m10 10 l5 5 5 -5 c1 1 2 2 3 3")).toEqual([
      [10, 10],
      [15, 15],
      [20, 10],
      [23, 13],
    ]);
  });

  it("resets the start point after a closed subpath", () => {
    expect(pathAnchors("M0 0 L10 0 z m20 20 l5 0")).toEqual([
      [0, 0],
      [10, 0],
      [20, 20],
      [25, 20],
    ]);
  });

  it("accepts scientific notation", () => {
    expect(pathAnchors("M1e2 2e1 l1.5 -2.5")).toEqual([
      [100, 20],
      [101.5, 17.5],
    ]);
  });
});

describe("buildTraceGeometry", () => {
  it("orders the largest outlines first and returns the view box", () => {
    const geometry = buildTraceGeometry(traceResult(["M0 0 L10 10", "M0 0 L100 100"]));

    expect(geometry?.viewBox).toBe("0 0 100 100");
    expect(geometry?.width).toBe(100);
    expect(geometry?.paths).toEqual(["M0 0 L100 100", "M0 0 L10 10"]);
    expect(geometry?.anchors).toHaveLength(4);
  });

  it("keeps the effect for exactly the path limit", () => {
    const paths = Array.from({ length: TRACE_PATH_LIMIT }, () => "M0 0 L10 10");
    expect(buildTraceGeometry(traceResult(paths))).not.toBeNull();
  });

  it("falls back to a crossfade above the path limit", () => {
    const paths = Array.from({ length: TRACE_PATH_LIMIT + 1 }, () => "M0 0 L10 10");
    expect(buildTraceGeometry(traceResult(paths))).toBeNull();
  });

  it("caps anchor points for dense outlines", () => {
    const geometry = buildTraceGeometry(traceResult([`M0 0${" l1 0".repeat(800)}`]));

    expect(geometry).not.toBeNull();
    expect(geometry?.anchors.length).toBeGreaterThan(0);
    expect(geometry?.anchors.length).toBeLessThanOrEqual(TRACE_ANCHOR_LIMIT);
  });

  it("falls back to a scaled view box when the document omits one", () => {
    expect(buildTraceGeometry(traceResult(["M0 0 L10 10"], ""))?.viewBox).toBe("0 0 100 100");
  });
});
