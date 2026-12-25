import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/**
 * Publishes imported Electro Darna drafts from the terminal (no admin session needed).
 *   npx convex run publishTools:publishImported '{"dryRun":true}'
 * Only DRAFT products that came from the import (sourceId) and are complete:
 * a category, at least one image, a price above 0 and stock above 0.
 * Undo: put the listed products back in draft from the admin product list.
 */
export const publishImported = internalMutation({
  args: { dryRun: v.boolean() },
  handler: async (ctx, { dryRun }) => {
    const drafts = await ctx.db
      .query("products")
      .withIndex("by_status", (q) => q.eq("status", "DRAFT"))
      .collect();
    const ready = [];
    const skipped: { slug: string; missing: string[] }[] = [];
    for (const p of drafts) {
      if (!p.sourceId) continue;
      const missing: string[] = [];
      if (!p.categoryId || !(await ctx.db.get(p.categoryId))) missing.push("category");
      if (!p.images?.length) missing.push("image");
      if (!(p.price > 0)) missing.push("price");
      if (!((p.stock ?? 0) > 0)) missing.push("stock");
      if (missing.length) skipped.push({ slug: p.slug, missing });
      else ready.push(p);
    }
    if (!dryRun) {
      const now = Date.now();
      for (const p of ready) await ctx.db.patch(p._id, { status: "ACTIVE", updatedAt: now });
    }
    return { dryRun, published: ready.length, skipped: skipped.length, skippedList: skipped, slugs: ready.map((p) => p.slug) };
  },
});
