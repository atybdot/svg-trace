import type { VectorizeResult } from "@/lib/engine/types";

export function segmentsFor(result: VectorizeResult | null): number {
  if (!result) {
    return 0;
  }
  let total = 0;
  for (const layer of result.document.layers) {
    for (const path of layer.paths) {
      total += path.segment_count;
    }
  }
  return total;
}

export function svgBytesFor(result: VectorizeResult | null): number {
  return result ? new Blob([result.document.svg]).size : 0;
}

export function categoryLabel(category: string | null): string {
  if (!category) {
    return "—";
  }
  return category.replaceAll("_", " ").replace(/^\w/, (letter) => letter.toUpperCase());
}
