import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { minify } from "html-minifier-terser";

// Vite minifies JS and CSS but leaves index.html as written. This collapses its whitespace and drops comments
// in production builds only (`apply: "build"`), after Vite has injected the asset tags (`order: "post"`).
// Inline <script>/<style> bodies are left alone (no minifyJS/minifyCSS), so nothing a CSP hash covers changes.
// Options: https://github.com/terser/html-minifier-terser#options-quick-reference
const minifyHtml = (): Plugin => ({
  name: "minify-html",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) => minify(html, { collapseWhitespace: true, removeComments: true }),
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), minifyHtml()],
  build: {
    sourcemap: false,
    assetsInlineLimit: 0,
  },
});
