import { describe, expect, it } from "vitest";
import type { Doc, Id } from "../convex/_generated/dataModel";
import { toDarnaOrder } from "../convex/darnaOrders";

const order: Doc<"orders"> = {
  _id: "o1" as Id<"orders">,
  _creationTime: 1798250000000,
  number: "ME261226-AB12",
  status: "PENDING",
  paymentMethod: "CASH_ON_DELIVERY",
  paymentStatus: "UNPAID",
  fullName: "Client Test",
  phone: "0600000000",
  city: "Casablanca",
  address: "1 rue Test",
  subtotal: 403998,
  shippingFee: 4000,
  total: 407998,
  items: [{ name: "Four 60L", sku: "FOUR-60", unitPrice: 201999, quantity: 2, lineTotal: 403998 }],
  accessToken: "secret-token",
  updatedAt: 1798250000000,
};

describe("toDarnaOrder", () => {
  it("converts centimes to MAD and sends only the agreed fields", () => {
    expect(toDarnaOrder(order)).toStrictEqual({
      number: "ME261226-AB12",
      createdAt: 1798250000000,
      customer: { name: "Client Test", phone: "0600000000", city: "Casablanca", address: "1 rue Test" },
      items: [{ name: "Four 60L", sku: "FOUR-60", quantity: 2, unitPrice: 2019.99, lineTotal: 4039.98 }],
      subtotal: 4039.98,
      discount: 0,
      deliveryFee: 40,
      total: 4079.98,
      paymentMethod: "cod",
    });
  });
  it("adds the email and the customer's note, never the internal note", () => {
    const { customer } = toDarnaOrder({ ...order, email: "client@example.com", customerNote: "Appeler avant", internalNote: "privé" });
    expect(customer).toMatchObject({ email: "client@example.com", note: "Appeler avant" });
    expect(JSON.stringify(customer)).not.toContain("privé");
  });
  it("leaves out an empty SKU", () => {
    expect(toDarnaOrder({ ...order, items: [{ ...order.items[0], sku: "" }] }).items[0]).not.toHaveProperty("sku");
  });
});
