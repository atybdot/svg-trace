import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "webstorizer",
    compatibilityDate: "2026-12-02",
    domains: ["webstorizer.atyb.dev"],
    workersDev: true,
    assets: {
      notFoundHandling: "404-page",
    },
  },
});
