import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The Postshelf mark: a white bookmark in front of a grey saved card, on a black tile.
 * Same drawing as app/icon.svg (which also feeds the extension and email PNGs
 * via scripts/render-icons.mjs) and the generated share/home-screen images.
 */
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="9" y="2.5" width="10.5" height="13.5" rx="2.6" fill="#a1a1aa" fillOpacity="0.75" />
      <path
        d="M4.5 8.6A2.6 2.6 0 0 1 7.1 6h7.3A2.6 2.6 0 0 1 17 8.6v12.2c0 .8-.9 1.3-1.6.8l-4.65-3.3-4.65 3.3c-.7.5-1.6 0-1.6-.8Z"
        fill="#fff"
      />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-[8px] bg-[linear-gradient(135deg,#52525b,#18181b_58%,#09090b)] shadow-[0_1px_2px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.18)] dark:ring-1 dark:ring-white/15",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_90%_at_30%_0%,rgb(255_255_255/0.18),transparent)]" />
      <LogoGlyph className="relative h-[75%] w-[75%]" />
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
