"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { GROUPS, type Criterion, type Guide, type GuideAnswer, type GuideQuestion, type L10n } from "@convex/lib/guide";
import { SPEC_LABELS, type SpecKey } from "@convex/lib/specs";
import { resetGuide, saveGuide } from "@/server/actions/guides";

const GROUP_LABEL: Record<string, string> = { fit: "Taille / adaptation", capacity: "Capacité", energy: "Économie d'énergie", ease: "Facilité", price: "Prix" };
const ROLE_LABEL: Record<GuideQuestion["role"], string> = { criteria: "Question sur le besoin", priority: "Ce qui compte le plus (change les poids)", budget: "Budget maximum" };

/** Two inputs side by side: French, then Arabic (right to left). */
function Pair({ label, value, onChange, long, hint }: { label: string; value?: L10n; onChange: (v: L10n) => void; long?: boolean; hint?: string }) {
  const v = value ?? { fr: "", ar: "" };
  const Field = long ? Textarea : Input;
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <div className="grid gap-2 md:grid-cols-2">
        <Field aria-label={`${label} (français)`} value={v.fr} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...v, fr: e.target.value })} placeholder="Français" />
        <Field aria-label={`${label} (arabe)`} dir="rtl" lang="ar" value={v.ar} onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...v, ar: e.target.value })} placeholder="العربية" />
      </div>
    </div>
  );
}

const num = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(",", ".")));

