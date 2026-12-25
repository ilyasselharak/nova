/**
 * The guided finder ("Quel appareil pour moi ?"): rule tables, scoring and the 3 picks.
 *
 * A guide asks 3–5 plain questions. Each criterion of its rule table turns one answer into a spec
 * range ("5 personnes ou plus" → capacityL ≥ 400) with a weight. A product is scored on what its
 * structured specs (convex/lib/specs.ts) really say:
 *   - a spec inside the range scores 1, outside it scores less the further away it is;
 *   - a MISSING spec scores 0, so the product is ranked lower, and no reason ever mentions it.
 * Reasons are built only from criteria the product fully meets, with its own values.
 * Pure functions, unit-tested in tests/guide.test.ts.
 */
import { formatSpec, hasSpec, type Locale, type ProductSpecs, type SpecKey } from "./specs";

export type L10n = { fr: string; ar: string };
export type Group = "fit" | "capacity" | "energy" | "ease";
export const GROUPS: Group[] = ["fit", "capacity", "energy", "ease"];

export type GuideAnswer = {
  id: string;
  label: L10n;
  /** How the answer reads inside a sentence ("pour 5 personnes ou plus"). Empty = label. */
  phrase?: L10n;
  /** Budget answers: the maximum price in dirhams. */
  maxPrice?: number;
  /** Priority answers: weight multipliers by group, and for the price ("price"). */
  boost?: Partial<Record<Group | "price", number>>;
};

export type GuideQuestion = {
  id: string;
  /** criteria: feeds the rule table; priority: changes the weights; budget: a maximum price. */
  role: "criteria" | "priority" | "budget";
  title: L10n;
  help?: L10n;
  enabled: boolean;
  /** Can be skipped ("Passer"). */
  optional?: boolean;
  answers: GuideAnswer[];
};

export type Range = { min?: number; max?: number };

export type Criterion = {
  id: string;
  enabled: boolean;
  /** What is being checked, in plain words (admin and buying-guide pages). */
  label: L10n;
  group: Group;
  /** range: a figure between min and max; match: a value among the wanted ones; energy: the energy class. */
  kind: "range" | "match" | "energy";
  spec: SpecKey | "category";
  /** The question whose answer chooses the range. Empty = always checked. */
  question?: string;
  weight: number;
  /** range: per answer id. An answer without a range does not check this criterion. */
  ranges?: Record<string, Range>;
  /** match: wanted values per answer id ("*" = whatever the answer). Booleans are "true"/"false". */
  wants?: Record<string, string[]>;
  /** match: a product that clearly does not match is left out (an unknown value is only ranked lower). */
  hard?: boolean;
  /** Only checked for products whose spec is one of these values (e.g. BTU only for air conditioners). */
  when?: { spec: SpecKey | "category"; in: string[] };
  /** Reason shown with a pick. {value} = the product's own value, {answer} = the shopper's answer. */
  reason: L10n;
  /** Buying-guide page: the question it answers ("Quelle capacité pour {answer} ?") and a plain explanation. */
  seoQuestion?: L10n;
  advice?: L10n;
};

export type Guide = {
  key: string;
  enabled: boolean;
  position: number;
  icon: string;
  /** Category slugs searched (their sub-categories too). */
  categorySlugs: string[];
  /** "Réfrigérateur" (tile), "un réfrigérateur" (in "Je cherche un…"). */
  name: L10n;
  article: L10n;
  /** Buying-guide page. */
  slug: string;
  title: L10n;
  intro: L10n;
  metaDescription?: L10n;
  questions: GuideQuestion[];
  criteria: Criterion[];
  texts: {
    /** {price} = the price. */
    cheapest: L10n;
    /** {price}, {budget}. */
    budget: L10n;
  };
};

export type Answers = Record<string, string>;

/** What the scoring needs to know about a product. */
export type Candidate = {
  id: string;
  /** Centimes (MAD × 100). */
  price: number;
  stock: number;
  categorySlug: string | null;
  categoryName?: L10n | null;
  specs: ProductSpecs;
};

