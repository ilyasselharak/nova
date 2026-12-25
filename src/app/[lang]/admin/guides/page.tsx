import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { isAdmin, requireStaffPage } from "@/lib/session";
import { listAdminGuides } from "@/server/queries/admin";

export const metadata = { title: "Guides" };

export default async function GuidesAdminPage() {
  const user = await requireStaffPage();
  if (!isAdmin(user)) redirect("/admin");
  const guides = await listAdminGuides();
  return (
    <>
      <PageHeader title="Guides « Quel appareil pour moi ? »" description="Les questions, les réponses, les règles et les textes de chaque guide. Les propositions ne citent que les chiffres présents sur les fiches : remplissez les « Caractéristiques pour le guide » des produits pour de meilleurs résultats." />
      <Card className="divide-y py-0">
        {guides.map((g) => (
          <Link key={g.key} href={`/admin/guides/${g.key}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-5 hover:bg-muted/50">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{g.name.fr}</span>
              <span className="block text-sm text-muted-foreground">{g.title.fr}</span>
            </span>
            <span className="text-sm text-muted-foreground">{g.steps} questions · {g.count} produits ({g.withSpecs} avec caractéristiques)</span>
            {g.enabled ? null : <Badge variant="secondary">Désactivé</Badge>}
            {g.updatedAt ? <Badge variant="outline">Modifié</Badge> : <Badge variant="outline">Texte par défaut</Badge>}
          </Link>
        ))}
      </Card>
    </>
  );
}
