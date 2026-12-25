import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { fail } from "./lib/errors";
import { cleanAnswers, countInRange, guideRows, recommend, sanitizeGuide, suitsFor, type Candidate, type Guide } from "./lib/guide";
import { DEFAULT_BY_KEY, DEFAULT_GUIDES } from "./lib/guideDefaults";
import { makeCardLoader } from "./lib/products";
import { cleanSpecs, parseSpecs } from "./lib/specs";

// The guided finder ("Quel appareil pour moi ?"). Rules and scoring: convex/lib/guide.ts.

/** The stored guide, cleaned against its default; the default when nothing was saved. */
async function loadGuide(ctx: QueryCtx, key: string): Promise<Guide | null> {
  const base = DEFAULT_BY_KEY.get(key);
  if (!base) return null;
  const row = await ctx.db.query("guides").withIndex("by_key", (q) => q.eq("key", key)).first();
  return row ? sanitizeGuide(row.data, base) : base;
}

async function loadAll(ctx: QueryCtx) {
  const out: Guide[] = [];
  for (const d of DEFAULT_GUIDES) out.push((await loadGuide(ctx, d.key))!);
  return out.sort((a, b) => a.position - b.position);
}

type Cats = Map<string, Doc<"categories">>;
async function activeCategories(ctx: QueryCtx): Promise<Cats> {
  return new Map((await ctx.db.query("categories").collect()).filter((c) => c.isActive).map((c) => [c._id as string, c]));
}

/** Category ids searched by a guide: its categories and their sub-categories. */
function guideCategoryIds(g: Guide, cats: Cats) {
  const ids = new Set<string>();
  for (const c of cats.values()) {
    const parent = c.parentId ? cats.get(c.parentId) : undefined;
    if (g.categorySlugs.includes(c.slug) || (parent && g.categorySlugs.includes(parent.slug))) ids.add(c._id);
  }
  return ids;
}

function toCandidate(p: Doc<"products">, cats: Cats): Candidate {
  const c = p.categoryId ? cats.get(p.categoryId) : undefined;
  return {
    id: p._id,
    price: p.price,
    stock: p.stock,
    categorySlug: c?.slug ?? null,
    categoryName: c ? { fr: c.name, ar: c.nameAr || c.name } : null,
    specs: cleanSpecs(p.guideSpecs),
  };
}

async function guideProducts(ctx: QueryCtx, g: Guide, cats: Cats) {
  const ids = guideCategoryIds(g, cats);
  if (!ids.size) return [];
  return (await ctx.db.query("products").withIndex("by_status", (q) => q.eq("status", "ACTIVE")).collect()).filter((p) => p.categoryId && ids.has(p.categoryId));
}

const summary = (g: Guide, count: number) => ({ key: g.key, slug: g.slug, icon: g.icon, name: g.name, article: g.article, title: g.title, categorySlugs: g.categorySlugs, steps: g.questions.filter((q) => q.enabled).length, count });

/** Home tiles and menus: enabled guides with at least one product in stock. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const cats = await activeCategories(ctx);
    const out = [];
    for (const g of await loadAll(ctx)) {
      if (!g.enabled) continue;
      const count = (await guideProducts(ctx, g, cats)).filter((p) => p.stock > 0).length;
      if (count) out.push(summary(g, count));
    }
    return out;
  },
});

/** The guide as the finder needs it (texts in both languages; the browser picks one). */
export const byKey = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const g = await loadGuide(ctx, key);
    return g && g.enabled ? g : null;
  },
});

/** The 3 picks for a set of answers. Shared result URLs land here (noindex pages). */
export const result = query({
  args: { key: v.string(), answers: v.record(v.string(), v.string()) },
  handler: async (ctx, { key, answers }) => {
    const g = await loadGuide(ctx, key);
    if (!g || !g.enabled) return null;
    const clean = cleanAnswers(g, answers);
    const cats = await activeCategories(ctx);
    const products = await guideProducts(ctx, g, cats);
    const res = recommend(g, clean, products.map((p) => toCandidate(p, cats)));
    const byId = new Map(products.map((p) => [p._id as string, p]));
    const card = makeCardLoader(ctx);
    const picks = [];
    for (const pick of res.picks) {
      const doc = byId.get(pick.product.id);
      if (doc) picks.push({ kind: pick.kind, alsoCheapest: pick.alsoCheapest ?? false, fit: Math.round(pick.fit * 100) / 100, reasons: pick.reasons, product: await card(doc) });
    }
    return { answers: clean, picks, considered: res.considered, budgetRelaxed: res.budgetRelaxed, budget: res.budget, total: products.filter((p) => p.stock > 0).length };
  },
});

