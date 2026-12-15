import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: the bookmark mark on a dark tile. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #8b7dff, #4f46e5 55%, #3127b8)" }}>
        <svg width="124" height="124" viewBox="0 0 24 24">
          <rect x="9" y="2.5" width="10.5" height="13.5" rx="2.6" fill="#ffffff" fillOpacity="0.42" />
          <path d="M4.5 8.6A2.6 2.6 0 0 1 7.1 6h7.3A2.6 2.6 0 0 1 17 8.6v12.2c0 .8-.9 1.3-1.6.8l-4.65-3.3-4.65 3.3c-.7.5-1.6 0-1.6-.8Z" fill="#ffffff" />
        </svg>
      </div>
    ),
    size,
  );
}
