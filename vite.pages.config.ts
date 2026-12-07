import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const rootDir = __dirname;
const base = process.env.PAGES_BASE_PATH || "/hijama-ramenskoe/";

export default defineConfig({
  root: path.resolve(rootDir, "pages-demo"),
  base,
  publicDir: path.resolve(rootDir, "public"),
  plugins: [
    react(),
    {
      name: "copy-404-and-nojekyll",
      closeBundle() {
        const outDir = path.resolve(rootDir, "dist-pages");
        const indexFile = path.join(outDir, "index.html");
        if (fs.existsSync(indexFile)) {
          fs.copyFileSync(indexFile, path.join(outDir, "404.html"));
        }
        fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
      }
    }
  ],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${path.resolve(rootDir, "src")}/` },
      { find: /^next\/image$/, replacement: path.resolve(rootDir, "src/pages-demo/shims/next-image.tsx") },
      { find: /^next\/link$/, replacement: path.resolve(rootDir, "src/pages-demo/shims/next-link.tsx") },
      { find: /^next\/navigation$/, replacement: path.resolve(rootDir, "src/pages-demo/shims/next-navigation.ts") }
    ]
  },
  css: {
    postcss: path.resolve(rootDir, "postcss.config.mjs")
  },
  build: {
    outDir: path.resolve(rootDir, "dist-pages"),
    emptyOutDir: true
  }
});
