import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalAction, internalQuery } from "./_generated/server";

/**
 * Sends each new order to the Electro Darna admin (one POST per order; the same number twice is not duplicated there).
 * Convex env: ELECTRODARNA_ORDERS_URL (full URL of its orders endpoint), ELECTRODARNA_ORDERS_KEY (this shop's own key).
 * Without them nothing is sent and the shop works as usual.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** Wait before each new try. After the last one, `resend` can still send the order. */
const RETRY_DELAYS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 12 * HOUR, 24 * HOUR];
const RESEND_PAGE = 100;
const RESEND_SPACING_MS = 200;

/** The shop stores centimes, Electro Darna expects MAD. */
const mad = (centimes: number) => centimes / 100;

export function toDarnaOrder(o: Doc<"orders">) {
  return {
    number: o.number,
    createdAt: o._creationTime,
    customer: {
      name: o.fullName,
      phone: o.phone,
      city: o.city,
      address: o.address,
      ...(o.email ? { email: o.email } : {}),
      ...(o.customerNote ? { note: o.customerNote } : {}),
    },
    items: o.items.map((i) => ({
      name: i.name,
      ...(i.sku ? { sku: i.sku } : {}),
      quantity: i.quantity,
      unitPrice: mad(i.unitPrice),
      lineTotal: mad(i.lineTotal),
    })),
    subtotal: mad(o.subtotal),
    discount: 0, // this shop has no discounts: total = subtotal + shippingFee
    deliveryFee: mad(o.shippingFee),
    total: mad(o.total),
    paymentMethod: "cod", // the only method of the shop (CASH_ON_DELIVERY)
  };
}

export const read = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const order = await ctx.db.get(orderId);
    return order ? toDarnaOrder(order) : null;
  },
});

export const send = internalAction({
  args: { orderId: v.id("orders"), attempt: v.optional(v.number()) },
  handler: async (ctx, { orderId, attempt = 0 }): Promise<void> => {
    const url = process.env.ELECTRODARNA_ORDERS_URL;
    const key = process.env.ELECTRODARNA_ORDERS_KEY;
    if (!url || !key) {
      console.log("Electro Darna: ELECTRODARNA_ORDERS_URL / ELECTRODARNA_ORDERS_KEY not set, order not sent.");
      return;
    }
    const body: ReturnType<typeof toDarnaOrder> | null = await ctx.runQuery(internal.darnaOrders.read, { orderId });
    if (!body) return;

    let problem: string;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) return;
      if (res.status === 400) {
        // The same body would be refused again: no retry.
        const text = await res.text().catch(() => "");
        console.error(`Electro Darna refused order ${body.number}: ${text.slice(0, 300)}`);
        return;
      }
      problem = `status ${res.status}`;
    } catch (e) {
      problem = e instanceof Error ? e.name : "network error";
    }

    if (attempt >= RETRY_DELAYS.length) {
      console.error(`Electro Darna: order ${body.number} not sent after ${attempt + 1} tries (${problem}).`);
      return;
    }
    await ctx.scheduler.runAfter(RETRY_DELAYS[attempt], internal.darnaOrders.send, { orderId, attempt: attempt + 1 });
  },
});

export const idsSince = internalQuery({
  args: { since: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { since, cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db
      .query("orders")
      .withIndex("by_creation_time", (q) => q.gte("_creationTime", since))
      .paginate({ numItems: RESEND_PAGE, cursor });
    return { ids: page.map((o) => o._id), isDone, continueCursor };
  },
});

/** Sends again every order created since `since` (ms), e.g. those placed before the keys were set. Safe to repeat. */
export const resend = internalAction({
  args: { since: v.number() },
  handler: async (ctx, { since }): Promise<{ scheduled: number }> => {
    let scheduled = 0;
    let cursor: string | null = null;
    for (;;) {
      const res: { ids: Id<"orders">[]; isDone: boolean; continueCursor: string } = await ctx.runQuery(internal.darnaOrders.idsSince, { since, cursor });
      for (const orderId of res.ids) await ctx.scheduler.runAfter(RESEND_SPACING_MS * scheduled++, internal.darnaOrders.send, { orderId });
      if (res.isDone) return { scheduled };
      cursor = res.continueCursor;
    }
  },
});
