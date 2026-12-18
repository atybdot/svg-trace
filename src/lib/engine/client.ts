import type { EngineRequest, EngineResponse, VectorizeConfig, VectorizeResult } from "./types";

export interface RunOutput {
  result: VectorizeResult;
  elapsedMs: number;
  threads: number;
}

interface PendingRun {
  resolve: (value: RunOutput) => void;
  reject: (error: Error) => void;
}

interface PendingPalettes {
  resolve: (value: string[][]) => void;
  reject: (error: Error) => void;
}

/**
 * Owns one Web Worker running the wasm engine.
 *
 * Cancelling terminates the worker, which is the only reliable way to stop a
 * wasm call mid-run. The next `run` boots a fresh worker.
 */
export class Vectorizer {
  private worker: Worker | null = null;
  private runs = new Map<number, PendingRun>();
  private palettes = new Map<number, PendingPalettes>();
  private nextId = 1;

  get busy(): boolean {
    return this.runs.size > 0 || this.palettes.size > 0;
  }

  /** Start the worker and load the wasm module before the first image arrives. */
  warm(): void {
    if (this.worker) {
      return;
    }
    const worker = this.ensureWorker();
    const request: EngineRequest = { id: this.nextId++, op: "warm" };
    worker.postMessage(request);
  }

  run(bytes: ArrayBuffer, config: VectorizeConfig): Promise<RunOutput> {
    // A vectorize job blocks the worker and cannot be interrupted in place.
    // Superseding an older run means terminating it and starting a fresh worker.
    if (this.runs.size > 0) {
      this.cancel();
    }
    const worker = this.ensureWorker();
    const id = this.nextId++;

    return new Promise<RunOutput>((resolve, reject) => {
      this.runs.set(id, { resolve, reject });
      const request: EngineRequest = { id, op: "vectorize", bytes, config };
      worker.postMessage(request, [bytes]);
    });
  }

  suggestPalettes(bytes: ArrayBuffer, counts: number[]): Promise<string[][]> {
    const worker = this.ensureWorker();
    const id = this.nextId++;

    return new Promise<string[][]>((resolve, reject) => {
      this.palettes.set(id, { resolve, reject });
      const request: EngineRequest = { id, op: "palettes", bytes, counts };
      worker.postMessage(request, [bytes]);
    });
  }

  cancel(): void {
    this.worker?.terminate();
    this.worker = null;
    for (const pending of this.runs.values()) {
      pending.reject(new Error("Cancelled"));
    }
    for (const pending of this.palettes.values()) {
      pending.reject(new Error("Cancelled"));
    }
    this.runs.clear();
    this.palettes.clear();
  }

  dispose(): void {
    this.cancel();
  }

  private ensureWorker(): Worker {
    if (this.worker) {
      return this.worker;
    }

    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

    worker.addEventListener("message", (event: MessageEvent<EngineResponse>) => {
      const response = event.data;

      if (response.op === "palettes") {
        const pending = this.palettes.get(response.id);
        if (!pending) {
          return;
        }
        this.palettes.delete(response.id);
        if (response.ok && response.palettes) {
          pending.resolve(response.palettes);
        } else {
          pending.reject(new Error(response.ok ? "Palette sampling failed" : response.error));
        }
        return;
      }

      const pending = this.runs.get(response.id);
      if (!pending) {
        return;
      }
      this.runs.delete(response.id);

      if (response.ok && response.result) {
        pending.resolve({
          result: response.result,
          elapsedMs: response.elapsedMs,
          threads: response.threads,
        });
      } else {
        pending.reject(new Error(response.ok ? "Vectorization failed" : response.error));
      }
    });

    worker.addEventListener("error", (event) => {
      const error = new Error(event.message || "The engine stopped unexpectedly");
      for (const pending of this.runs.values()) {
        pending.reject(error);
      }
      for (const pending of this.palettes.values()) {
        pending.reject(error);
      }
      this.runs.clear();
      this.palettes.clear();
      worker.terminate();
      this.worker = null;
    });

    this.worker = worker;
    return worker;
  }
}
