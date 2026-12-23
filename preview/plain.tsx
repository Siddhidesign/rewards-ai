import { createRoot } from "react-dom/client";
import { LostPage, PrivacyPage } from "@/components/PlainPages";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";

/** Static preview of the privacy page, or of the not-found page when the address ends in #lost. */
createRoot(document.getElementById("root")!).render(
  <>
    <SiteNav />
    <main>{location.hash === "#lost" ? <LostPage /> : <PrivacyPage />}</main>
    <SiteFooter />
  </>,
);
