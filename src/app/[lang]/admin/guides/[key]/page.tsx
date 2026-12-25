import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { isAdmin, requireStaffPage } from "@/lib/session";
import { getAdminGuide } from "@/server/queries/admin";
import { GuideEditor } from "./guide-editor";

export const metadata = { title: "Modifier un guide" };

export default async function GuideEditPage({ params }: PageProps<"/[lang]/admin/guides/[key]">) {
  const user = await requireStaffPage();
  if (!isAdmin(user)) redirect("/admin");
  const { key } = await params;
  const data = await getAdminGuide(key);
  if (!data) notFound();
  return (
    <>
      <PageHeader title={`Guide : ${data.guide.name.fr}`} description="Chaque texte existe en français et en arabe. Une case arabe vide affiche le texte français." />
      <GuideEditor initial={data.guide} categories={data.categories} />
    </>
  );
}
