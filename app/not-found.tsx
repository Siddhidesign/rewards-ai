import type { Metadata } from "next";
import { LostPage } from "@/components/PlainPages";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";

export const metadata: Metadata = { title: "Page not found | Rewards" };

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main><LostPage /></main>
      <SiteFooter />
    </>
  );
}