export function GuideEditor({ initial, categories }: { initial: Guide; categories: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [g, setG] = useState<Guide>(initial);
  const set = (patch: Partial<Guide>) => setG((x) => ({ ...x, ...patch }));
  const setQ = (qid: string, patch: Partial<GuideQuestion>) => setG((x) => ({ ...x, questions: x.questions.map((q) => (q.id === qid ? { ...q, ...patch } : q)) }));
  const setA = (qid: string, aid: string, patch: Partial<GuideAnswer>) => setG((x) => ({ ...x, questions: x.questions.map((q) => (q.id === qid ? { ...q, answers: q.answers.map((a) => (a.id === aid ? { ...a, ...patch } : a)) } : q)) }));
  const setC = (cid: string, patch: Partial<Criterion>) => setG((x) => ({ ...x, criteria: x.criteria.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));

  function save() {
    start(async () => {
      const res = await saveGuide(g.key, g);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Guide enregistré");
      router.refresh();
    });
  }
  function reset() {
    if (!confirm("Revenir aux textes et règles par défaut de ce guide ? Vos modifications seront perdues.")) return;
    start(async () => {
      const res = await resetGuide(g.key);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Guide remis par défaut");
      router.refresh();
      location.reload();
    });
  }

  const answersOf = (qid?: string) => g.questions.find((q) => q.id === qid)?.answers ?? [];
  const specLabel = (s: SpecKey | "category") => (s === "category" ? "Catégorie" : SPEC_LABELS[s]?.fr ?? s);

  return (
    <div className="space-y-6 pb-24">
      <Card className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Général</h2>
          <label className="flex items-center gap-2 text-sm">Guide actif <Switch checked={g.enabled} onCheckedChange={(enabled) => set({ enabled })} /></label>
        </div>
        <Pair label="Nom (tuile)" value={g.name} onChange={(name) => set({ name })} />
        <Pair label="Dans « Je cherche… »" hint="Avec l'article : « un réfrigérateur »." value={g.article} onChange={(article) => set({ article })} />
        <Pair label="Titre de la page guide d'achat (H1)" value={g.title} onChange={(title) => set({ title })} />
        <Pair label="Introduction de la page guide d'achat" long value={g.intro} onChange={(intro) => set({ intro })} />
        <Pair label="Description Google (vide = automatique)" value={g.metaDescription} onChange={(metaDescription) => set({ metaDescription })} />
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Catégories cherchées (sous-catégories incluses)</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = g.categorySlugs.includes(c.slug);
              return (
                <button key={c.slug} type="button" aria-pressed={on} onClick={() => set({ categorySlugs: on ? g.categorySlugs.filter((s) => s !== c.slug) : [...g.categorySlugs, c.slug] })} className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground"}`}>
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Questions</h2>
        {g.questions.map((q, qi) => (
          <Card key={q.id} className={`space-y-4 p-5 ${q.enabled ? "" : "opacity-70"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2"><Badge variant="outline">Question {qi + 1}</Badge><span className="text-sm text-muted-foreground">{ROLE_LABEL[q.role]}</span></div>
              <label className="flex items-center gap-2 text-sm">Posée <Switch checked={q.enabled} onCheckedChange={(enabled) => setQ(q.id, { enabled })} /></label>
            </div>
            <Pair label="Question" value={q.title} onChange={(title) => setQ(q.id, { title })} />
            <Pair label="Aide sous la question (facultatif)" value={q.help} onChange={(help) => setQ(q.id, { help })} />
            <div className="space-y-3">
              <p className="text-sm font-medium">Réponses</p>
              {q.answers.map((a) => (
                <div key={a.id} className="space-y-3 rounded-lg border p-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1"><Pair label="Réponse (bouton)" value={a.label} onChange={(label) => setA(q.id, a.id, { label })} /></div>
                    {q.role !== "priority" && q.answers.length > 2 ? (
                      <Button type="button" variant="ghost" size="icon" aria-label="Supprimer cette réponse" onClick={() => setQ(q.id, { answers: q.answers.filter((x) => x.id !== a.id) })}><Trash2 /></Button>
                    ) : null}
                  </div>
                  {q.role === "criteria" ? <Pair label="Dans une phrase (facultatif)" hint="« pour une famille de 5 personnes ou plus » ; vide = la réponse." value={a.phrase} onChange={(phrase) => setA(q.id, a.id, { phrase })} /> : null}
                  {q.role === "budget" ? (
                    <div className="max-w-xs space-y-1.5"><Label htmlFor={`mp-${q.id}-${a.id}`}>Prix maximum (DH, vide = sans limite)</Label><Input id={`mp-${q.id}-${a.id}`} inputMode="numeric" value={a.maxPrice ?? ""} onChange={(e) => setA(q.id, a.id, { maxPrice: num(e.target.value) })} /></div>
                  ) : null}
                  {q.role === "priority" ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {[...GROUPS, "price" as const].map((k) => (
                        <div key={k} className="space-y-1"><Label htmlFor={`b-${a.id}-${k}`} className="text-xs">{GROUP_LABEL[k]} ×</Label><Input id={`b-${a.id}-${k}`} inputMode="decimal" value={a.boost?.[k] ?? ""} placeholder="1" onChange={(e) => setA(q.id, a.id, { boost: { ...a.boost, [k]: num(e.target.value) } })} /></div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {q.role !== "priority" && q.answers.length < 8 ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setQ(q.id, { answers: [...q.answers, { id: `r${Date.now().toString(36)}`, label: { fr: "Nouvelle réponse", ar: "" } }] })}><Plus /> Ajouter une réponse</Button>
              ) : null}
            </div>
          </Card>
        ))}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Règles de choix</h2>
          <p className="text-sm text-muted-foreground">Chaque règle compare un chiffre de la fiche produit à la réponse. Un produit sans ce chiffre est classé plus bas et la raison n'est pas affichée. {"{value}"} = le chiffre du produit, {"{answer}"} = la réponse du client.</p>
        </div>
        {g.criteria.map((c) => {
          const answers = answersOf(c.question);
          return (
            <Card key={c.id} className={`space-y-4 p-5 ${c.enabled ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{c.label.fr}</p>
                  <p className="text-sm text-muted-foreground">Chiffre lu : {specLabel(c.spec)} · {GROUP_LABEL[c.group]}{c.hard ? " · exclut les produits qui ne correspondent pas" : ""}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2"><Label htmlFor={`w-${c.id}`} className="text-sm">Poids (0–10)</Label><Input id={`w-${c.id}`} className="w-20" inputMode="decimal" value={c.weight} onChange={(e) => setC(c.id, { weight: num(e.target.value) ?? 0 })} /></div>
                  <label className="flex items-center gap-2 text-sm">Active <Switch checked={c.enabled} onCheckedChange={(enabled) => setC(c.id, { enabled })} /></label>
                </div>
              </div>
              {c.kind === "range" && c.question ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Plage conseillée par réponse</p>
                  {answers.map((a) => {
                    const r = c.ranges?.[a.id] ?? {};
                    const put = (patch: { min?: number; max?: number }) => setC(c.id, { ranges: { ...c.ranges, [a.id]: { ...r, ...patch } } });
                    return (
                      <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_6rem_6rem] items-center gap-2">
                        <span className="text-sm">{a.label.fr}</span>
                        <Input aria-label={`${a.label.fr} : minimum`} placeholder="min" inputMode="decimal" value={r.min ?? ""} onChange={(e) => put({ min: num(e.target.value) })} />
                        <Input aria-label={`${a.label.fr} : maximum`} placeholder="max" inputMode="decimal" value={r.max ?? ""} onChange={(e) => put({ max: num(e.target.value) })} />
                      </div>
                    );
                  })}
                </div>
              ) : null}
              {c.kind === "match" ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Valeurs voulues (séparées par des virgules)</p>
                  {(c.question ? answers.map((a) => ({ id: a.id, label: a.label.fr })) : [{ id: "*", label: "Toujours" }]).map((a) => (
                    <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-2">
                      <span className="text-sm">{a.label}</span>
                      <Input aria-label={`${a.label} : valeurs voulues`} value={(c.wants?.[a.id] ?? []).join(", ")} onChange={(e) => setC(c.id, { wants: { ...c.wants, [a.id]: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } })} />
                    </div>
                  ))}
                </div>
              ) : null}
              <Pair label="Raison affichée avec une proposition" value={c.reason} onChange={(reason) => setC(c.id, { reason })} />
              <Pair label="Question de la page guide d'achat (facultatif)" hint="Utilisez {answer}, par exemple « Quelle capacité pour {answer} ? »." value={c.seoQuestion} onChange={(seoQuestion) => setC(c.id, { seoQuestion })} />
              <Pair label="Conseil (page guide d'achat)" long value={c.advice} onChange={(advice) => setC(c.id, { advice })} />
            </Card>
          );
        })}
      </section>

      <Card className="space-y-5 p-5">
        <h2 className="text-lg font-semibold">Textes des propositions</h2>
        <Pair label="Raison du « Moins cher »" hint="{price} = le prix." value={g.texts.cheapest} onChange={(cheapest) => set({ texts: { ...g.texts, cheapest } })} />
        <Pair label="Raison quand un budget est choisi" hint="{price} = le prix, {budget} = le budget." value={g.texts.budget} onChange={(budget) => set({ texts: { ...g.texts, budget } })} />
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 backdrop-blur lg:ps-64">
        <div className="mx-auto flex max-w-5xl justify-end gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={reset}><RotateCcw /> Revenir au défaut</Button>
          <Button type="button" disabled={pending} onClick={save}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Enregistrer</Button>
        </div>
      </div>
    </div>
  );
}
