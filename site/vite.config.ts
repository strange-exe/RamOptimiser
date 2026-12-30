import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vite minifies JS and CSS but leaves index.html as written. This shrinks it in production builds only
// (`apply: "build"`), after Vite has injected the asset tags (`order: "post"`): comments go, whitespace between
// tags goes, and any other whitespace run becomes one space. <script>, <style>, <pre> and <textarea> bodies are
// kept byte for byte, so nothing a CSP hash covers changes and preformatted text keeps its layout.
const VERBATIM = /(<(?:script|style|pre|textarea)\b[\s\S]*?<\/(?:script|style|pre|textarea)\s*>)/i;

function minifyHtmlText(html: string): string {
  // With one capture group, split() alternates [text, verbatim element, text, ...]: odd indexes are elements.
  const parts = html.split(VERBATIM);
  return parts
    .map((part, i) => {
      if (i % 2 === 1) return part;
      let text = part.replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><");
      // Whitespace between this text and a neighbouring verbatim element's tag is also between tags.
      if (i > 0) text = text.replace(/^\s+</, "<");
      if (i < parts.length - 1) text = text.replace(/>\s+$/, ">");
      return text.replace(/\s+/g, " ");
    })
    .join("")
    .trim();
}

const minifyHtml = (): Plugin => ({
  name: "minify-html",
  apply: "build",
  transformIndexHtml: { order: "post", handler: minifyHtmlText },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), minifyHtml()],
  build: {
    sourcemap: false,
    assetsInlineLimit: 0,
    // Hex content hashes. A base64 hash is sometimes all letters ("index-DvChrieR.js"), which reads as a word to
    // the build audit's leaked-name check; a hex one never does.
    rolldownOptions: { output: { hashCharacters: "hex" } },
  },
});
