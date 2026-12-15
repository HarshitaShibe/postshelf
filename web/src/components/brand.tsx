import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The Postshelf mark: three items standing on a shelf, the tallest one a
 * bookmark in the accent colour. Same drawing as app/icon.svg and the
 * generated share and home-screen images.
 */
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="4" y="7" width="4" height="11.5" rx="1.2" fill="currentColor" />
      <path d="M10.2 3.6c0-.6.4-1 1-1h2.6c.6 0 1 .4 1 1v14.9l-2.3-1.7-2.3 1.7Z" fill="var(--logo-accent, #a5b4fc)" />
      <rect x="16.6" y="6.2" width="4" height="12.3" rx="1.2" fill="currentColor" transform="rotate(14 18.6 18.5)" opacity="0.85" />
      <rect x="2.5" y="19.6" width="19" height="1.9" rx="0.95" fill="currentColor" />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-[9px] bg-fg text-bg shadow-sm ring-1 ring-black/5 [--logo-accent:#a5b4fc] dark:[--logo-accent:#4f46e5]",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 to-transparent" />
      <LogoGlyph className="relative h-[68%] w-[68%]" />
    </span>
  );
}

export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2", className)}>
      <LogoMark className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-rotate-6 group-hover:scale-105" />
      <span className="text-[17px] font-semibold tracking-[-0.03em]">
        Post<span className="text-muted transition-colors group-hover:text-fg">shelf</span>
      </span>
    </Link>
  );
}
