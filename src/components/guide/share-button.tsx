"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { useI18n } from "@/i18n/client";

/** Copies the result address (the answers are in it), or opens the phone's share sheet. */
export function ShareButton() {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ url });
      else await navigator.clipboard.writeText(url);
      setDone(true);
      window.setTimeout(() => setDone(false), 2500);
    } catch {
      /* the shopper closed the share sheet */
    }
  }
  return (
    <button type="button" onClick={share} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold ring-1 ring-rule hover:ring-nova">
      {done ? <Check className="size-4.5 text-success" aria-hidden /> : <Link2 className="size-4.5" aria-hidden />}
      <span aria-live="polite">{done ? t.guide.copied : t.guide.share}</span>
    </button>
  );
}
