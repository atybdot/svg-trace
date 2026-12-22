import wasmUrl from "./pkg/webstorizer_wasm_bg.wasm?url";
import type { EngineRequest, EngineResponse, VectorizeResult } from "./types";

type EngineModule = typeof import("./pkg/webstorizer_wasm.js");

interface LoadedEngine {
  module: EngineModule;
  threads: number;
}

const MAX_THREADS = 8;

let boot: Promise<LoadedEngine> | null = null;

async function loadEngine(): Promise<LoadedEngine> {
  boot ??= (async () => {
    if (!crossOriginIsolated) {
      throw new Error("Threads need cross-origin isolation. COOP and COEP headers are missing.");
    }

    const module = await import("./pkg/webstorizer_wasm.js");
    await module.default({ module_or_path: wasmUrl });

    const cores = Math.max(1, Math.min(navigator.hardwareConcurrency || 2, MAX_THREADS));
    await module.initThreadPool(cores);

    return { module, threads: module.thread_count() };
  })().catch((error: unknown) => {
    boot = null;
    throw error;
  });

  return boot;
}

async function vectorize(module: EngineModule, request: EngineRequest): Promise<VectorizeResult> {
  if (request.op !== "vectorize") {
    throw new Error("Wrong operation for vectorize");
  }
  const json = module.vectorize_json(new Uint8Array(request.bytes), JSON.stringify(request.config));
  return JSON.parse(json) as VectorizeResult;
}

async function palettes(module: EngineModule, request: EngineRequest): Promise<string[][]> {
  if (request.op !== "palettes") {
    throw new Error("Wrong operation for palettes");
  }
  const json = module.suggest_palettes_json(
    new Uint8Array(request.bytes),
    JSON.stringify(request.counts),
  );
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
    const engine = await loadEngine();
    threads = engine.threads;

    if (request.op === "palettes") {
      const result = await palettes(engine.module, request);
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

    const result = await vectorize(engine.module, request);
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
