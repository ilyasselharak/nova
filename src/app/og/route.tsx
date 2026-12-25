import { ImageResponse } from "next/og";

// Fallback social sharing image (used when no image is set in Admin → SEO).
// Served as a plain route instead of the `opengraph-image` file convention, because that
// convention overrides every page's own og:image (product and category photos).
const size = { width: 1200, height: 630 };

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#f4f6fc", color: "#1e2257" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="88" height="88" viewBox="0 0 64 64"><path d="M32 6 C34 22 42 30 58 32 C42 34 34 42 32 58 C30 42 22 34 6 32 C22 30 30 22 32 6 Z" fill="#3d4bf0" /><circle cx="51" cy="13" r="5" fill="#ff6f9c" /></svg>
          <div style={{ fontSize: 58, fontWeight: 700 }}>ElectroNova</div>
        </div>
        <div style={{ display: "flex", fontSize: 80, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>Quel appareil pour moi ?</div>
        <div style={{ fontSize: 32, color: "#4a4f7a" }}>Quelques questions simples, 3 appareils qui vous conviennent. Paiement à la livraison.</div>
      </div>
    ),
    size,
  );
}
