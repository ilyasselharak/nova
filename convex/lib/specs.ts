/**
 * Structured specs of a product, read from its own name and specification lines.
 *
 * Only what is WRITTEN is read: "260L" → capacityL 260, "8 kg" → loadKg 8, "12000 BTU" → btu 12000,
 * "43 pouces" → screenIn 43. A figure that is not written stays empty (undefined), and the guide
 * then ranks the product lower and never talks about it. Admin can correct every field.
 * Pure functions, unit-tested in tests/specs.test.ts.
 */

export const NUM_SPECS = ["capacityL", "loadKg", "btu", "powerW", "screenIn", "burners", "widthCm", "placeSettings", "flowLmin"] as const;
export const TEXT_SPECS = ["energyClass", "climate", "fuel", "resolution"] as const;
export const BOOL_SPECS = ["inverter", "automatic", "smart", "grill", "fan"] as const;

export type NumSpec = (typeof NUM_SPECS)[number];
export type TextSpec = (typeof TEXT_SPECS)[number];
export type BoolSpec = (typeof BOOL_SPECS)[number];
export type SpecKey = NumSpec | TextSpec | BoolSpec;

export const CLIMATES = ["froid", "froid-chaud", "chaud"] as const;
export const FUELS = ["gaz", "electrique", "mixte"] as const;
export const RESOLUTIONS = ["HD", "FHD", "4K"] as const;
export const ENERGY_CLASSES = ["A+++", "A++", "A+", "A", "B", "C", "D", "E", "F", "G"] as const;

export type ProductSpecs = Partial<Record<NumSpec, number>> & {
  energyClass?: string;
  climate?: (typeof CLIMATES)[number];
  fuel?: (typeof FUELS)[number];
  resolution?: (typeof RESOLUTIONS)[number];
} & Partial<Record<BoolSpec, boolean>>;

export const ALL_SPECS: SpecKey[] = [...NUM_SPECS, ...TEXT_SPECS, ...BOOL_SPECS];

/** Allowed range of each figure: anything outside is a misreading and is dropped. */
const LIMITS: Record<NumSpec, [number, number]> = {
  capacityL: [0.2, 900],
  loadKg: [1, 30],
  btu: [5000, 60000],
  powerW: [20, 12000],
  screenIn: [14, 110],
  burners: [1, 8],
  widthCm: [20, 130],
  placeSettings: [2, 20],
  flowLmin: [3, 30],
};

/**
 * Which specs mean something for which category. A mill's "1 kg" is not a washing load, a fan's
 * "16 pouces" is not a screen: specs are only read for the categories where they make sense.
 */
export const SPEC_GROUPS: Record<string, SpecKey[]> = {
  refrigerateur: ["capacityL", "energyClass", "widthCm", "inverter"],
  congelateur: ["capacityL", "energyClass"],
  "machine-a-laver": ["loadKg", "automatic", "energyClass", "inverter"],
  cuisson: ["burners", "widthCm", "fuel"],
  four: ["capacityL", "powerW", "fan"],
  "micro-ondes": ["capacityL", "powerW", "grill"],
  climatiseur: ["btu", "climate", "inverter", "smart"],
  chauffage: ["powerW", "climate", "fuel"],
  ventilateur: ["powerW"],
  "chauffe-eau": ["capacityL", "flowLmin", "fuel", "powerW"],
  televiseur: ["screenIn", "resolution", "smart"],
  "lave-vaisselle": ["placeSettings", "energyClass", "widthCm"],
  petit: ["capacityL", "powerW"],
};

/** Category slug (see src/data/categories.ts) → spec group. */
export const CATEGORY_SPEC_GROUP: Record<string, keyof typeof SPEC_GROUPS> = {
  refrigerateurs: "refrigerateur",
  congelateurs: "congelateur",
  "machines-a-laver": "machine-a-laver",
  "plaques-de-cuisson": "cuisson",
  fours: "four",
  "micro-ondes": "micro-ondes",
  climatiseurs: "climatiseur",
  chauffages: "chauffage",
  ventilateurs: "ventilateur",
  "chauffe-eau": "chauffe-eau",
  televiseurs: "televiseur",
  "lave-vaisselle": "lave-vaisselle",
  "blenders-mixeurs": "petit",
  "petrins-robots": "petit",
  moulins: "petit",
  "paninis-grills": "petit",
  "friteuses-sans-huile": "petit",
  "cafe-jus": "petit",
  "cocottes-poeles": "petit",
  "petits-appareils": "petit",
  aspirateurs: "petit",
  "fers-a-repasser": "petit",
};

export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const num = (s: string) => Number(s.replace(/[\s\u00a0\u202f.](?=\d{3}\b)/g, "").replace(/\s/g, "").replace(",", "."));

type Spec = { label: string; value: string };

