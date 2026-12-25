import { answerPhrase, fill, rangeText, type Guide } from "@convex/lib/guide";
import type { SpecKey } from "@convex/lib/specs";
import type { Dictionary } from "@/i18n/dictionaries/fr";
import { plural } from "@/i18n/fmt";
import type { Locale } from "@/i18n/config";

type Rows = { criterionId: string; questionId: string; rows: { answerId: string; range: { min?: number; max?: number }; count: number }[] }[];

const tr = (l: { fr: string; ar: string } | undefined, locale: Locale) => (l ? (locale === "ar" ? l.ar || l.fr : l.fr) : "");

/**
 * The buying-guide page content, built from the guide's own rule table: one table per sized
 * criterion (answer → range → models in stock), the plain advice of each criterion, and the FAQ.
 * Every FAQ answer is shown on the page, so the FAQ JSON-LD only repeats what is visible.
 */
export function buildGuidePage(g: Guide, rows: Rows, locale: Locale, t: Dictionary) {
  const tables = rows.map((r) => {
    const c = g.criteria.find((x) => x.id === r.criterionId)!;
    const q = g.questions.find((x) => x.id === r.questionId)!;
    return {
      id: c.id,
      title: tr(c.label, locale),
      question: tr(q.title, locale),
      advice: tr(c.advice, locale),
      rows: r.rows.map((row) => {
        const a = q.answers.find((x) => x.id === row.answerId)!;
        return { id: row.answerId, answer: tr(a.label, locale), aim: rangeText(row.range, c.spec as SpecKey, locale), count: row.count };
      }),
    };
  });
  const tabled = new Set(tables.map((x) => x.id));
  const notes = g.criteria.filter((c) => c.enabled && c.advice && !tabled.has(c.id)).map((c) => ({ id: c.id, title: tr(c.label, locale), advice: tr(c.advice, locale) }));

  const faq: { q: string; a: string }[] = [];
  const seen = new Set<string>();
  const push = (q: string, a: string) => {
    if (!q || !a || seen.has(q) || faq.length >= 12) return;
    seen.add(q);
    faq.push({ q, a });
  };
  for (const r of rows) {
    const c = g.criteria.find((x) => x.id === r.criterionId)!;
    const q = g.questions.find((x) => x.id === r.questionId)!;
    if (!c.seoQuestion) continue;
    for (const row of r.rows) {
      const a = q.answers.find((x) => x.id === row.answerId)!;
      const aim = rangeText(row.range, c.spec as SpecKey, locale);
      const count = row.count ? plural(locale, row.count, t.guide.faqCount) : t.guide.faqNone;
      push(fill(tr(c.seoQuestion, locale), { answer: answerPhrase(a, locale) }), `${fill(t.guide.faqAim, { range: aim })} ${tr(c.advice, locale)} ${count}`.replace(/\s+/g, " ").trim());
    }
  }
  for (const c of g.criteria) {
    if (!c.enabled || c.kind !== "match" || !c.seoQuestion || !c.advice || !c.question) continue;
    const q = g.questions.find((x) => x.id === c.question);
    const first = q?.answers.find((a) => c.wants?.[a.id]?.length);
    if (first) push(fill(tr(c.seoQuestion, locale), { answer: answerPhrase(first, locale) }), tr(c.advice, locale));
    else if (!c.seoQuestion[locale === "ar" ? "ar" : "fr"].includes("{answer}")) push(tr(c.seoQuestion, locale), tr(c.advice, locale));
  }
  return { tables, notes, faq };
}
