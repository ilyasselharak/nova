"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The guiding star: a four-point star in Nova blue, with the small spark that marks "your" pick. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <path d="M32 6 C34 22 42 30 58 32 C42 34 34 42 32 58 C30 42 22 34 6 32 C22 30 30 22 32 6 Z" fill="var(--nova)" />
      <circle cx="51" cy="13" r="5" fill="var(--spark)" />
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)} aria-label={t.brand.homeLabel}>
      <LogoMark className="size-8" />
      <span dir="ltr" className={cn("whitespace-nowrap font-heading text-[23px] font-semibold leading-none tracking-[-0.03em] text-ink", compact && "max-[380px]:text-[20px]")}>
        Electro<span className="text-nova">Nova</span>
      </span>
    </Link>
  );
}
