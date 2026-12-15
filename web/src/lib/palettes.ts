/** Colour themes for the app. "classic" is the default (no attribute set). */
export const PALETTES = [
  { id: "classic", label: "Classic", accent: "#4f46e5", tint: "#f4f4f2" },
  { id: "mono", label: "Mono", accent: "#18181b", tint: "#f4f4f5" },
  { id: "ocean", label: "Ocean", accent: "#0369a1", tint: "#eef4f8" },
  { id: "forest", label: "Forest", accent: "#047857", tint: "#eff4ee" },
  { id: "sunset", label: "Sunset", accent: "#c2410c", tint: "#f7f1ea" },
  { id: "rose", label: "Rose", accent: "#be123c", tint: "#f7eff2" },
  { id: "lavender", label: "Lavender", accent: "#6d28d9", tint: "#f2f0f8" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];
export const PALETTE_KEY = "postshelf-palette";

export function isPalette(v: unknown): v is PaletteId {
  return typeof v === "string" && PALETTES.some((p) => p.id === v);
}

/** Runs before first paint (inline in <head>) so the saved theme never flashes. */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem(${JSON.stringify(PALETTE_KEY)});if(p&&p!=="classic"&&${JSON.stringify(
  PALETTES.map((p) => p.id),
)}.indexOf(p)>-1)document.documentElement.setAttribute("data-palette",p)}catch(e){}`;