/** Buying-guide page /choisir/<slug>: the rule table with real product counts, and a few products. */
export const seoPage = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const g = (await loadAll(ctx)).find((x) => x.slug === slug && x.enabled);
    if (!g) return null;
    const cats = await activeCategories(ctx);
    const products = await guideProducts(ctx, g, cats);
    const candidates = products.map((p) => toCandidate(p, cats));
    const rows = guideRows(g).map(({ criterion, question, rows }) => ({
      criterionId: criterion.id,
      questionId: question!.id,
      rows: rows.map((r) => ({ answerId: r.answer.id, range: r.range, count: countInRange(candidates, criterion, r.range) })),
    }));
    const card = makeCardLoader(ctx);
    const featured = await Promise.all(
      products
        .filter((p) => p.stock > 0)
        .sort((a, b) => b.salesCount - a.salesCount || Number(Boolean(b.guideSpecs && Object.keys(b.guideSpecs).length)) - Number(Boolean(a.guideSpecs && Object.keys(a.guideSpecs).length)) || a.price - b.price)
        .slice(0, 8)
        .map(card),
    );
    const updatedAt = Math.max(0, ...products.map((p) => p.updatedAt));
    return { guide: g, rows, featured, inStock: products.filter((p) => p.stock > 0).length, updatedAt };
  },
});

/** Sitemap: buying-guide pages with products. */
export const sitemap = query({
  args: {},
  handler: async (ctx) => {
    const cats = await activeCategories(ctx);
    const out = [];
    for (const g of await loadAll(ctx)) {
      if (!g.enabled) continue;
      const products = (await guideProducts(ctx, g, cats)).filter((p) => p.stock > 0);
      if (products.length) out.push({ slug: g.slug, updatedAt: Math.max(...products.map((p) => p.updatedAt)), count: products.length });
    }
    return out;
  },
});

/** "Pour qui ?" on a product page: the guide of its category and who the product suits. */
export const forProduct = query({
  args: { productId: v.string() },
  handler: async (ctx, { productId }) => {
    const id = ctx.db.normalizeId("products", productId);
    const p = id ? await ctx.db.get(id) : null;
    if (!p || p.status !== "ACTIVE" || !p.categoryId) return null;
    const cats = await activeCategories(ctx);
    for (const g of await loadAll(ctx)) {
      if (!g.enabled || !guideCategoryIds(g, cats).has(p.categoryId)) continue;
      return { key: g.key, slug: g.slug, name: g.name, article: g.article, suits: suitsFor(g, toCandidate(p, cats)) };
    }
    return null;
  },
});

// ─── Admin ────────────────────────────────────────────────

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const cats = await activeCategories(ctx);
    const out = [];
    for (const g of await loadAll(ctx)) {
      const row = await ctx.db.query("guides").withIndex("by_key", (q) => q.eq("key", g.key)).first();
      const products = await guideProducts(ctx, g, cats);
      const withSpecs = products.filter((p) => p.guideSpecs && Object.keys(p.guideSpecs).length).length;
      out.push({ ...summary(g, products.length), enabled: g.enabled, steps: g.questions.filter((q) => q.enabled).length, withSpecs, updatedAt: row?.updatedAt ?? null });
    }
    return out;
  },
});

export const adminGet = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    await requireAdmin(ctx);
    const g = await loadGuide(ctx, key);
    if (!g) return null;
    const cats = [...(await activeCategories(ctx)).values()].map((c) => ({ slug: c.slug, name: c.name })).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    return { guide: g, categories: cats };
  },
});

export const save = mutation({
  args: { key: v.string(), data: v.any() },
  handler: async (ctx, { key, data }) => {
    await requireAdmin(ctx);
    const base = DEFAULT_BY_KEY.get(key);
    if (!base) fail("Guide inconnu.");
    const clean = sanitizeGuide(data, base);
    const row = await ctx.db.query("guides").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (row) await ctx.db.patch(row._id, { data: clean, updatedAt: Date.now() });
    else await ctx.db.insert("guides", { key, data: clean, updatedAt: Date.now() });
    return { ok: true };
  },
});

/** Back to the built-in rule table and texts. */
export const reset = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    await requireAdmin(ctx);
    const base = DEFAULT_BY_KEY.get(key);
    if (!base) fail("Guide inconnu.");
    const row = await ctx.db.query("guides").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (row) await ctx.db.patch(row._id, { data: base, updatedAt: Date.now() });
    return { ok: true };
  },
});

/** Stores the default guides that are not in the database yet (never overwrites an edited guide). */
export const seedDefaults = internalMutation({
  args: {},
  handler: async (ctx) => {
    let added = 0;
    for (const g of DEFAULT_GUIDES) {
      if (await ctx.db.query("guides").withIndex("by_key", (q) => q.eq("key", g.key)).first()) continue;
      await ctx.db.insert("guides", { key: g.key, data: g, updatedAt: Date.now() });
      added++;
    }
    return { added };
  },
});

/**
 * Reads the guide specs again from the name and spec lines, for products that have none
 * (or every product with {"all": true}, which overwrites Admin corrections):
 *   npx convex run guides:reparseSpecs
 */
export const reparseSpecs = internalMutation({
  args: { all: v.optional(v.boolean()) },
  handler: async (ctx, { all }) => {
    const cats = new Map((await ctx.db.query("categories").collect()).map((c) => [c._id as Id<"categories">, c.slug]));
    let updated = 0;
    for (const p of await ctx.db.query("products").collect()) {
      if (!all && p.guideSpecs && Object.keys(p.guideSpecs).length) continue;
      const guideSpecs = parseSpecs({ name: p.name, specs: p.specs, categorySlug: p.categoryId ? cats.get(p.categoryId) : null });
      await ctx.db.patch(p._id, { guideSpecs });
      updated++;
    }
    return { updated };
  },
});
