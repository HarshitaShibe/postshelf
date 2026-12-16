import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { APP_NAME, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-6">
      <Brand />
      <h1 className="type-h1 mt-10">Privacy</h1>
      <p className="mt-2 text-sm text-faint">Last updated 16 December 2026</p>
      <div className="mt-8 space-y-5 text-reading text-muted hyphens-auto sm:text-justify">
        <p>{APP_NAME} stores only what you give it: your account email and name, the links you save (LinkedIn posts or other web pages), the short link a link was saved from, and the titles, descriptions, notes, tags, collections and pages you create.</p>
        <p>We do not scrape or store the content of LinkedIn posts, and we never request LinkedIn pages. When you save a short link (bit.ly, lnkd.in and similar), our server asks the link service where it redirects to. When you save a link from another website, our server requests that page once to read the public summary it publishes about itself (its title, description, preview image and, for papers, authors), or asks GitHub&apos;s and YouTube&apos;s public APIs for a repository&apos;s or video&apos;s summary; that summary is kept with your saved item to show a preview, and the page itself is not stored. These requests carry no cookies or account details. On linkedin.com, the browser extension reads only post IDs: the one you right-click when you choose Save to Postshelf, or the ones on screen when you open the extension on a LinkedIn page that isn&apos;t a single post. It never reads post text. When you click the extension on another website, it uses that tab&apos;s title to suggest one; the title is stored only if you save it. The &quot;Save to Postshelf&quot; bookmark (Settings) reads only the address of the page you click it on and opens Postshelf with it. Preview images are shown straight from the site that published them, so that site can see your browser load the image (without a referrer); the image itself is not copied to our servers. We never ask for your LinkedIn password, never read LinkedIn cookies, and do not use LinkedIn&apos;s private APIs.</p>
        <p>Your library is private to your account. Access is enforced by row-level security in our database, not only by the app.</p>
        <p>If you share a collection, the people you invite, or anyone with its link if you turn the link on, can see the collection&apos;s name and description, your display name, and the links, titles, descriptions, authors, dates and tags of its posts that aren&apos;t archived. Your notes are never shared. You can turn the link off or remove people at any time.</p>
        <p>If you turn on the link for a page, anyone with it can read the page, your display name (or the workspace name), and the title, link and author of saved items the page links to. Notes on those items are never shared. Turning the link off stops it working at once.</p>
        <p>Workspaces are shared libraries. Everything in a workspace, including notes on its posts, is visible to its members, and members can see each other&apos;s email addresses. When you invite someone to a workspace or collection, we email that address once with your name, the workspace or collection name and a link to accept; the address is used for nothing else. Your personal library is never visible to workspace members. If you delete your account, workspaces you own are deleted; posts you added to other people&apos;s workspaces stay there.</p>
        <p>When something breaks, we may send an error report to Sentry, our error-monitoring service, so we can fix it. A report contains the error, the address of the page without anything after the &quot;?&quot;, and your browser&apos;s name and version. It never contains your email address, notes, saved links, searches, cookies or passwords, and we don&apos;t record your screen or track how you use the app.</p>
        <p>You can delete any post, collection, tag or page at any time, export all your data, and delete your account from Settings.</p>
        <p>
          Questions, or a request about your data (a copy, a correction or deletion)? Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-fg underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          . You can also export or delete everything yourself from Settings.
        </p>
        <p>{APP_NAME} is an independent product and is not affiliated with, endorsed by, or sponsored by LinkedIn Corporation.</p>
      </div>
    </div>
  );
}
