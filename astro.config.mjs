import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

const isolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  site: "https://atyb.dev",
  output: "static",
  base: "/svg-trace",
  build: {
    inlineStylesheets: "always",
  },
  server: {
    headers: isolation,
  },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    worker: {
      format: "es",
    },
  },
});
