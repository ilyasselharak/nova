"use client";

import { Check } from "lucide-react";
import { StoreImage } from "@/components/shared/store-image";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { FactInline } from "@/components/store/facts";
import { Price } from "@/components/store/price";
import { Link, useI18n } from "@/i18n/client";
import { localName } from "@/i18n/config";
import type { ProductCard } from "@convex/lib/products";
import { cn } from "@/lib/utils";
import { Star } from "./star";

type Reason = { criterionId: string; fr: string; ar: string };
export type PickData = { kind: "best" | "cheapest" | "premium"; alsoCheapest: boolean; reasons: Reason[]; product: ProductCard };

/** One of the 3 picks: its label, the photo, the price, and the reasons written from its own specs. */
export function PickCard({ pick, index }: { pick: PickData; index: number }) {
  const { t, locale } = useI18n();
  const p = pick.product;
  const name = localName(locale, p);
  const best = pick.kind === "best";
  const label = best ? t.guide.best : pick.kind === "cheapest" ? t.guide.cheapest : t.guide.premium;
  const img = p.images[0];
  return (
    <article aria-labelledby={`pick-${p.id}`} className={cn("relative flex h-full flex-col rounded-[28px] bg-white p-4 sm:p-6", best ? "ring-2 ring-nova" : "ring-1 ring-rule")}>
      <p className={cn("inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-[15px] font-semibold", best ? "bg-nova text-white" : "bg-halo text-ink")}>
        {best ? <Star className="spark-on size-4 text-spark" /> : null}
        {label}
      </p>
      <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-[20px] bg-aube">
        <StoreImage cutout imageKey={img?.key} alt={(locale === "ar" && img?.altAr) || img?.alt || name} fill sizes="(min-width: 1024px) 380px, 90vw" className="object-contain p-6" priority={index === 0} />
      </div>
      <h2 id={`pick-${p.id}`} className="mt-4 text-[1.15rem] font-semibold leading-6 tracking-normal">
        <Link href={`/produit/${p.slug}`} className="hover:underline">{name}</Link>
      </h2>
      <FactInline facts={p.facts} className="mt-1" />
      <Price price={p.price} compareAtPrice={p.compareAtPrice} className="mt-2" />
      {pick.reasons.length ? (
        <ul className="mt-4 space-y-2.5 border-t border-rule pt-4" aria-label={label}>
          {pick.reasons.map((r) => (
            <li key={r.criterionId} className="flex gap-2.5 text-[15px] leading-6">
              <Check className="mt-0.5 size-5 shrink-0 text-nova" strokeWidth={2.5} aria-hidden />
              <span>{locale === "ar" ? r.ar : r.fr}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 border-t border-rule pt-4 text-[15px] text-muted-foreground">{t.guide.noReason}</p>
      )}
      {pick.alsoCheapest ? <p className="mt-2.5 text-[15px] text-muted-foreground">{t.guide.alsoCheapest}</p> : null}
      <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row">
        <AddToCartButton variant="full" className="h-12 flex-1 rounded-full bg-nova text-[16px] text-white hover:bg-nova-strong" product={{ productId: p.id, slug: p.slug, name, price: p.price, imageKey: img?.key ?? null, maxQuantity: p.stock }} />
        <Link href={`/produit/${p.slug}`} className="inline-flex h-12 items-center justify-center rounded-full px-5 text-[16px] font-semibold ring-1 ring-rule hover:ring-nova">{t.guide.seeProduct}</Link>
      </div>
    </article>
  );
}
