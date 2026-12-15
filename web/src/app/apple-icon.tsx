import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the bookmark mark on a dark tile. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#18181b" }}>
        <svg width="112" height="112" viewBox="0 0 24 24">
          <rect x="4" y="7" width="4" height="11.5" rx="1.2" fill="#ffffff" />
          <path d="M10.2 3.6c0-.6.4-1 1-1h2.6c.6 0 1 .4 1 1v14.9l-2.3-1.7-2.3 1.7Z" fill="#a5b4fc" />
          <rect x="16.6" y="6.2" width="4" height="12.3" rx="1.2" fill="#ffffff" opacity="0.85" transform="rotate(14 18.6 18.5)" />
          <rect x="2.5" y="19.6" width="19" height="1.9" rx="0.95" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