export type Reason = { criterionId: string; spec: SpecKey | "category" | "price"; fr: string; ar: string };

export type Scored = {
  product: Candidate;
  /** 0..1: how well the specs match the answers. */
  fit: number;
  /** 0..1: fit and price together, as weighted by the priority answer. */
  total: number;
  /** Criteria fully met, best weight first. */
  met: { criterion: Criterion; weight: number; answer?: GuideAnswer }[];
};

export type PickKind = "best" | "cheapest" | "premium";
export type Pick = { kind: PickKind; product: Candidate; fit: number; reasons: Reason[]; alsoCheapest?: boolean };

/** A product must reach this fit to be offered as "Moins cher" or "Haut de gamme". */
export const FIT_OK = 0.6;
export const MAX_REASONS = 3;

// ─── Helpers ──────────────────────────────────────────────

export const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
const tr = (l: L10n | undefined, locale: Locale) => (l ? (locale === "ar" ? l.ar || l.fr : l.fr) : "");
export const answerPhrase = (a: GuideAnswer, locale: Locale) => tr(a.phrase && (a.phrase.fr || a.phrase.ar) ? a.phrase : a.label, locale);

export const activeQuestions = (g: Guide) => g.questions.filter((q) => q.enabled && q.answers.length);

function specValue(c: Candidate, spec: SpecKey | "category"): string | number | boolean | undefined {
  if (spec === "category") return c.categorySlug ?? undefined;
  return c.specs[spec];
}
const asText = (v: string | number | boolean) => String(v);

