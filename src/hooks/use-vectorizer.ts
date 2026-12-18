import { useCallback, useEffect, useRef, useState } from "react";

import { Vectorizer } from "@/lib/engine/client";
import type { VectorizeConfig, VectorizeResult } from "@/lib/engine/types";
import { prepareImage, type PreparedImage } from "@/lib/image";

export type Status = "empty" | "ready" | "running" | "done" | "error";

export type RunOutcome =
  | {
      ok: true;
      result: VectorizeResult;
      elapsedMs: number;
      threads: number;
      svgUrl: string;
    }
  | { ok: false; error: string };

export interface VectorizerState {
  image: PreparedImage | null;
  result: VectorizeResult | null;
  svgUrl: string | null;
  status: Status;
  error: string | null;
  lastMs: number | null;
  threads: number | null;
  lastConfigKey: string | null;
  activeConfigKey: string | null;
}

const EMPTY: VectorizerState = {
  image: null,
  result: null,
  svgUrl: null,
  status: "empty",
  error: null,
  lastMs: null,
  threads: null,
  lastConfigKey: null,
  activeConfigKey: null,
};

export function useVectorizer() {
  const [state, setState] = useState<VectorizerState>(EMPTY);
  const engine = useRef<Vectorizer | null>(null);
  const imageRef = useRef<PreparedImage | null>(null);
  const previewUrl = useRef<string | null>(null);
  const resultUrl = useRef<string | null>(null);
  const runSeq = useRef(0);

  const release = useCallback((...urls: (string | null)[]) => {
    for (const url of urls) {
      if (url) {
        URL.revokeObjectURL(url);
      }
    }
  }, []);

  const load = useCallback(
    async (file: File) => {
      const prepared = await prepareImage(file);
      runSeq.current += 1;
      if (engine.current?.busy) {
        engine.current.cancel();
      }
      release(previewUrl.current, resultUrl.current);
      imageRef.current = prepared;
      previewUrl.current = prepared.url;
      resultUrl.current = null;
      setState({
        image: prepared,
        result: null,
        svgUrl: null,
        status: "ready",
        error: null,
        lastMs: null,
        threads: null,
        lastConfigKey: null,
        activeConfigKey: null,
      });
      return prepared;
    },
    [release],
  );

  const run = useCallback(
    async (config: VectorizeConfig): Promise<RunOutcome> => {
      const image = imageRef.current;
      if (!image) {
        return { ok: false, error: "No image loaded." };
      }

      const seq = ++runSeq.current;
      const configKey = JSON.stringify(config);
      const current = (engine.current ??= new Vectorizer());
      setState((previous) => ({
        ...previous,
        status: "running",
        error: null,
        activeConfigKey: configKey,
      }));

      try {
        const { result, elapsedMs, threads } = await current.run(image.bytes.slice(0), config);
        if (seq !== runSeq.current) {
          return { ok: false, error: "Cancelled" };
        }
        const url = URL.createObjectURL(
          new Blob([result.document.svg], { type: "image/svg+xml;charset=utf-8" }),
        );
        release(resultUrl.current);
        resultUrl.current = url;

        setState((previous) => ({
          ...previous,
          result,
          svgUrl: url,
          status: "done",
          error: null,
          lastMs: elapsedMs,
          threads,
          lastConfigKey: configKey,
          activeConfigKey: null,
        }));

        return { ok: true, result, elapsedMs, threads, svgUrl: url };
      } catch (error) {
        if (seq !== runSeq.current) {
          return { ok: false, error: "Cancelled" };
        }
        const message = error instanceof Error ? error.message : "Vectorization failed";
        if (message === "Cancelled") {
          setState((previous) => ({
            ...previous,
            status: previous.result ? "done" : previous.image ? "ready" : "empty",
            activeConfigKey: null,
          }));
          return { ok: false, error: "Cancelled" };
        }
        setState((previous) => ({
          ...previous,
          status: "error",
          error: message,
          activeConfigKey: null,
        }));
        return { ok: false, error: message };
      }
    },
    [release],
  );

  const suggestPalettes = useCallback(async (counts: number[]) => {
    const image = imageRef.current;
    if (!image) {
      return [];
    }
    engine.current ??= new Vectorizer();
    return engine.current.suggestPalettes(image.bytes.slice(0), counts);
  }, []);

  const cancel = useCallback(() => {
    runSeq.current += 1;
    engine.current?.cancel();
    setState((previous) => ({
      ...previous,
      status: previous.result ? "done" : previous.image ? "ready" : "empty",
      activeConfigKey: null,
    }));
  }, []);

  const clear = useCallback(() => {
    runSeq.current += 1;
    if (engine.current?.busy) {
      engine.current.cancel();
    }
    release(previewUrl.current, resultUrl.current);
    imageRef.current = null;
    previewUrl.current = null;
    resultUrl.current = null;
    setState(EMPTY);
  }, [release]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = (engine.current ??= new Vectorizer());
      current.warm();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      engine.current?.dispose();
      engine.current = null;
      release(previewUrl.current, resultUrl.current);
    };
  }, [release]);

  return { ...state, load, run, suggestPalettes, cancel, clear };
}
