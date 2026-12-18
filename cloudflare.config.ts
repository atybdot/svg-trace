import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "webstorizer",
    compatibilityDate: "2026-12-02",
    domains: ["webstorizer.atyb.dev"],
    workersDev: true,
    assets: {
      notFoundHandling: "404-page",
      basePath: "/svg-trace",
    },
    triggers: [
      triggers.fetch({
        pattern: "atyb.dev/svg-trace*",
        zone: "atyb.dev",
      }),
    ],
  },
});
