import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from https://phansa.github.io/mongovsmuse/ on GitHub Pages.
export default defineConfig({
  plugins: [react()],
  base: "/mongovsmuse/",
});
