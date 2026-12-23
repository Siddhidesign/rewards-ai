// Builds a single-file preview of the site (sample prices, no server) into preview-dist/index.html.
// `node scripts/build-preview.mjs stores` builds the store list and store pages instead.
import { build } from "esbuild";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// `node scripts/build-preview.mjs site` builds the whole site as linked pages into preview-dist/site.
const TOOL = { entry: "preview/entry.tsx", out: "preview-dist/index.html", title: "Rewards website preview",
  search: "A preview of a website that shows the real price of a product. Search a product and see each store's price with Rakuten cash back and the best credit card stacked into one number, plus steps to get it. Uses sample prices. Like a price comparison or cashback finder." };
const STORES = { entry: "preview/stores.tsx", out: "preview-dist/stores.html", title: "Rewards store pages preview",
  search: "A preview of a store list and a page for each store on a cash back website. Find a store, see what Rakuten pays there, which products earn nothing and the best credit card to use." };
const SITE = "preview-dist/site/";
const PAGES = [
  { ...TOOL, out: SITE + "app.html" },
  { ...STORES, out: SITE + "stores.html" },
  { entry: "preview/plain.tsx", out: SITE + "privacy.html", title: "Privacy | Rewards", search: "Privacy page of the Rewards preview" },
];

/** Preview pages cannot pass ?q= between files, so a search hands its words over in sessionStorage. */
const HANDOVER = `<script>
(() => {
  const open = (q) => { try { sessionStorage.setItem("preview.q", q); } catch {} location.href = "app.html"; };
  addEventListener("submit", (e) => {
    const q = new FormData(e.target).get("q")?.trim();
    if (!q || !/app/.test(e.target.getAttribute("action") ?? "")) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(q);
  }, true);
  addEventListener("click", (e) => {
    const href = e.target.closest?.("a")?.getAttribute("href") ?? "";
    if (!href.startsWith("app.html?q=")) return;
    e.preventDefault(); e.stopImmediatePropagation(); open(decodeURIComponent(href.slice(11)));
  }, true);
})();
</script>`;

/** Points the site's own addresses at the preview's files. */
const relink = (html) => html
  .replaceAll('"/home/', '"')
  .replaceAll("'/home/", "'")
  .replaceAll('href="/icon.svg"', 'href="icon.svg"')
  .replaceAll('"/app?', '"app.html?')
  .replaceAll('"/app"', '"app.html"')
  .replaceAll('"/stores"', '"stores.html"')
  .replaceAll('"/privacy"', '"privacy.html"')
  .replaceAll('"/#how"', '"index.html#how"')
  .replaceAll('href="/"', 'href="index.html"')
  .replaceAll('href:"/"', 'href:"index.html"');
const withHandover = (html) => relink(html).replace("</head>", () => HANDOVER + "</head>");

async function page(which, links = (h) => h) {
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
mkdirSync(dirname(which.out), { recursive: true });
writeFileSync(which.out, links(html));
console.log(which.out, Math.round(html.length / 1024), "KB");
}

if (process.argv[2] === "site") {
  await Promise.all(PAGES.map((p) => page(p, withHandover)));
  for (const f of ["home.css", "base.css", "tokens.css", "home.js", "hero3d.js"]) writeFileSync(SITE + f, relink(readFileSync(`public/home/${f}`, "utf8")));
  for (const f of ["phone.jpg", "receipt.jpg", "share.png"]) cpSync(`public/home/img/${f}`, `${SITE}img/${f}`);
  cpSync("app/icon.svg", SITE + "icon.svg");
  writeFileSync(SITE + "index.html", withHandover(readFileSync("public/home/index.html", "utf8")));
} else {
  await page(process.argv[2] === "stores" ? STORES : TOOL);
}
