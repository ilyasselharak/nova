import { cn } from "@/lib/utils";
import { Star } from "./star";

/**
 * Progress of the guide as a trail of stars: answered steps are lit, the current one is larger,
 * the last star is the result. Decorative for screen readers: the "Question n sur total" text
 * next to it carries the information.
 */
export function Trail({ total, current, className }: { total: number; current: number; className?: string }) {
  return (
    <div className={cn("trail", className)} aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="contents">
          <span className="trail-step" data-state={i < current ? "done" : i === current ? "current" : "todo"}><Star /></span>
          <span className="trail-line" data-done={i < current} />
        </span>
      ))}
      <span className="trail-step trail-end" data-state={current >= total ? "done" : "todo"}><Star /></span>
    </div>
  );
}
