// Builds a single-file preview of the site (sample prices, no server) into preview-dist/index.html.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const js = await build({
  entryPoints: ["preview/entry.tsx"],
  bundle: true, minify: true, write: false, format: "iife", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' }, tsconfig: "tsconfig.json",
});
const css = readFileSync("app/globals.css", "utf8");
const code = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rewards website preview</title>
<meta name="claude:search" content="A preview of a website that shows the real price of a product. Search a product and see each store's price with Rakuten cash back and the best credit card stacked into one number, plus steps to get it. Uses sample prices. Like a price comparison or cashback finder.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@600;700&family=JetBrains+Mono:wght@400;500;700&family=Urbanist:wght@200;600;700;800&family=Instrument+Serif:ital@1&display=swap">
<style>${css}</style></head>
<body><div id="root"></div><script>${code}</script></body></html>`;
mkdirSync("preview-dist", { recursive: true });
writeFileSync("preview-dist/index.html", html);
console.log("preview-dist/index.html", Math.round(html.length / 1024), "KB");
