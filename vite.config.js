import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Version shown in the top-right corner: package.json version + short commit.
const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
let sha = (process.env.GITHUB_SHA || "").slice(0, 7);
if (!sha) { try { sha = execSync("git rev-parse --short HEAD").toString().trim(); } catch { sha = "dev"; } }

// Served from https://phansa.github.io/mongovsmuse/ on GitHub Pages.
export default defineConfig({
  plugins: [react()],
  base: "/mongovsmuse/",
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(sha),
    __APP_BUILT__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
});