// Figures are never glued to letters before them ("L3260N", "QLED50" are model codes).
const B = "(?<![\\w.,/])";
const RE = {
  litres: new RegExp(`${B}(\\d{1,3}(?:[.,]\\d{1,2})?)\\s*(?:l|litres?|liters?)\\b(?!\\s*\\/)`),
  flow: new RegExp(`${B}(\\d{1,2}(?:[.,]\\d)?)\\s*(?:l|litres?)\\s*(?:\\/\\s*min|par minute)`),
  kg: new RegExp(`${B}(\\d{1,2}(?:[.,]\\d)?)\\s*kg\\b`),
  btu: new RegExp(`${B}(\\d{1,2}(?:[\\s\\u00a0.]?\\d{3})?)\\s*(k)?\\s*btu`),
  inches: new RegExp(`${B}(\\d{2,3})\\s*(?:pouces|po\\b|"|”|″|inch|inches)`),
  burners: new RegExp(`${B}(\\d)\\s*(?:feux|feu|bruleurs?)\\b`),
  cm: new RegExp(`${B}(\\d{2,3})\\s*cm\\b`),
  couverts: new RegExp(`${B}(\\d{1,2})\\s*couverts?\\b`),
  watts: new RegExp(`${B}(\\d{1,2}[\\s\\u00a0]\\d{3}|\\d{2,5})\\s*(?:w|watts?)\\b(?!\\s*h)`, "g"),
};

function inLimits(k: NumSpec, n: number | undefined) {
  if (n == null || !Number.isFinite(n)) return undefined;
  const [min, max] = LIMITS[k];
  return n >= min && n <= max ? n : undefined;
}

function readNum(k: NumSpec, text: string): number | undefined {
  const t = plain(text);
  const first = (re: RegExp) => {
    const m = t.match(re);
    return m ? num(m[1]) : undefined;
  };
  switch (k) {
    case "capacityL":
      return inLimits(k, first(RE.litres));
    case "flowLmin":
      return inLimits(k, first(RE.flow) ?? first(RE.litres));
    case "loadKg":
      return inLimits(k, first(RE.kg));
    case "btu": {
      const m = t.match(RE.btu);
      if (!m) return undefined;
      let n = num(m[1]);
      // "9K BTU", "12BTU": thousands written short.
      if (m[2] || n < 100) n *= 1000;
      return inLimits(k, n);
    }
    case "screenIn":
      return inLimits(k, first(RE.inches));
    case "burners":
      return inLimits(k, first(RE.burners));
    case "widthCm":
      return inLimits(k, first(RE.cm));
    case "placeSettings":
      return inLimits(k, first(RE.couverts));
    case "powerW": {
      // "Gaz 4200W et Électrique 1200W": the strongest figure is the appliance's power.
      const all = [...t.matchAll(RE.watts)].map((m) => num(m[1])).filter((n) => inLimits(k, n) != null);
      return all.length ? Math.max(...all) : undefined;
    }
  }
}

/** Spec lines whose label says which figure they hold. */
const LABELS: Record<NumSpec, RegExp> = {
  capacityL: /capacit|volume|contenance|reservoir/,
  flowLmin: /debit|capacit/,
  loadKg: /capacit|charge|lavage/,
  btu: /puissance|capacit|refroid|btu/,
  powerW: /^puissance(?!.*(sonore|frigorifique|refroid))/,
  screenIn: /taille|ecran|diagonale/,
  burners: /feux|bruleurs|foyers/,
  widthCm: /largeur/,
  placeSettings: /couverts|capacit/,
};

