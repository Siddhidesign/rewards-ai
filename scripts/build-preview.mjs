// Builds a single-file preview of the site (sample prices, no server) into preview-dist/index.html.
// `node scripts/build-preview.mjs stores` builds the store list and store pages instead.
import { build } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const which = process.argv[2] === "stores"
  ? { entry: "preview/stores.tsx", out: "preview-dist/stores.html", title: "Rewards store pages preview",
      search: "A preview of a store list and a page for each store on a cash back website. Find a store, see what Rakuten pays there, which products earn nothing and the best credit card to use." }
  : { entry: "preview/entry.tsx", out: "preview-dist/index.html", title: "Rewards website preview",
      search: "A preview of a website that shows the real price of a product. Search a product and see each store's price with Rakuten cash back and the best credit card stacked into one number, plus steps to get it. Uses sample prices. Like a price comparison or cashback finder." };

const js = await build({
  entryPoints: [which.entry],
  bundle: true, minify: true, write: false, format: "iife", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' }, tsconfig: "tsconfig.json",
});
const css = readFileSync("app/globals.css", "utf8");
const code = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${which.title}</title>
<meta name="claude:search" content="${which.search}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&display=swap">
<style>${css}</style></head>
<body><div id="root"></div><script>${code}</script></body></html>`;
mkdirSync("preview-dist", { recursive: true });
writeFileSync(which.out, html);
console.log(which.out, Math.round(html.length / 1024), "KB");
