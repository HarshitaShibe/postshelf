import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The Postshelf mark, black and white and static: a white bookmark in front of
 * an outlined saved card, on a flat black tile.
 * Same drawing as app/icon.svg (which also feeds the extension and email PNGs
 * via scripts/render-icons.mjs) and the generated share/home-screen images.
 */
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="9.4" y="2.9" width="9.7" height="12.7" rx="2.3" fill="none" stroke="#fff" strokeWidth="1.6" />
      <path
        d="M4.5 8.6A2.6 2.6 0 0 1 7.1 6h7.3A2.6 2.6 0 0 1 17 8.6v12.2c0 .8-.9 1.3-1.6.8l-4.65-3.3-4.65 3.3c-.7.5-1.6 0-1.6-.8Z"
        fill="#fff"
        stroke="#000"
        strokeWidth="1.6"
        paintOrder="stroke"
      />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-[8px] bg-black dark:ring-1 dark:ring-white/20",
        className,
      )}
    >
      <LogoGlyph className="h-[75%] w-[75%]" />
    </span>
  );
}

export function Brand({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-[-0.03em]">
        Post<span className="text-muted">shelf</span>
      </span>
    </Link>
  );
}
