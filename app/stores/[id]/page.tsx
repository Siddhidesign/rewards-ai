import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter, SiteNav } from "@/components/SiteFrame";
import StorePage from "@/components/StorePage";
import { stores, storeTerms } from "@/data/stores";

type Props = { params: Promise<{ id: string }> };

/** Every store page is built ahead of time; any other address is a 404. */
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => stores.map(({ id }) => ({ id }));

const find = async (params: Props["params"]) => {
  const { id } = await params;
  return stores.find((s) => s.id === id) ?? notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const store = await find(params);
  const { pct, someOnly } = storeTerms(store);
  const rate = pct ? `Rakuten pays ${pct}% at ${store.name}${someOnly ? " on some products" : ""}.` : `Rakuten pays nothing at ${store.name}.`;
  return { title: `${store.name} cash back and best card | Rewards`, description: `${rate} See what earns nothing and the best credit card to use there.` };
}

export default async function Page({ params }: Props) {
  const store = await find(params);
  return (
    <>
      <SiteNav />
      <main><StorePage store={store} /></main>
      <SiteFooter />
    </>
  );
}