export function priceDh(centimes: number, locale: Locale) {
  const int = String(Math.round(centimes / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  return `${int}\u00a0${locale === "ar" ? "درهم" : "DH"}`;
}

function valueText(c: Candidate, spec: SpecKey | "category", locale: Locale) {
  if (spec === "category") return tr(c.categoryName ?? undefined, locale);
  return formatSpec(spec, c.specs, locale);
}

/** Keeps only answers to questions that exist, with answers that exist. */
export function cleanAnswers(g: Guide, input: Record<string, unknown>): Answers {
  const out: Answers = {};
  for (const q of activeQuestions(g)) {
    const v = input[q.id];
    if (typeof v === "string" && q.answers.some((a) => a.id === v)) out[q.id] = v;
  }
  return out;
}

const answerOf = (g: Guide, answers: Answers, qid?: string) => {
  if (!qid) return undefined;
  const q = g.questions.find((x) => x.id === qid && x.enabled);
  return q?.answers.find((a) => a.id === answers[qid]);
};

function boosts(g: Guide, answers: Answers) {
  const out: Record<Group | "price", number> = { fit: 1, capacity: 1, energy: 1, ease: 1, price: 1 };
  for (const q of activeQuestions(g)) {
    if (q.role !== "priority") continue;
    const a = q.answers.find((x) => x.id === answers[q.id]);
    for (const [k, f] of Object.entries(a?.boost ?? {})) if (typeof f === "number" && f > 0) out[k as Group | "price"] *= f;
  }
  return out;
}

export function budgetOf(g: Guide, answers: Answers): number | null {
  for (const q of activeQuestions(g)) {
    if (q.role !== "budget") continue;
    const a = q.answers.find((x) => x.id === answers[q.id]);
    if (a?.maxPrice && a.maxPrice > 0) return a.maxPrice;
  }
  return null;
}

/** Score of a figure against a range: 1 inside, lower the further away (too small costs more than too big). */
export function rangeScore(v: number, r: Range) {
  if (r.min != null && v < r.min) return Math.max(0, 1 - ((r.min - v) / r.min) * 1.5);
  if (r.max != null && v > r.max) return Math.max(0.2, 1 - (v - r.max) / r.max);
  return 1;
}

const ENERGY_RANK: Record<string, number> = { "A+++": 1, "A++": 0.85, "A+": 0.7, A: 0.55, B: 0.4, C: 0.3, D: 0.2 };
export const energyScore = (v: string) => ENERGY_RANK[v] ?? 0.1;

type Active = { criterion: Criterion; weight: number; answer?: GuideAnswer; range?: Range; wanted?: string[] };

/** The criteria that apply to these answers, with their boosted weight. */
function activeCriteria(g: Guide, answers: Answers): Active[] {
  const b = boosts(g, answers);
  const out: Active[] = [];
  for (const c of g.criteria) {
    if (!c.enabled || !(c.weight > 0)) continue;
    const answer = answerOf(g, answers, c.question);
    if (c.question && !answer) continue;
    const weight = c.weight * b[c.group];
    if (c.kind === "range") {
      const range = answer ? c.ranges?.[answer.id] : c.ranges?.["*"];
      if (!range || (range.min == null && range.max == null)) continue;
      out.push({ criterion: c, weight, answer, range });
    } else if (c.kind === "match") {
      const wanted = (answer && c.wants?.[answer.id]) || c.wants?.["*"];
      if (!wanted?.length) continue;
      out.push({ criterion: c, weight, answer, wanted });
    } else {
      out.push({ criterion: c, weight, answer });
    }
  }
  return out;
}

const applies = (c: Criterion, p: Candidate) => {
  if (!c.when) return true;
  const v = specValue(p, c.when.spec);
  return v !== undefined && c.when.in.includes(asText(v));
};

/** Left out: over budget, out of stock, or clearly not what was asked (a hard criterion). */
function excluded(p: Candidate, act: Active[], budget: number | null) {
  if (p.stock <= 0) return true;
  if (budget != null && p.price > budget * 100) return true;
  for (const a of act) {
    if (a.criterion.kind !== "match" || !a.criterion.hard || !applies(a.criterion, p)) continue;
    const v = specValue(p, a.criterion.spec);
    if (v !== undefined && !a.wanted!.includes(asText(v))) return true;
  }
  return false;
}

// ─── Scoring ──────────────────────────────────────────────

export function scoreProducts(g: Guide, answers: Answers, products: Candidate[], opts: { ignoreBudget?: boolean } = {}): Scored[] {
  const act = activeCriteria(g, answers);
  const budget = opts.ignoreBudget ? null : budgetOf(g, answers);
  const pool = products.filter((p) => !excluded(p, act, budget));
  if (!pool.length) return [];
  const prices = pool.map((p) => p.price);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const priceW = boosts(g, answers).price;

  const scored = pool.map((p) => {
    let total = 0;
    let got = 0;
    const met: Scored["met"] = [];
    for (const a of act) {
      if (!applies(a.criterion, p)) continue;
      total += a.weight;
      const v = specValue(p, a.criterion.spec);
      // Unknown: no points, no reason.
      if (v === undefined) continue;
      let s = 0;
      if (a.criterion.kind === "range") s = typeof v === "number" ? rangeScore(v, a.range!) : 0;
      else if (a.criterion.kind === "match") s = a.wanted!.includes(asText(v)) ? 1 : 0;
      else s = typeof v === "string" ? energyScore(v) : 0;
      got += a.weight * s;
      const fullyMet = a.criterion.kind === "energy" ? s >= 0.7 : s >= 0.999;
      if (fullyMet) met.push({ criterion: a.criterion, weight: a.weight, answer: a.answer });
    }
    const fit = total > 0 ? got / total : 0;
    const priceScore = hi > lo ? 1 - (p.price - lo) / (hi - lo) : 1;
    return { product: p, fit, total: (got + priceW * priceScore) / (total + priceW), met: met.sort((x, y) => y.weight - x.weight) };
  });
  return scored.sort((a, b) => b.total - a.total || b.fit - a.fit || a.product.price - b.product.price);
}

/** A met criterion as a sentence, in both languages, with the product's own value. */
function criterionReason(m: Scored["met"][number], p: Candidate): Reason | null {
  const spec = m.criterion.spec;
  if (spec !== "category" && !hasSpec(p.specs, spec)) return null;
  const make = (locale: Locale) => {
    const value = valueText(p, spec, locale);
    if (!value) return "";
    return fill(tr(m.criterion.reason, locale), { value, answer: m.answer ? answerPhrase(m.answer, locale) : "" }).trim();
  };
  const fr = make("fr");
  const ar = make("ar");
  return fr && ar ? { criterionId: m.criterion.id, spec, fr, ar } : null;
}

function specReasons(s: Scored, limit: number): Reason[] {
  const out: Reason[] = [];
  const seen = new Set<string>();
  for (const m of s.met) {
    if (out.length >= limit) break;
    const r = criterionReason(m, s.product);
    if (!r || seen.has(r.fr)) continue;
    seen.add(r.fr);
    out.push(r);
  }
  return out;
}

const priceReason = (g: Guide, key: "cheapest" | "budget", p: Candidate, budget?: number): Reason => ({
  criterionId: key,
  spec: "price",
  fr: fill(g.texts[key].fr, { price: priceDh(p.price, "fr"), budget: budget ? priceDh(budget * 100, "fr") : "" }),
  ar: fill(g.texts[key].ar || g.texts[key].fr, { price: priceDh(p.price, "ar"), budget: budget ? priceDh(budget * 100, "ar") : "" }),
});

export type GuideResult = {
  picks: Pick[];
  /** Products that could be compared (in stock, in the categories, within the budget). */
  considered: number;
  /** Nothing within the budget: the picks were made without it. */
  budgetRelaxed: boolean;
  budget: number | null;
};

/**
 * The 3 picks:
 *  - "Meilleur choix": the best total (fit and price as weighted by the priority).
 *  - "Moins cher": the cheapest product that fits well enough, cheaper than the best choice.
 *  - "Haut de gamme": the best-fitting product priced above the best choice.
 * A slot stays empty when the catalog has nothing honest to put in it.
 */
export function recommend(g: Guide, answers: Answers, products: Candidate[]): GuideResult {
  let budget = budgetOf(g, answers);
  let ranked = scoreProducts(g, answers, products);
  let budgetRelaxed = false;
  if (!ranked.length && budget != null) {
    ranked = scoreProducts(g, answers, products, { ignoreBudget: true });
    budgetRelaxed = ranked.length > 0;
    budget = budgetRelaxed ? budget : null;
  }
  if (!ranked.length) return { picks: [], considered: 0, budgetRelaxed: false, budget };

  // Products that suit well enough; ranked by total (fit and price as weighted by the priority).
  const fitting = ranked.filter((r) => r.fit >= FIT_OK);
  const ok = fitting.length ? fitting : [ranked[0]];
  let best: Scored = ok[0];
  let cheapest: Scored | undefined = ok.filter((r) => r !== best && r.product.price < best.product.price).sort((a, b) => a.product.price - b.product.price || b.fit - a.fit)[0];
  if (!cheapest) {
    // The best balance is also the cheapest: it becomes "Moins cher", and the next best balance
    // takes "Meilleur choix", when there is enough choice for three honest slots.
    const others = ok.filter((r) => r !== best && r.product.price > best.product.price);
    if (others.length >= 2) {
      cheapest = best;
      best = others[0];
    }
  }
  const above = (r: Scored) => r !== best && r !== cheapest && r.product.price > best.product.price;
  let premium = ok.filter(above).sort((a, b) => b.fit - a.fit || b.product.price - a.product.price)[0];
  if (!premium) {
    // Nothing above the best balance: it becomes "Haut de gamme", and the best of the products
    // between the cheapest and it takes "Meilleur choix".
    const mids = ok.filter((r) => r !== best && r !== cheapest && r.product.price < best.product.price && (!cheapest || r.product.price > cheapest.product.price));
    if (mids.length) {
      premium = best;
      best = mids[0];
    }
  }

  const withBudget = (rs: Reason[], s: Scored) => (budget != null && !budgetRelaxed && rs.length < MAX_REASONS && s.product.price <= budget * 100 ? [...rs, priceReason(g, "budget", s.product, budget)] : rs);
  // "The lowest price among the products that suit you" is only said when it is true.
  const bestIsCheapest = !cheapest && fitting.includes(best) && ok.every((r) => r.product.price >= best.product.price);

  const picks: Pick[] = [
    {
      kind: "best",
      product: best.product,
      fit: best.fit,
      alsoCheapest: bestIsCheapest || undefined,
      reasons: bestIsCheapest ? [...specReasons(best, MAX_REASONS - 1), priceReason(g, "cheapest", best.product)] : withBudget(specReasons(best, MAX_REASONS), best),
    },
  ];
  if (cheapest) picks.push({ kind: "cheapest", product: cheapest.product, fit: cheapest.fit, reasons: [priceReason(g, "cheapest", cheapest.product), ...specReasons(cheapest, MAX_REASONS - 1)] });
  if (premium) picks.push({ kind: "premium", product: premium.product, fit: premium.fit, reasons: withBudget(specReasons(premium, MAX_REASONS), premium) });
  return { picks, considered: ranked.length, budgetRelaxed, budget };
}

// ─── "Pour qui ?" on a product page ──────────────────────

export type Suit = { criterionId: string; question: string; fr: string; ar: string; answers: string[] };

/**
 * Who a product suits, from the same rule table: for each criterion tied to a question, the answers
 * whose range (or wanted values) the product's own spec meets. Unknown specs give nothing.
 */
export function suitsFor(g: Guide, p: Candidate): Suit[] {
  const out: Suit[] = [];
  const seenQuestion = new Set<string>();
  for (const c of g.criteria) {
    if (!c.enabled || !c.question || c.kind === "energy" || !applies(c, p)) continue;
    const q = g.questions.find((x) => x.id === c.question && x.enabled && x.role === "criteria");
    if (!q || seenQuestion.has(q.id)) continue;
    const v = specValue(p, c.spec);
    if (v === undefined) continue;
    const fits = q.answers.filter((a) => {
      if (c.kind === "range") {
        const r = c.ranges?.[a.id];
        // An answer without a range sets no limit ("grande cuisine"): every size suits it.
        if (!r || (r.min == null && r.max == null)) return typeof v === "number";
        return typeof v === "number" && rangeScore(v, r) >= 0.999;
      }
      const w = c.wants?.[a.id];
      return w?.length ? w.includes(asText(v)) : false;
    });
    // An answer that every product meets says nothing ("grande cuisine" has no limit).
    if (!fits.length || fits.length === q.answers.length) continue;
    // An answer without a range is worth naming only when the limits are ceilings ("grande cuisine":
    // anything fits). When they are floors, it is the least demanding answer ("1 ou 2 fois par semaine").
    const ceilings = c.kind === "range" && Object.values(c.ranges ?? {}).some((r) => r.max != null && r.min == null);
    const named = fits.filter((a) => c.kind !== "range" || ceilings || c.ranges?.[a.id]?.min != null || c.ranges?.[a.id]?.max != null);
    if (!named.length) continue;
    const join = (locale: Locale) => {
      const parts = named.map((a) => answerPhrase(a, locale));
      const sep = locale === "ar" ? " أو " : " ou ";
      return parts.length > 1 ? `${parts.slice(0, -1).join(locale === "ar" ? "، " : ", ")}${sep}${parts.at(-1)}` : parts[0];
    };
    const make = (locale: Locale) => fill(tr(c.reason, locale), { value: valueText(p, c.spec, locale), answer: join(locale) });
    seenQuestion.add(q.id);
    out.push({ criterionId: c.id, question: q.id, fr: make("fr"), ar: make("ar"), answers: named.map((a) => a.id) });
  }
  return out;
}

// ─── Buying-guide pages ───────────────────────────────────

export function rangeText(r: Range, spec: SpecKey, locale: Locale) {
  const f = (n: number) => formatSpec(spec, { [spec]: n } as ProductSpecs, locale);
  if (r.min != null && r.max != null) return locale === "ar" ? `بين ${f(r.min)} و${f(r.max)}` : `entre ${f(r.min)} et ${f(r.max)}`;
  if (r.min != null) return locale === "ar" ? `${f(r.min)} على الأقل` : `au moins ${f(r.min)}`;
  if (r.max != null) return locale === "ar" ? `حتى ${f(r.max)}` : `jusqu'à ${f(r.max)}`;
  return "";
}

/** Range criteria tied to a question: the rows of the buying-guide table. */
export function guideRows(g: Guide) {
  return g.criteria
    .filter((c) => c.enabled && c.kind === "range" && c.question && c.spec !== "category")
    .map((c) => {
      const q = g.questions.find((x) => x.id === c.question && x.enabled);
      const rows = (q?.answers ?? []).map((a) => ({ answer: a, range: c.ranges?.[a.id] })).filter((r): r is { answer: GuideAnswer; range: Range } => Boolean(r.range && (r.range.min != null || r.range.max != null)));
      return { criterion: c, question: q, rows };
    })
    .filter((x) => x.question && x.rows.length);
}

/** Products of a candidate list whose spec is inside a range (counted on the buying-guide page). */
export function countInRange(products: Candidate[], c: Criterion, r: Range) {
  return products.filter((p) => {
    if (p.stock <= 0 || !applies(c, p)) return false;
    const v = specValue(p, c.spec);
    return typeof v === "number" && rangeScore(v, r) >= 0.999;
  }).length;
}

// ─── Admin input ──────────────────────────────────────────

const str = (v: unknown, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const l10n = (v: unknown, max = 400): L10n => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { fr: str(o.fr, max), ar: str(o.ar, max) };
};
const optL10n = (v: unknown, max = 400) => {
  const l = l10n(v, max);
  return l.fr || l.ar ? l : undefined;
};
const id = (v: unknown) => (typeof v === "string" && /^[a-z0-9*+-]{1,40}$/i.test(v) ? v : "");
const n = (v: unknown, min: number, max: number) => {
  const x = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof x === "number" && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : undefined;
};

/**
 * Cleans a guide sent by Admin against its default: the structure (question roles, criterion kinds,
 * specs) comes from the default; texts, weights, ranges, wanted values and answers can be edited.
 */
export function sanitizeGuide(input: unknown, base: Guide): Guide {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const qIn = Array.isArray(o.questions) ? (o.questions as Record<string, unknown>[]) : [];
  const cIn = Array.isArray(o.criteria) ? (o.criteria as Record<string, unknown>[]) : [];
  const texts = (o.texts ?? {}) as Record<string, unknown>;

  const questions: GuideQuestion[] = base.questions.map((bq) => {
    const q = qIn.find((x) => x && x.id === bq.id) ?? {};
    const aIn = Array.isArray(q.answers) ? (q.answers as Record<string, unknown>[]) : null;
    const answers: GuideAnswer[] = [];
    const seen = new Set<string>();
    for (const a of aIn ?? bq.answers) {
      const aid = id(a.id);
      if (!aid || seen.has(aid) || answers.length >= 8) continue;
      seen.add(aid);
      const ba = bq.answers.find((x) => x.id === aid);
      const label = l10n(a.label, 80);
      if (!label.fr) continue;
      const answer: GuideAnswer = { id: aid, label };
      const phrase = optL10n(a.phrase, 80);
      if (phrase) answer.phrase = phrase;
      if (bq.role === "budget") {
        const m = n(a.maxPrice, 0, 1_000_000);
        if (m) answer.maxPrice = Math.round(m);
      }
      if (bq.role === "priority") {
        const b = (a.boost ?? ba?.boost ?? {}) as Record<string, unknown>;
        const boost: GuideAnswer["boost"] = {};
        for (const k of [...GROUPS, "price"] as const) {
          const f = n(b[k], 0.1, 10);
          if (f != null && f !== 1) boost[k] = f;
        }
        answer.boost = boost;
      }
      answers.push(answer);
    }
    // Priority answers are tied to the weights: their ids cannot be removed.
    if (bq.role === "priority") for (const ba of bq.answers) if (!seen.has(ba.id)) answers.push(ba);
    const title = l10n(q.title ?? bq.title, 160);
    return {
      id: bq.id,
      role: bq.role,
      title: title.fr ? title : bq.title,
      help: optL10n(q.help ?? bq.help, 240),
      enabled: typeof q.enabled === "boolean" ? q.enabled : bq.enabled,
      optional: bq.optional,
      answers: answers.length ? answers : bq.answers,
    };
  });
  const answerIds = (qid?: string) => new Set(questions.find((q) => q.id === qid)?.answers.map((a) => a.id) ?? []);

  const criteria: Criterion[] = base.criteria.map((bc) => {
    const c = cIn.find((x) => x && x.id === bc.id) ?? {};
    const ids = answerIds(bc.question);
    const out: Criterion = { ...bc };
    if (typeof c.enabled === "boolean") out.enabled = c.enabled;
    const w = n(c.weight, 0, 10);
    if (w != null) out.weight = w;
    const reason = l10n(c.reason ?? bc.reason, 240);
    out.reason = reason.fr ? reason : bc.reason;
    out.seoQuestion = optL10n(c.seoQuestion ?? bc.seoQuestion, 200);
    out.advice = optL10n(c.advice ?? bc.advice, 800);
    if (bc.kind === "range" && c.ranges && typeof c.ranges === "object") {
      const ranges: Record<string, Range> = {};
      for (const [k, r] of Object.entries(c.ranges as Record<string, Record<string, unknown>>)) {
        if (!(ids.has(k) || (k === "*" && !bc.question)) || !r) continue;
        const min = n(r.min, 0, 100000);
        const max = n(r.max, 0, 100000);
        if (min == null && max == null) continue;
        ranges[k] = { ...(min != null ? { min } : {}), ...(max != null && (min == null || max >= min) ? { max } : {}) };
      }
      out.ranges = ranges;
    }
    if (bc.kind === "match" && c.wants && typeof c.wants === "object") {
      const wants: Record<string, string[]> = {};
      for (const [k, list] of Object.entries(c.wants as Record<string, unknown>)) {
        if (!(ids.has(k) || k === "*") || !Array.isArray(list)) continue;
        const vals = list.map((x) => str(x, 60)).filter(Boolean).slice(0, 12);
        if (vals.length) wants[k] = vals;
      }
      out.wants = wants;
    }
    return out;
  });

  const name = l10n(o.name ?? base.name, 60);
  const title = l10n(o.title ?? base.title, 160);
  const cheapest = l10n(texts.cheapest ?? base.texts.cheapest, 240);
  const budget = l10n(texts.budget ?? base.texts.budget, 240);
  const cats = Array.isArray(o.categorySlugs) ? (o.categorySlugs as unknown[]).map((s) => str(s, 96)).filter((s) => /^[a-z0-9-]+$/.test(s)).slice(0, 20) : base.categorySlugs;
  return {
    ...base,
    enabled: typeof o.enabled === "boolean" ? o.enabled : base.enabled,
    categorySlugs: cats.length ? cats : base.categorySlugs,
    name: name.fr ? name : base.name,
    article: l10n(o.article ?? base.article, 60).fr ? l10n(o.article ?? base.article, 60) : base.article,
    title: title.fr ? title : base.title,
    intro: l10n(o.intro ?? base.intro, 1200),
    metaDescription: optL10n(o.metaDescription ?? base.metaDescription, 200),
    questions,
    criteria,
    texts: { cheapest: cheapest.fr ? cheapest : base.texts.cheapest, budget: budget.fr ? budget : base.texts.budget },
  };
}

/** A localized, plain version of a guide for the finder in the browser (no weights, no ranges). */
export function publicGuide(g: Guide, locale: Locale) {
  return {
    key: g.key,
    slug: g.slug,
    icon: g.icon,
    name: tr(g.name, locale),
    article: tr(g.article, locale),
    title: tr(g.title, locale),
    questions: activeQuestions(g).map((q) => ({
      id: q.id,
      role: q.role,
      title: tr(q.title, locale),
      help: tr(q.help, locale) || null,
      optional: Boolean(q.optional || q.role === "budget"),
      answers: q.answers.map((a) => ({ id: a.id, label: tr(a.label, locale) })),
    })),
  };
}
export type PublicGuide = ReturnType<typeof publicGuide>;
