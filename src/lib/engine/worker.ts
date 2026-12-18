import init, {
  initThreadPool,
  suggest_palettes_json,
  thread_count,
  vectorize_json,
} from "./pkg/webstorizer_wasm.js";
import wasmUrl from "./pkg/webstorizer_wasm_bg.wasm?url";
import type { EngineRequest, EngineResponse, VectorizeResult } from "./types";

const MAX_THREADS = 8;

let boot: Promise<number> | null = null;

async function loadEngine(): Promise<number> {
  boot ??= (async () => {
    if (!crossOriginIsolated) {
      throw new Error("Threads need cross-origin isolation. COOP and COEP headers are missing.");
    }

    await init({ module_or_path: wasmUrl });

    const cores = Math.max(1, Math.min(navigator.hardwareConcurrency || 2, MAX_THREADS));
    await initThreadPool(cores);

    return thread_count();
  })().catch((error: unknown) => {
    boot = null;
    throw error;
  });

  return boot;
}

async function vectorize(request: EngineRequest): Promise<VectorizeResult> {
  if (request.op !== "vectorize") {
    throw new Error("Wrong operation for vectorize");
  }
  const json = vectorize_json(new Uint8Array(request.bytes), JSON.stringify(request.config));
  return JSON.parse(json) as VectorizeResult;
}

async function palettes(request: EngineRequest): Promise<string[][]> {
  if (request.op !== "palettes") {
    throw new Error("Wrong operation for palettes");
  }
  const json = suggest_palettes_json(new Uint8Array(request.bytes), JSON.stringify(request.counts));
  return JSON.parse(json) as string[][];
}

self.addEventListener("message", async (event: MessageEvent<EngineRequest>) => {
  const request = event.data;
  if (request.op === "warm") {
    try {
      await loadEngine();
    } catch {
      // The next real request reports the error.
    }
    return;
  }
  const started = performance.now();
  let threads = 0;

  try {
    threads = await loadEngine();

    if (request.op === "palettes") {
      const result = await palettes(request);
      const response: EngineResponse = {
        id: request.id,
        op: "palettes",
        ok: true,
        palettes: result,
        elapsedMs: performance.now() - started,
        threads,
      };
      self.postMessage(response);
      return;
    }

    const result = await vectorize(request);
    const response: EngineResponse = {
      id: request.id,
      op: "vectorize",
      ok: true,
      result,
      elapsedMs: performance.now() - started,
      threads,
    };
    self.postMessage(response);
  } catch (error) {
    const response: EngineResponse = {
      id: request.id,
      op: request.op,
      ok: false,
      error: error instanceof Error ? error.message : "Vectorization failed",
      elapsedMs: performance.now() - started,
      threads,
    };
    self.postMessage(response);
  }
});
