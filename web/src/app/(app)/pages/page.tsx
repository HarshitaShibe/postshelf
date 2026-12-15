import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { listPages } from "@/server/pages";
import { getCurrentSpace } from "@/server/workspace";
import { PageHeader } from "@/components/ui/misc";
import { PagesIndex } from "@/components/app/pages-index";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage() {
  const [pages, space] = await Promise.all([listPages(), getCurrentSpace()]);
  return (
    <>
      <PageHeader
        title="Pages"
        description={
          space.type === "workspace"
            ? `Documents everyone in ${space.name} can read${space.canEdit ? " and edit" : ""}: plans, research and reading lists, with links to your saved items.`
            : "Your documents: plans, research and reading lists, with links to your saved items. Share any page with a link."
        }
        icon={<FileText className="h-5 w-5 text-faint" />}
      />
      <PagesIndex pages={pages} canEdit={space.canEdit} />
    </>
  );
}