function readEnergy(name: string, specs: Spec[]): string | undefined {
  const fromSpec = specs.find((s) => /classe/.test(plain(s.label)))?.value;
  const cands = [fromSpec, name].filter(Boolean) as string[];
  for (const c of cands) {
    const t = plain(c);
    const m = t.match(/classe\s*(?:energetique\s*|d'efficacite\s*energetique\s*)?:?\s*([a-g]\+{0,3})(?![a-z])/) ?? (c === fromSpec ? t.match(/^\s*([a-g]\+{0,3})(?![a-z])/) : null) ?? t.match(/(?<![\w+])(a\+{1,3})(?![\w+])/);
    if (m) {
      const v = m[1].toUpperCase();
      if ((ENERGY_CLASSES as readonly string[]).includes(v)) return v;
    }
  }
  return undefined;
}

export function specGroupFor(categorySlug?: string | null): keyof typeof SPEC_GROUPS | null {
  return (categorySlug && CATEGORY_SPEC_GROUP[categorySlug]) || null;
}

/**
 * Reads the structured specs of a product. `categorySlug` limits the reading to the specs that
 * make sense for its category; without a category every spec is tried.
 */
export function parseSpecs({ name, specs, categorySlug }: { name: string; specs?: unknown; categorySlug?: string | null }): ProductSpecs {
  const list = ((Array.isArray(specs) ? specs : []) as Spec[]).filter((s) => s && typeof s.label === "string" && typeof s.value === "string");
  const group = specGroupFor(categorySlug);
  const wanted = new Set<SpecKey>(group ? SPEC_GROUPS[group] : ALL_SPECS);
  const t = plain(name);
  const all = plain([name, ...list.map((s) => `${s.label} ${s.value}`)].join(" \n "));
  const out: ProductSpecs = {};

  const fuel = (): ProductSpecs["fuel"] => {
    const gaz = /\bgaz\b|\bgpl\b|butane/.test(all);
    // "allumage électrique" is the ignition of a gas hob, not its energy.
    const elec = /electrique|electric\b/.test(all.replace(/allumage (electrique|electronique|automatique)/g, " "));
    return gaz && elec ? "mixte" : gaz ? "gaz" : elec ? "electrique" : undefined;
  };
  if (wanted.has("fuel")) {
    const f = fuel();
    if (f) out.fuel = f;
  }

  for (const k of NUM_SPECS) {
    if (!wanted.has(k)) continue;
    // A gas water heater's "6 L" is litres per minute, an electric one's "50 L" is its tank.
    if (group === "chauffe-eau" && k === "capacityL" && out.fuel === "gaz") continue;
    if (group === "chauffe-eau" && k === "flowLmin" && out.fuel !== "gaz") continue;
    let n = readNum(k, name);
    if (n == null) for (const s of list) if (LABELS[k].test(plain(s.label)) && (n = readNum(k, s.value)) != null) break;
    if (n != null) out[k] = n;
  }

  if (wanted.has("energyClass")) {
    const e = readEnergy(name, list);
    if (e) out.energyClass = e;
  }
  if (wanted.has("inverter") && /\binverter\b/.test(all)) out.inverter = true;
  if (wanted.has("smart") && /\bsmart\b|google tv|android|wi-?fi|webos|tizen/.test(all)) out.smart = true;
  if (wanted.has("grill") && /\bgrill\b/.test(all)) out.grill = true;
  if (wanted.has("fan") && /ventilateur|ventilation|chaleur tournante|\bturbo\b|convection/.test(all)) out.fan = true;
  if (wanted.has("automatic")) {
    if (/semi[- ]?automatique|semi[- ]?auto\b|double bac/.test(all)) out.automatic = false;
    else if (/\bautomatique\b|\bautomatic\b|hublot/.test(all)) out.automatic = true;
  }
  if (wanted.has("resolution")) {
    if (/\b4k\b|\buhd\b/.test(all)) out.resolution = "4K";
    else if (/full ?hd|\bfhd\b/.test(all)) out.resolution = "FHD";
    else if (/\bhd\b/.test(all)) out.resolution = "HD";
  }
  if (wanted.has("climate")) {
    const ac = group === "climatiseur" || (!group && /climatiseur|climatisation|\bsplit\b|\bbtu\b/.test(t));
    const heater = group === "chauffage" || (!group && /chauffage|radiateur|bain d.huile|convecteur/.test(t));
    if (ac) out.climate = /chauffage|\bchaud\b|reversible|\bheat/.test(all) ? "froid-chaud" : "froid";
    else if (heater) out.climate = "chaud";
  }
  return out;
}

/** Cleans what Admin sends: known keys with values of the right type, inside the limits. */
export function cleanSpecs(input: unknown): ProductSpecs {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: ProductSpecs = {};
  for (const k of NUM_SPECS) {
    const n = typeof o[k] === "string" ? Number(String(o[k]).replace(",", ".")) : o[k];
    const v = inLimits(k, typeof n === "number" ? n : undefined);
    if (v != null) out[k] = Math.round(v * 10) / 10;
  }
  if (typeof o.energyClass === "string" && (ENERGY_CLASSES as readonly string[]).includes(o.energyClass)) out.energyClass = o.energyClass;
  if ((CLIMATES as readonly unknown[]).includes(o.climate)) out.climate = o.climate as ProductSpecs["climate"];
  if ((FUELS as readonly unknown[]).includes(o.fuel)) out.fuel = o.fuel as ProductSpecs["fuel"];
  if ((RESOLUTIONS as readonly unknown[]).includes(o.resolution)) out.resolution = o.resolution as ProductSpecs["resolution"];
  for (const k of BOOL_SPECS) {
    const b = o[k] === "true" ? true : o[k] === "false" ? false : o[k];
    if (typeof b === "boolean") out[k] = b;
  }
  return out;
}

export const hasSpec = (s: ProductSpecs | undefined, k: SpecKey) => s != null && s[k] !== undefined && s[k] !== null;

// ─── Display ──────────────────────────────────────────────

export type Locale = "fr" | "ar";

export const SPEC_LABELS: Record<SpecKey, { fr: string; ar: string }> = {
  capacityL: { fr: "Capacité", ar: "السعة" },
  loadKg: { fr: "Charge de linge", ar: "حمولة الغسيل" },
  btu: { fr: "Puissance de froid", ar: "قوة التبريد" },
  powerW: { fr: "Puissance", ar: "القوة" },
  screenIn: { fr: "Écran", ar: "الشاشة" },
  burners: { fr: "Feux", ar: "الشعلات" },
  widthCm: { fr: "Largeur", ar: "العرض" },
  placeSettings: { fr: "Couverts", ar: "الأطقم" },
  flowLmin: { fr: "Débit d'eau chaude", ar: "صبيب الماء الساخن" },
  energyClass: { fr: "Classe énergie", ar: "فئة الطاقة" },
  climate: { fr: "Usage", ar: "الاستعمال" },
  fuel: { fr: "Énergie", ar: "الطاقة" },
  resolution: { fr: "Image", ar: "الصورة" },
  inverter: { fr: "Inverter", ar: "إنفرتر" },
  automatic: { fr: "Fonctionnement", ar: "طريقة العمل" },
  smart: { fr: "Connecté", ar: "ذكي" },
  grill: { fr: "Grill", ar: "شواية" },
  fan: { fr: "Chaleur tournante", ar: "هواء دوار" },
};

/** "12 000" with a non-breaking space, the same in both languages (Western digits are used in Morocco). */
export function groupDigits(n: number) {
  const [i, d] = String(Math.round(n * 10) / 10).split(".");
  const int = i.length > 4 ? i.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : i;
  return d ? `${int},${d}` : int;
}

const UNITS: Partial<Record<NumSpec, { fr: (n: string, raw: number) => string; ar: (n: string, raw: number) => string }>> = {
  capacityL: { fr: (n) => `${n} L`, ar: (n) => `${n} لتر` },
  loadKg: { fr: (n) => `${n} kg`, ar: (n) => `${n} كلغ` },
  btu: { fr: (n) => `${n} BTU`, ar: (n) => `${n} BTU` },
  powerW: { fr: (n) => `${n} W`, ar: (n) => `${n} واط` },
  screenIn: { fr: (n) => `${n} pouces`, ar: (n) => `${n} بوصة` },
  burners: { fr: (n, r) => (r > 1 ? `${n} feux` : `${n} feu`), ar: (n, r) => (r > 1 ? `${n} شعلات` : `شعلة واحدة`) },
  widthCm: { fr: (n) => `${n} cm`, ar: (n) => `${n} سم` },
  placeSettings: { fr: (n) => `${n} couverts`, ar: (n) => `${n} طقم` },
  flowLmin: { fr: (n) => `${n} L/min`, ar: (n) => `${n} لتر/دقيقة` },
};

const WORDS: Record<string, { fr: string; ar: string }> = {
  froid: { fr: "Froid", ar: "تبريد" },
  "froid-chaud": { fr: "Froid et chaud", ar: "تبريد وتدفئة" },
  chaud: { fr: "Chauffage", ar: "تدفئة" },
  gaz: { fr: "Au gaz", ar: "بالغاز" },
  electrique: { fr: "Électrique", ar: "كهربائي" },
  mixte: { fr: "Gaz et électrique", ar: "غاز وكهرباء" },
  "inverter:true": { fr: "Inverter", ar: "إنفرتر" },
  "automatic:true": { fr: "Automatique", ar: "أوتوماتيكية" },
  "automatic:false": { fr: "Semi-automatique", ar: "نصف أوتوماتيكية" },
  "smart:true": { fr: "Smart", ar: "ذكي (Smart)" },
  "grill:true": { fr: "Fonction grill", ar: "وظيفة الشواء" },
  "fan:true": { fr: "Chaleur tournante", ar: "هواء ساخن دوار" },
};

/** A spec value as shown to the shopper: "260 L", "12 000 BTU", "A++", "Au gaz". Empty when unknown. */
export function formatSpec(k: SpecKey, s: ProductSpecs | undefined, locale: Locale): string {
  const v = s?.[k];
  if (v === undefined || v === null) return "";
  if (typeof v === "number") {
    const u = UNITS[k as NumSpec];
    const n = groupDigits(v);
    return u ? u[locale](n, v) : n;
  }
  if (typeof v === "boolean") return (WORDS[`${k}:${v}`] ?? { fr: "", ar: "" })[locale];
  return (WORDS[v] ?? { fr: v, ar: v })[locale];
}

/** The figures worth showing on a card, in this order (only the known ones). */
export const CARD_SPECS: SpecKey[] = ["capacityL", "loadKg", "btu", "screenIn", "burners", "placeSettings", "flowLmin", "widthCm", "powerW", "energyClass"];
