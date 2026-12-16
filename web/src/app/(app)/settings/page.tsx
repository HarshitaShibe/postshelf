import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/server/auth";
import { getProfile } from "@/server/queries";
import { PageHeader } from "@/components/ui/misc";
import { DeleteAccountForm, ExportButtons, ProfileForm } from "@/components/app/settings-forms";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { PalettePicker } from "@/components/app/palette-picker";
import { ApiTokens } from "@/components/app/api-tokens";
import { SaveBookmark } from "@/components/app/save-bookmark";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const [profile, tokens] = await Promise.all([
    getProfile(user.id),
    supabase.from("api_tokens").select("id,name,token_prefix,created_at,last_used_at").order("created_at", { ascending: false }),
  ]);
  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />
      <div className="space-y-6">
        <Section title="Profile" description="How you appear in the app.">
          <ProfileForm displayName={profile?.display_name ?? ""} email={user.email ?? ""} />
        </Section>
        <Section title="Appearance" description="Pick light or dark, and a colour theme. Saved on this device.">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted">Mode</span>
              <ThemeToggle />
            </div>
            <PalettePicker />
          </div>
        </Section>
        <Section id="extension" title="Browser extension" description="Connect the Chrome extension from its Connect button, or create a token here. Each token can save posts to your library.">
          <p className="mb-4 text-ui text-muted">
            Not installed yet?{" "}
            <Link href="/get-extension" className="font-medium text-fg underline underline-offset-4">
              Get the extension
            </Link>{" "}
            for Chrome, Edge, Brave, Arc or Opera.
          </p>
          <ApiTokens tokens={tokens.data ?? []} />
        </Section>
        <Section id="bookmark" title="Save from any browser" description="A bookmark that saves the page you're on. Works in Safari (Mac, iPhone, iPad), Firefox, Chrome and Edge, with nothing to install.">
          <SaveBookmark />
        </Section>
        <Section title="Export your data" description="Download your whole library — posts, notes, tags and collections.">
          <ExportButtons />
        </Section>
        <Section title="Privacy" description="What we store.">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Only the links you save and the titles, notes, tags and collections you write.</li>
            <li>We never read, copy or scrape the content of LinkedIn posts or other pages, and never touch your LinkedIn account. Short links (bit.ly, lnkd.in…) are followed on our server only to find where they lead; the pages themselves are never downloaded.</li>
            <li>Your library is private to your account, enforced at the database level.</li>
          </ul>
        </Section>
        <section className="rounded-xl border border-danger/30 bg-surface p-5 shadow-sm">
          <h2 className="type-h2 text-danger">Delete account</h2>
          <p className="mb-4 mt-0.5 text-ui text-muted">Permanently delete your account and all of its data.</p>
          <DeleteAccountForm />
        </section>
      </div>
    </div>
  );
}

function Section({ title, description, children, id }: { title: string; description: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="type-h2">{title}</h2>
      <p className="mb-4 mt-0.5 text-ui text-muted">{description}</p>
      {children}
    </section>
  );
}
