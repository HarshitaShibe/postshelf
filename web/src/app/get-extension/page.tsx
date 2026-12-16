import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { GetExtension } from "@/components/get-extension";
import { buttonClasses } from "@/components/ui/button";
import { getSessionUser } from "@/server/auth";

export const metadata: Metadata = {
  title: "Get the browser extension",
  description: "Save LinkedIn posts and any link to Postshelf in one click, from Chrome, Edge, Brave, Arc or Opera.",
};

export default async function GetExtensionPage() {
  const user = await getSessionUser();
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <Brand href={user ? "/dashboard" : "/"} />
        <Link href={user ? "/dashboard" : "/signup"} className={buttonClasses("outline", "sm")}>
          {user ? "Your library" : "Create a free account"}
        </Link>
      </header>
      <h1 className="mt-12 text-3xl font-semibold tracking-tight sm:text-4xl">Get the Postshelf extension</h1>
      <p className="mt-3 max-w-xl text-reading text-muted">
        Save the LinkedIn post you&apos;re reading, or any link, in one click, with your own title, notes, tags and collection. For Chrome, Edge, Brave, Arc and Opera on a computer.
      </p>
      <GetExtension signedIn={Boolean(user)} />
    </div>
  );
}
