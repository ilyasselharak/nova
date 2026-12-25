import { describe, expect, it } from "vitest";
import { cleanAnswers, FIT_OK, recommend, sanitizeGuide, scoreProducts, suitsFor, type Answers, type Candidate, type Guide } from "../convex/lib/guide";
import { DEFAULT_BY_KEY, DEFAULT_GUIDES } from "../convex/lib/guideDefaults";
import { hasSpec, parseSpecs, type ProductSpecs } from "../convex/lib/specs";

let n = 0;
/** A candidate built from a REAL product name, its specs read by the same parser as the import. */
function product(name: string, priceDh: number, categorySlug: string, extra: Partial<Candidate> = {}): Candidate {
  return { id: `p${++n}`, price: priceDh * 100, stock: 5, categorySlug, categoryName: { fr: categorySlug, ar: categorySlug }, specs: parseSpecs({ name, categorySlug }), ...extra };
}
const g = (key: string) => DEFAULT_BY_KEY.get(key)!;

/** Every reason must come from a spec the product really has (or the price). */
function assertHonest(guide: Guide, answers: Answers, products: Candidate[]) {
  const r = recommend(guide, answers, products);
  for (const pick of r.picks) {
    for (const reason of pick.reasons) {
      if (reason.spec === "price" || reason.spec === "category") continue;
      expect(hasSpec(pick.product.specs, reason.spec), `${reason.fr} on ${pick.product.id}`).toBe(true);
      expect(reason.fr).not.toMatch(/\{|undefined|NaN/);
      expect(reason.ar).not.toMatch(/\{|undefined|NaN/);
    }
    expect(pick.reasons.length).toBeLessThanOrEqual(3);
  }
  return r;
}

const CATALOG: Record<string, { answers: Answers; items: Candidate[] }> = {
  refrigerateur: {
    answers: { foyer: "3-4", cuisine: "moyenne", courses: "semaine", priorite: "capacite" },
    items: [
      product("Réfrigérateur ALASKA ALKRFG-26 260L Inox", 2700, "refrigerateurs"),
      product("Réfrigérateur Alaska 150 Litres 2 Portes Silver", 1999, "refrigerateurs"),
      product("Réfrigérateur combiné 333 L A++ Door Cooling", 6100, "refrigerateurs"),
      product("Réfrigérateur 300 L A+", 3200, "refrigerateurs"),
      product("Mini Bar KENZ 44 Litres KB-7543", 1199, "refrigerateurs"),
      product("Réfrigérateur Alaska Silver", 1500, "refrigerateurs"),
    ],
  },
  "machine-a-laver": {
    answers: { foyer: "5+", frequence: "quotidien", priorite: "facilite" },
    items: [
      product("Machine à laver automatique ALASKA 12kg", 1999, "machines-a-laver"),
      product("Machine à Laver Automatique Golden Star 12KG Noir", 2399, "machines-a-laver"),
      product("Machine à laver LG 13 kg semi-automatique double bac", 2399, "machines-a-laver"),
      product("Machine à laver automatique AZATECH 10 KG A+++", 2999, "machines-a-laver"),
      product("Machine à Laver Semi-Automatique Alaska 2,5 KG", 499, "machines-a-laver"),
    ],
  },
  cuisson: {
    answers: { foyer: "3-4", cuisine: "moyenne", repas: "quotidien", priorite: "prix" },
    items: [
      product("Plaque de cuisson encastrable VENEZIA 4 feux à gaz Inox", 849, "plaques-de-cuisson"),
      product("Réchaud à gaz Venezia 4 feux Inox", 429, "plaques-de-cuisson"),
      product("Plaque Active Chef 5 feux 70 cm Inox", 1499, "plaques-de-cuisson"),
      product("Active chef Plaque de cuisson à gaz encastrable inox 4 feux 60cm", 1199, "plaques-de-cuisson"),
      product("Plaque de cuisson inox 1 feu électrique 500w", 99, "plaques-de-cuisson"),
    ],
  },
  four: {
    answers: { foyer: "3-4", usage: "patisserie", priorite: "facilite" },
    items: [
      product("Four 60L Itimat double glasse", 1400, "fours"),
      product("Four électrique ITIMAT 50L – Double vitrage", 1299, "fours"),
      product("Four électrique DeHäuse 70L 2200W Turbo avec ventilateur", 1599, "fours"),
      product("Four électrique 55L 1800W avec ventilateur", 1999, "fours"),
      product("Four Électrique MACLAY 45L Inox", 999, "fours"),
      product("Four électrique 60L 1600W chaleur tournante", 1299, "fours"),
    ],
  },
  "micro-ondes": {
    answers: { foyer: "3-4", usage: "grill", priorite: "facilite" },
    items: [
      product("Micro-ondes Grill-20L 5 niveaux de puissance", 1049, "micro-ondes"),
      product("Micro-ondes 23L", 899, "micro-ondes"),
      product("Micro-ondes 25L grill inox", 1499, "micro-ondes"),
      product("Micro-ondes 28 L grill digital", 1799, "micro-ondes"),
    ],
  },
  "climatiseur-chauffage": {
    answers: { besoin: "froid", piece: "p25", duree: "journee", priorite: "energie" },
    items: [
      product("Climatiseur Split Mural Smart Inverter 12000 BTU - Refroidissement et chauffage", 3899, "climatiseurs"),
      product("Climatiseur Portable Smart 9000 BTU 4 en 1 – Froid, Chauffage", 3700, "climatiseurs"),
      product("Climatiseur Split Mural Smart Inverter 18000 BTU - Refroidissement et chauffage", 5299, "climatiseurs"),
      product("Climatiseur Split 12000 BTU", 3399, "climatiseurs"),
      product("Climatiseur Split Inverter 12000 BTU WIFI", 4599, "climatiseurs"),
      product("Chauffage Électrique Quartz SONIC 1200W", 299, "chauffages"),
    ],
  },
  "chauffe-eau": {
    answers: { foyer: "3-4", energie: "electrique", priorite: "capacite" },
    items: [
      product("Chauffe-Eau Électrique DAIKO 35 Litres 1500W", 1249, "chauffe-eau"),
      product("Chauffe-Eau Électrique BOSCH CBE50 50L – Vertical 1500W", 1750, "chauffe-eau"),
      product("Chauffe-Eau Électrique 80L 2000W", 2300, "chauffe-eau"),
      product("Chauffe-Eau Électrique 60 L", 1600, "chauffe-eau"),
      product("Chauffe-Eau à Gaz KOLN 6 Litres", 999, "chauffe-eau"),
    ],
  },
  televiseur: {
    answers: { distance: "d3", usage: "streaming", priorite: "prix" },
    items: [
      product("Xiaomi TV A Series 43 pouces Smart Google TV Full HD", 2649, "televiseurs"),
      product("TV Daiko 43 Pouces Smart Google TV FHD", 2400, "televiseurs"),
      product("Smart TV ITEL 50 Pouces QLED 4K UHD L5060N", 2599, "televiseurs"),
      product("TV QLED 50 Pouces 4K Google TV 120Hz Gaming", 3800, "televiseurs"),
      product("TV Concord 32 Pouces Smart TV HDR", 1350, "televiseurs"),
      product("Xiaomi TV A 50 2026", 3499, "televiseurs"),
    ],
  },
  "lave-vaisselle": {
    answers: { foyer: "3-4", cuisine: "moyenne", priorite: "energie" },
    items: [
      product("Lave-vaisselle SINKEN 12 couverts Silver A++", 2299, "lave-vaisselle"),
      product("LAVE VAISSELLE WHIRLPOOL 13 COUVERTS 5 PROGRAMMES A+ INOX", 3999, "lave-vaisselle"),
      product("Lave-vaisselle compact Schneider 6 couverts Silver", 2499, "lave-vaisselle"),
      product("Lave-vaisselle 10 couverts A+", 2100, "lave-vaisselle"),
      product("Lave-vaisselle 13 couverts A+++", 4800, "lave-vaisselle"),
    ],
  },
  "petit-electromenager": {
    answers: { besoin: "frire", foyer: "3-4", usage: "regulier", priorite: "capacite" },
    items: [
      product("Air Fryer Hatch 10L 2200W Inox", 1199, "friteuses-sans-huile"),
      product("Air Fryer friteuse sans huile ,6 litres, 2400 w, 6 fonctions", 799, "friteuses-sans-huile"),
      product("Friteuse à air digitale multifonctions 9L", 1000, "friteuses-sans-huile"),
      product("Friteuse sans huile 5L 1500W", 650, "friteuses-sans-huile"),
      product("Blender Moulinex PerfectMix+ 2L – 1200W", 1299, "blenders-mixeurs"),
    ],
  },
};

describe("default guides", () => {
  it("cover the 10 categories with 3 to 5 steps each", () => {
    expect(DEFAULT_GUIDES.map((x) => x.key)).toHaveLength(10);
    for (const guide of DEFAULT_GUIDES) {
      const steps = guide.questions.filter((q) => q.enabled).length;
      expect(steps, guide.key).toBeGreaterThanOrEqual(3);
      expect(steps, guide.key).toBeLessThanOrEqual(5);
      for (const c of guide.criteria) if (c.question) expect(guide.questions.some((q) => q.id === c.question), `${guide.key}/${c.id}`).toBe(true);
    }
  });
});

describe.each(Object.entries(CATALOG))("guide %s", (key, { answers, items }) => {
  const guide = g(key);
  it("gives the 3 picks: best, cheapest, premium", () => {
    const r = assertHonest(guide, answers, items);
    expect(r.picks.map((p) => p.kind)).toEqual(["best", "cheapest", "premium"]);
    const [best, cheap, premium] = r.picks;
    expect(cheap.product.price).toBeLessThan(best.product.price);
    expect(premium.product.price).toBeGreaterThan(best.product.price);
    expect(new Set(r.picks.map((p) => p.product.id)).size).toBe(3);
    expect(cheap.fit).toBeGreaterThanOrEqual(FIT_OK);
    for (const p of r.picks) expect(p.reasons.length, `${key} ${p.kind}`).toBeGreaterThanOrEqual(1);
  });
  it("never mentions a missing spec, whatever the answers", () => {
    for (const q of guide.questions) for (const a of q.answers) assertHonest(guide, { ...answers, [q.id]: a.id }, items);
  });
});

describe("scoring rules", () => {
  it("ranks a product with a missing spec below one that meets it", () => {
    const known = product("Réfrigérateur 300 L", 2500, "refrigerateurs");
    const unknown = product("Réfrigérateur sans fiche", 2500, "refrigerateurs");
    const ranked = scoreProducts(g("refrigerateur"), { foyer: "3-4" }, [unknown, known]);
    expect(ranked[0].product.id).toBe(known.id);
    expect(ranked[1].met).toHaveLength(0);
  });
  it("gives the best choice 2 or 3 reasons when its specs meet several rules", () => {
    const r = recommend(g("refrigerateur"), CATALOG.refrigerateur.answers, CATALOG.refrigerateur.items);
    expect(r.picks[0].reasons.length).toBeGreaterThanOrEqual(2);
    expect(r.picks[0].reasons.length).toBeLessThanOrEqual(3);
  });
  it("writes the reason from the product's own capacity and the answer", () => {
    const big = product("Réfrigérateur 450 L", 5000, "refrigerateurs");
    const r = recommend(g("refrigerateur"), { foyer: "5+" }, [big]);
    expect(r.picks[0].reasons[0].fr).toBe("450 L : assez grand pour une famille de 5 personnes ou plus");
  });
  it("leaves out what is out of stock or clearly not asked", () => {
    const heater = product("Chauffage Électrique Quartz SONIC 1200W", 299, "chauffages");
    const ac = product("Climatiseur Split 12000 BTU", 3399, "climatiseurs");
    const r = recommend(g("climatiseur-chauffage"), { besoin: "chaud", piece: "p15" }, [ac, heater]);
    expect(r.picks.map((p) => p.product.id)).toEqual([heater.id]);
    const gone = { ...heater, stock: 0 };
    expect(recommend(g("climatiseur-chauffage"), { besoin: "chaud" }, [gone]).picks).toEqual([]);
  });
  it("applies the budget, and says so when nothing fits it", () => {
    const items = CATALOG.refrigerateur.items;
    const r = recommend(g("refrigerateur"), { foyer: "3-4", budget: "max-2000" }, items);
    expect(r.picks.every((p) => p.product.price <= 200000)).toBe(true);
    expect(r.budgetRelaxed).toBe(false);
    const none = recommend(g("refrigerateur"), { foyer: "3-4", budget: "max-2000" }, items.filter((p) => p.price > 200000));
    expect(none.budgetRelaxed).toBe(true);
    expect(none.picks[0].reasons.some((x) => x.criterionId === "budget")).toBe(false);
  });
  it("the price priority makes the best choice cheaper", () => {
    const items = CATALOG.refrigerateur.items;
    const cap = recommend(g("refrigerateur"), { foyer: "3-4", priorite: "capacite" }, items).picks[0];
    const price = recommend(g("refrigerateur"), { foyer: "3-4", priorite: "prix" }, items).picks[0];
    expect(price.product.price).toBeLessThanOrEqual(cap.product.price);
  });
  it("ignores unknown answers", () => {
    expect(cleanAnswers(g("televiseur"), { distance: "d3", usage: "<script>", x: "1" })).toEqual({ distance: "d3" });
  });
});

describe("suitsFor (Pour qui ?)", () => {
  it("lists who the product suits, from its own specs", () => {
    const s = suitsFor(g("refrigerateur"), product("Réfrigérateur ALASKA 260L", 2700, "refrigerateurs"));
    expect(s.map((x) => x.fr)).toContain("260 L : assez grand pour 3 ou 4 personnes");
    expect(s.find((x) => x.question === "cuisine")?.fr).toBe("260 L : un format qui va dans une cuisine moyenne ou une grande cuisine");
  });
  it("does not name the least demanding answer when the limits are floors", () => {
    const s = suitsFor(g("machine-a-laver"), product("Machine à laver automatique ALASKA 8.5kg", 1699, "machines-a-laver"));
    expect(s.find((x) => x.question === "frequence")?.fr).toBe("8,5 kg : moins de cycles pour des lessives fréquentes");
  });
  it("says nothing when the spec is missing", () => {
    expect(suitsFor(g("refrigerateur"), product("Réfrigérateur Alaska Silver", 1500, "refrigerateurs"))).toEqual([]);
  });
  it("uses the right figure for each kind of product", () => {
    const s = suitsFor(g("climatiseur-chauffage"), product("Climatiseur Split 9000 BTU", 3000, "climatiseurs"));
    expect(s.map((x) => x.question)).toEqual(["besoin", "piece"]);
    expect(s[1].answers).toEqual(["p15", "p25"]);
  });
});

describe("sanitizeGuide (Admin)", () => {
  const base = g("refrigerateur");
  it("keeps the edited texts, weights and ranges", () => {
    const edited = structuredClone(base) as Guide;
    edited.criteria[0].weight = 7;
    edited.criteria[0].ranges = { "1-2": { min: 100, max: 220 }, bogus: { min: 1 } };
    edited.questions[0].answers[0].label = { fr: "Seul ou à deux", ar: "وحدي أو اثنان" };
    const out = sanitizeGuide(edited, base);
    expect(out.criteria[0].weight).toBe(7);
    expect(out.criteria[0].ranges).toEqual({ "1-2": { min: 100, max: 220 } });
    expect(out.questions[0].answers[0].label.fr).toBe("Seul ou à deux");
  });
  it("cannot change the structure: kinds, specs and roles come from the default", () => {
    const evil = structuredClone(base) as Record<string, unknown> & Guide;
    evil.criteria[0] = { ...evil.criteria[0], spec: "btu", kind: "match", weight: 999 };
    evil.questions[3] = { ...evil.questions[3], role: "criteria", answers: [] };
    const out = sanitizeGuide(evil, base);
    expect(out.criteria[0].spec).toBe("capacityL");
    expect(out.criteria[0].kind).toBe("range");
    expect(out.criteria[0].weight).toBe(10);
    expect(out.questions[3].role).toBe("priority");
    expect(out.questions[3].answers.map((a) => a.id)).toEqual(["prix", "capacite", "energie", "facilite"]);
  });
});

export type _Unused = ProductSpecs;
