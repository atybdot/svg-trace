import { defineConfig, triggers } from "cf/config";

export default defineConfig(({ isPreview }) => ({
  worker: {
    name: "webstorizer",
    compatibilityDate: "2026-12-02",
    workersDev: false,
    assets: {
      notFoundHandling: "404-page",
      basePath: "/svg-trace",
    },
    ...(isPreview
      ? {}
      : {
          triggers: [
            triggers.fetch({
              pattern: "atyb.dev/svg-trace*",
              zone: "atyb.dev",
            }),
          ],
        }),
  },
}));
