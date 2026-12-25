"use client";

import { Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BOOL_SPECS, CLIMATES, ENERGY_CLASSES, FUELS, NUM_SPECS, RESOLUTIONS, SPEC_GROUPS, SPEC_LABELS, cleanSpecs, formatSpec, parseSpecs, specGroupFor, type SpecKey } from "@convex/lib/specs";

type Value = Record<string, string | number | boolean>;
const UNIT: Partial<Record<SpecKey, string>> = { capacityL: "L", loadKg: "kg", btu: "BTU", powerW: "W", screenIn: "pouces", burners: "feux", widthCm: "cm", placeSettings: "couverts", flowLmin: "L/min" };
const CHOICES: Partial<Record<SpecKey, readonly string[]>> = { energyClass: ENERGY_CLASSES, climate: CLIMATES, fuel: FUELS, resolution: RESOLUTIONS };
const CHOICE_LABEL: Record<string, string> = { froid: "Froid seulement", "froid-chaud": "Froid et chaud", chaud: "Chauffage", gaz: "Gaz", electrique: "Électrique", mixte: "Gaz et électrique" };

/**
 * The structured specs the guided finder reads. Pre-filled from the name and spec lines at import;
 * empty = unknown: the product is then ranked lower and its reasons never mention that figure.
 */
export function GuideSpecsCard({ value, onChange, name, specs, categorySlug }: { value: Value; onChange: (v: Value) => void; name: string; specs: { label: string; value: string }[]; categorySlug: string | null }) {
  const group = specGroupFor(categorySlug);
  const relevant = new Set<SpecKey>(group ? SPEC_GROUPS[group] : []);
  const ordered = [...NUM_SPECS, "energyClass", "climate", "fuel", "resolution", ...BOOL_SPECS] as SpecKey[];
  const shown = group ? ordered.filter((k) => relevant.has(k) || value[k] !== undefined) : ordered;
  const set = (k: SpecKey, v: string | number | boolean | undefined) => {
    const next = { ...value };
    if (v === undefined || v === "") delete next[k];
    else next[k] = v;
    onChange(next);
  };
  const id = (k: string) => `gs-${k}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Caractéristiques du guide</CardTitle>
        <CardDescription>
          Ce que le guide « Quel appareil pour moi ? » compare. Seulement ce que le produit dit : vide = inconnu (le produit est classé plus bas et le guide n&apos;en parle pas).
          {group ? null : " Choisissez d'abord une catégorie pour ne voir que les champs utiles."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            const read = parseSpecs({ name, specs, categorySlug });
            onChange({ ...read } as Value);
            const said = (Object.keys(read) as SpecKey[]).map((k) => formatSpec(k, read, "fr")).filter(Boolean);
            toast.message(said.length ? `Lu dans le nom et la fiche : ${said.join(", ")}` : "Le nom et la fiche ne donnent aucun chiffre utile au guide.");
          }}
        >
          <Wand2 /> Relire depuis le nom et la fiche
        </Button>
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((k) => {
            const label = `${SPEC_LABELS[k].fr}${UNIT[k] ? ` (${UNIT[k]})` : ""}`;
            if ((NUM_SPECS as readonly string[]).includes(k)) {
              return (
                <div key={k} className="space-y-1.5">
                  <Label htmlFor={id(k)}>{label}</Label>
                  <Input id={id(k)} type="number" inputMode="decimal" step="any" min="0" placeholder="Inconnu" value={value[k] === undefined ? "" : String(value[k])} onChange={(e) => set(k, e.target.value === "" ? undefined : Number(e.target.value))} />
                </div>
              );
            }
            const choices = CHOICES[k];
            const current = value[k] === undefined ? "" : String(value[k]);
            return (
              <div key={k} className="space-y-1.5">
                <Label htmlFor={id(k)}>{label}</Label>
                <select id={id(k)} className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm" value={current} onChange={(e) => set(k, e.target.value === "" ? undefined : choices ? e.target.value : e.target.value === "true")}>
                  <option value="">Inconnu</option>
                  {choices ? choices.map((c) => <option key={c} value={c}>{CHOICE_LABEL[c] ?? c}</option>) : (
                    <>
                      <option value="true">Oui</option>
                      <option value="false">Non</option>
                    </>
                  )}
                </select>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">Vu par le client : {(Object.keys(cleanSpecs(value)) as SpecKey[]).map((k) => formatSpec(k, cleanSpecs(value), "fr")).filter(Boolean).join(" · ") || "rien pour le moment"}</p>
      </CardContent>
    </Card>
  );
}
