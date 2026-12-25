import "server-only";
import { unstable_cache } from "next/cache";
import { api } from "@convex/_generated/api";
import { buildSafe } from "@/lib/build-safe";
import { publicQuery } from "@/lib/convex";
import { TAGS } from "@/server/cache";

// Guided finder reads. Cached with the catalog (picks depend on products) and the "guides" tag (Admin → Guides).
const CACHE = { tags: [TAGS.catalog, TAGS.guides], revalidate: 600 };
const V = "nova2";

export const getGuides = buildSafe("getGuides", unstable_cache(() => publicQuery(api.guides.list, {}), ["guides-list", V], CACHE));
export type GuideSummary = Awaited<ReturnType<typeof getGuides>>[number];

export const getGuide = buildSafe("getGuide", unstable_cache((key: string) => publicQuery(api.guides.byKey, { key }), ["guide-by-key", V], CACHE));

/** Not cached: every set of answers is its own result, and stock must be current. */
export function getGuideResult(key: string, answers: Record<string, string>) {
  return publicQuery(api.guides.result, { key, answers });
}

export const getGuideSeoPage = buildSafe("getGuideSeoPage", unstable_cache((slug: string) => publicQuery(api.guides.seoPage, { slug }), ["guide-seo", V], CACHE));
export type GuideSeoPage = NonNullable<Awaited<ReturnType<typeof getGuideSeoPage>>>;

export const getGuideSitemap = buildSafe("getGuideSitemap", unstable_cache(() => publicQuery(api.guides.sitemap, {}), ["guide-sitemap", V], { ...CACHE, revalidate: 3600 }));

export const getProductGuide = buildSafe("getProductGuide", unstable_cache((productId: string) => publicQuery(api.guides.forProduct, { productId }), ["product-guide", V], CACHE));
