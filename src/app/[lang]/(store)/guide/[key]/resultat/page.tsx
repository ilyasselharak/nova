import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PickCard, type PickData } from "@/components/guide/pick-card";
import { ShareButton } from "@/components/guide/share-button";
import { Star } from "@/components/guide/star";
import { activeQuestions, priceDh } from "@convex/lib/guide";
import { Link } from "@/i18n/client";
import { localName } from "@/i18n/config";
import { fmt, plural } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/lib/seo-server";
import { getGuide, getGuideResult } from "@/server/queries/guides";
import { getSeoSettings } from "@/server/queries/seo";

type SP = Record<string, string | string[] | undefined>;
const answersFrom = (sp: SP) => Object.fromEntries(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string" && /^[a-z0-9-]{1,40}$/.test(e[0])).map(([k, v]) => [k, v.slice(0, 40)]));

// Shareable result (the answers are in the query). Never indexed: endless combinations of the same products.
export async function generateMetadata({ params }: PageProps<"/[lang]/guide/[key]/resultat">): Promise<Metadata> {
  const { key } = await params;
  const [g, seo, locale] = await Promise.all([getGuide(key), getSeoSettings(), getLocale()]);
  if (!g) return {};
  const t = await getDictionary(locale);
  return localizedMetadata({
    title: fmt(t.guide.resultMetaTitle, { name: localName(locale, { name: g.name.fr, nameAr: g.name.ar }) }),
    description: t.guide.heroText,
    path: `/guide/${g.key}/resultat`,
    noIndex: true,
    seo,
  });
}

export default async function ResultPage({ params, searchParams }: PageProps<"/[lang]/guide/[key]/resultat">) {
  const [{ key }, sp, locale] = await Promise.all([params, searchParams, getLocale()]);
  const g = await getGuide(key);
  if (!g) notFound();
  const res = await getGuideResult(key, answersFrom(sp));
  if (!res) notFound();
  const t = await getDictionary(locale);
  const ar = locale === "ar";
  const name = localName(locale, { name: g.name.fr, nameAr: g.name.ar });
  const tr = (l?: { fr: string; ar: string }) => (l ? (ar ? l.ar || l.fr : l.fr) : "");
  const questions = activeQuestions(g);
  const chips = questions.flatMap((q) => {
    const a = q.answers.find((x) => x.id === res.answers[q.id]);
    return a ? [{ id: q.id, label: tr(a.label) }] : [];
  });
  const query = new URLSearchParams(res.answers);
  query.set("etape", String(questions.length));
  // Best first on phones; in the middle on wide screens (cheapest, best, premium).
  const order: Record<string, string> = { cheapest: "lg:order-1", best: "lg:order-2", premium: "lg:order-3" };

  return (
    <div className="container-page pb-16 pt-6 sm:pt-10">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Star className="size-7 text-spark" />
        <h1 className="display text-[1.9rem] sm:text-[2.6rem]">{fmt(t.guide.resultTitle, { name })}</h1>
      </div>
      {chips.length ? (
        <div className="mt-4">
          <h2 className="sr-only">{t.guide.yourAnswers}</h2>
          <ul className="flex flex-wrap gap-2" aria-label={t.guide.yourAnswers}>
            {chips.map((c) => <li key={c.id} className="rounded-full bg-halo px-3.5 py-1.5 text-[15px] font-medium">{c.label}</li>)}
          </ul>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/guide/${g.key}?${query.toString()}`} className="inline-flex h-11 items-center rounded-full bg-white px-4 text-[15px] font-semibold ring-1 ring-rule hover:ring-nova">{t.guide.changeAnswers}</Link>
        <Link href={`/guide/${g.key}`} className="inline-flex h-11 items-center rounded-full px-4 text-[15px] font-semibold text-nova-strong hover:underline">{t.guide.restart}</Link>
        <ShareButton />
      </div>

      {res.budgetRelaxed && res.budget ? <p className="mt-6 max-w-[65ch] rounded-2xl bg-white p-4 text-[16px] ring-1 ring-spark/50">{fmt(t.guide.budgetRelaxed, { budget: priceDh(res.budget * 100, locale) })}</p> : null}

      {res.picks.length ? (
        <ul className="mt-8 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {(res.picks as PickData[]).map((p, i) => (
            <li key={p.product.id} className={order[p.kind]}><PickCard pick={p} index={i} /></li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 max-w-xl rounded-[28px] bg-white p-6 ring-1 ring-rule">
          <p className="text-lg font-semibold">{t.guide.none}</p>
          <p className="mt-1 text-muted-foreground">{t.guide.noneHint}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/guide/${g.key}?${query.toString()}`} className="inline-flex h-12 items-center rounded-full bg-nova px-5 font-semibold text-white">{t.guide.changeAnswers}</Link>
            <Link href="/recherche" className="inline-flex h-12 items-center rounded-full px-5 font-semibold ring-1 ring-rule">{t.guide.knowWhatHint}</Link>
          </div>
        </div>
      )}

      <section aria-labelledby="how" className="mt-12 max-w-[70ch]">
        <h2 id="how" className="text-xl font-semibold">{t.guide.howTitle}</h2>
        <p className="mt-2 leading-7 text-muted-foreground">{t.guide.howText}</p>
        {res.considered ? <p className="mt-2 text-muted-foreground">{plural(locale, res.considered, t.guide.considered)}</p> : null}
        <Link href={`/choisir/${g.slug}`} className="mt-3 inline-block font-semibold text-nova-strong underline underline-offset-4">{tr(g.title)}</Link>
      </section>
    </div>
  );
}
