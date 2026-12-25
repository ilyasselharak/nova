"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import type { PublicGuide } from "@convex/lib/guide";
import { useI18n, useLocalePath } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { Trail } from "./trail";

type Answers = Record<string, string>;

/** Answers and step live in the URL: ?etape=2&foyer=3-4… so the browser's back button and a reload keep them. */
function readUrl(guide: PublicGuide): { step: number; answers: Answers } {
  const sp = new URLSearchParams(window.location.search);
  const answers: Answers = {};
  for (const q of guide.questions) {
    const v = sp.get(q.id);
    if (v && q.answers.some((a) => a.id === v)) answers[q.id] = v;
  }
  const step = Math.min(Math.max(Number(sp.get("etape") ?? "1") - 1, 0), guide.questions.length - 1);
  return { step: Number.isFinite(step) ? step : 0, answers };
}

export function answersQuery(answers: Answers) {
  return new URLSearchParams(Object.entries(answers)).toString();
}

/**
 * The guided finder: one question per screen, big answers in the thumb zone, a star trail for
 * progress, and a back button that keeps every answer. Picking an answer moves on; the last one
 * opens the result. `embedded` keeps the URL untouched (buying-guide pages).
 */
export function Finder({ guide, embedded = false, headingLevel = 1 }: { guide: PublicGuide; embedded?: boolean; headingLevel?: 1 | 2 }) {
  const { t } = useI18n();
  const lp = useLocalePath();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [leaving, setLeaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  /** Steps pushed in this visit: "back" uses the browser history only for those. */
  const pushed = useRef(0);
  const total = guide.questions.length;
  const q = guide.questions[step];

  useEffect(() => {
    if (embedded) return;
    const restore = () => {
      const s = readUrl(guide);
      setStep(s.step);
      setAnswers(s.answers);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [embedded, guide]);

  // Screen readers and keyboards land on the new question (not on the first render).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const pushStep = useCallback(
    (next: number, a: Answers) => {
      if (embedded) return;
      const qs = new URLSearchParams(Object.entries(a));
      qs.set("etape", String(next + 1));
      window.history.pushState(null, "", `?${qs.toString()}`);
      pushed.current++;
    },
    [embedded],
  );

  const goResult = useCallback(
    (a: Answers) => {
      setLeaving(true);
      router.push(lp(`/guide/${guide.key}/resultat?${answersQuery(a)}`));
    },
    [guide.key, lp, router],
  );

  const advance = (a: Answers) => {
    if (step + 1 >= total) return goResult(a);
    pushStep(step + 1, a);
    setStep(step + 1);
    if (embedded) heading.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const choose = (answerId: string) => {
    const a = { ...answers, [q.id]: answerId };
    setAnswers(a);
    // A short pause so the chosen answer is seen as selected before the next question.
    window.setTimeout(() => advance(a), 160);
  };

  const skip = () => {
    const a = { ...answers };
    delete a[q.id];
    setAnswers(a);
    advance(a);
  };

  const back = () => {
    if (step === 0) return;
    if (!embedded && pushed.current > 0) {
      pushed.current--;
      window.history.back();
      return;
    }
    if (!embedded) {
      const qs = new URLSearchParams(Object.entries(answers));
      qs.set("etape", String(step));
      window.history.replaceState(null, "", `?${qs.toString()}`);
    }
    setStep(step - 1);
  };

  const H = headingLevel === 1 ? "h1" : "h2";
  const chosen = answers[q.id];

  return (
    <section aria-labelledby={`q-${guide.key}`} className="flex flex-col">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          disabled={step === 0}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-rule transition-opacity hover:ring-nova disabled:opacity-0"
          aria-label={t.guide.back}
        >
          <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden />
        </button>
        <Trail total={total} current={leaving ? total : step} className="flex-1" />
      </div>
      <p className="mt-5 text-[15px] font-medium text-muted-foreground" aria-live="polite">
        {fmt(t.guide.stepOf, { n: step + 1, total })}
      </p>

      <div key={step} className="step-in">
        <H id={`q-${guide.key}`} ref={heading} tabIndex={-1} className="display mt-2 text-[1.85rem] outline-none sm:text-[2.4rem]">
          {q.title}
        </H>
        {q.help ? <p className="mt-2 max-w-[52ch] text-[16px] leading-6 text-muted-foreground">{q.help}</p> : null}

        <ul className="mt-6 grid gap-3 sm:grid-cols-2" role="list">
          {q.answers.map((a) => {
            const on = chosen === a.id;
            return (
              <li key={a.id}>
                <button type="button" className="answer" aria-pressed={on} onClick={() => choose(a.id)} disabled={leaving}>
                  <span>{a.label}</span>
                  <span className="tick" aria-hidden>{on ? <Check className="size-4" strokeWidth={3} /> : null}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {chosen && step + 1 < total ? (
            <button type="button" onClick={() => advance(answers)} className="inline-flex h-12 items-center rounded-full bg-nova px-6 text-[16px] font-semibold text-white hover:bg-nova-strong">
              {t.guide.next}
            </button>
          ) : null}
          {step + 1 === total && chosen ? (
            <button type="button" onClick={() => goResult(answers)} className="inline-flex h-12 items-center rounded-full bg-nova px-6 text-[16px] font-semibold text-white hover:bg-nova-strong">
              {t.guide.seeResult}
            </button>
          ) : null}
          {q.optional ? (
            <button type="button" onClick={skip} className={cn("inline-flex h-12 items-center rounded-full px-5 text-[16px] font-semibold text-nova-strong underline-offset-4 hover:underline", step + 1 === total && !chosen && "bg-white ring-1 ring-rule")}>
              {step + 1 === total ? t.guide.seeResult : t.guide.skip}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
