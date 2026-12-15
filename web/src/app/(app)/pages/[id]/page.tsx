import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getLinkedItems, getPage } from "@/server/pages";
import { getCurrentSpace } from "@/server/workspace";
import { PageEditor } from "@/components/app/page-editor";
import { SheetEditor } from "@/components/app/sheet-editor";
import { CalendarEditor } from "@/components/app/calendar-editor";
import { parseSheet } from "@/lib/sheets";
import { parseCalendar } from "@/lib/calendar";

export async function generateMetadata({ params }: PageProps<"/pages/[id]">): Promise<Metadata> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return { title: "Page" };
  const page = await getPage(id);
  return { title: page ? page.title || "Untitled" : "Page" };
}

export default async function PageView({ params }: PageProps<"/pages/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [page, space] = await Promise.all([getPage(id), getCurrentSpace()]);
  if (!page) notFound();
  const canShare = space.type === "personal" || space.canManage;
  const common = {
    key: page.id,
    id: page.id,
    initialTitle: page.title,
    initialIcon: page.icon,
    updatedAt: page.updated_at,
    canEdit: space.canEdit,
    canShare,
    shared: page.shared,
    spaceName: space.type === "workspace" ? space.name : null,
  };
  if (page.kind === "sheet") {
    const { key, ...rest } = common;
    return <SheetEditor key={key} {...rest} initialSheet={parseSheet(page.raw)} />;
  }
  if (page.kind === "calendar") {
    const { key, ...rest } = common;
    return <CalendarEditor key={key} {...rest} initialCalendar={parseCalendar(page.raw)} />;
  }
  const items = await getLinkedItems(page.content);

  return (
    <PageEditor
      key={page.id}
      id={page.id}
      initialTitle={page.title}
      initialIcon={page.icon}
      initialBlocks={page.content}
      initialItems={items}
      updatedAt={page.updated_at}
      canEdit={space.canEdit}
      canShare={canShare}
      shared={page.shared}
      spaceName={space.type === "workspace" ? space.name : null}
    />
  );
}
