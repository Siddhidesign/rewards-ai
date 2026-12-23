import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";
import StoreList from "@/components/StoreList";
import { RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS, storeRows } from "@/data/stores";
import { checkStatus } from "@/lib/fresh";

/** Rebuilt hourly, so an expired boost drops out without a new release. */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Rakuten cash back by store | Rewards",
  description: "What Rakuten pays at each store, what earns nothing, and the best credit card to use there. Every rate shows the date we checked it.",
};

export default function StoresPage() {
  return (
    <>
      <SiteNav />
      <main><StoreList rows={storeRows()} checked={RAKUTEN_CHECKED} freshDays={RAKUTEN_FRESH_DAYS} built={checkStatus(RAKUTEN_CHECKED, RAKUTEN_FRESH_DAYS)} /></main>
      <SiteFooter />
    </>
  );
}
