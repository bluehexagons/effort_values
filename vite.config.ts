import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    // Basaltwater gives fingerprinted files here a year of immutable caching.
    assetsDir: "_immutable",
    target: "es2022",
    sourcemap: true,
  },
});
