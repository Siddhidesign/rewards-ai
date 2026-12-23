import type { Metadata } from "next";
import { PrivacyPage } from "@/components/PlainPages";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";

export const metadata: Metadata = {
  title: "Privacy | Rewards",
  description: "What Rewards sends, who sees it and what stays in your browser.",
};

export default function Page() {
  return (
    <>
      <SiteNav />
      <main><PrivacyPage /></main>
      <SiteFooter />
    </>
  );
}
