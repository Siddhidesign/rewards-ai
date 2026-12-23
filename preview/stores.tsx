import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";
import StoreList from "@/components/StoreList";
import StorePage from "@/components/StorePage";
import { RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS, storeRows, stores } from "@/data/stores";
import { checkStatus } from "@/lib/fresh";

/** Static preview of the store pages: the same components and data, with the address kept in the hash. */
const LIVE = "https://rewards-ai-seven.vercel.app";

function openLive(path: string) {
  const a = document.createElement("a");
  a.href = LIVE + path;
  a.target = "_blank";
  a.rel = "noopener";
  a.click();
}

function Preview() {
  const [id, setId] = useState(location.hash.slice(1));
  useEffect(() => {
    const go = () => { setId(location.hash.slice(1)); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const store = stores.find((s) => s.id === id);
  return (
    <div
      onClickCapture={(e) => {
        const href = (e.target as Element).closest("a")?.getAttribute("href");
        if (href === "stores.html") { e.preventDefault(); location.hash = "all"; }
        if (!href?.startsWith("/")) return;
        e.preventDefault();
        if (href.startsWith("/stores")) location.hash = href.split("/")[2] ?? "all";
        else openLive(href);
      }}
      onSubmitCapture={(e) => {
        e.preventDefault();
        const q = new FormData(e.target as HTMLFormElement).get("q");
        openLive(`/app?q=${encodeURIComponent(String(q ?? ""))}`);
      }}
    >
      <SiteNav />
      <main>{store ? <StorePage key={store.id} store={store} /> : <StoreList rows={storeRows()} checked={RAKUTEN_CHECKED} freshDays={RAKUTEN_FRESH_DAYS} built={checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS)} />}</main>
      <SiteFooter />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<Preview />);
