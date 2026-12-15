import { ImageResponse } from "next/og";
import { APP_NAME, APP_TAGLINE } from "@/lib/site";

export const alt = `${APP_NAME}: ${APP_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const CHIPS = ["LinkedIn posts", "Papers", "GitHub repos", "YouTube videos", "Articles"];

/** The card shown when the site's link is shared (Slack, WhatsApp, LinkedIn, X…). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#fbfbfa",
          backgroundImage:
            "radial-gradient(circle at 12% 20%, rgba(139,140,248,0.55), transparent 42%), radial-gradient(circle at 58% 0%, rgba(247,183,163,0.55), transparent 40%), radial-gradient(circle at 95% 70%, rgba(125,211,192,0.55), transparent 42%), radial-gradient(circle at 40% 110%, rgba(196,181,253,0.5), transparent 45%)",
          color: "#18181b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "#18181b", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="36" height="36" viewBox="0 0 24 24">
          <rect x="4" y="7" width="4" height="11.5" rx="1.2" fill="#ffffff" />
          <path d="M10.2 3.6c0-.6.4-1 1-1h2.6c.6 0 1 .4 1 1v14.9l-2.3-1.7-2.3 1.7Z" fill="#a5b4fc" />
          <rect x="16.6" y="6.2" width="4" height="12.3" rx="1.2" fill="#ffffff" opacity="0.85" transform="rotate(14 18.6 18.5)" />
          <rect x="2.5" y="19.6" width="19" height="1.9" rx="0.95" fill="#ffffff" />
        </svg>
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>{APP_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 86, fontWeight: 700, letterSpacing: -4, lineHeight: 1.02, maxWidth: 950 }}>{APP_TAGLINE}</div>
          <div style={{ marginTop: 26, fontSize: 30, color: "#4b4b55", maxWidth: 900 }}>
            Save the posts, papers and videos worth keeping, with your notes. Find them again in seconds.
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {CHIPS.map((c) => (
            <div key={c} style={{ display: "flex", padding: "10px 20px", borderRadius: 999, background: "rgba(255,255,255,0.8)", border: "1px solid #e6e6e3", fontSize: 22, color: "#3f3f46" }}>
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
