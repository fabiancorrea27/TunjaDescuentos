import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 } as const;

const palette = {
  canvas: "#f7f4ee",
  ink: "#26221d",
  muted: "#6c6358",
  line: "#d7cfc2",
  accent: "#0a6c49",
} as const;

type OgImageContent = {
  kicker: string;
  title: string;
  detail: string;
};

export function renderOgImage({
  kicker,
  title,
  detail,
}: OgImageContent): ImageResponse {
  const titleSize = title.length > 64 ? 44 : title.length > 40 ? 56 : 72;
  const clippedDetail =
    detail.length > 110 ? `${detail.slice(0, 108).trimEnd()}…` : detail;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: palette.canvas,
          color: palette.ink,
          padding: "64px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 56,
              height: 56,
              borderRadius: 14,
              backgroundColor: palette.accent,
              color: palette.canvas,
              fontSize: 28,
              fontWeight: 700,
              marginRight: 18,
            }}
          >
            %
          </div>
          <span
            style={{
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: palette.accent,
            }}
          >
            OFERTAS TUNJA
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderTop: `2px solid ${palette.line}`,
            paddingTop: 30,
          }}
        >
          <span
            style={{
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: palette.muted,
              marginBottom: 14,
            }}
          >
            {kicker.toUpperCase()}
          </span>
          <span
            style={{
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </span>
          <span
            style={{
              fontSize: 26,
              color: palette.muted,
              lineHeight: 1.3,
              marginTop: 16,
            }}
          >
            {clippedDetail}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${palette.line}`,
            paddingTop: 20,
            fontSize: 22,
            color: palette.muted,
          }}
        >
          <span>Ofertas de restaurantes en Tunja</span>
          <span style={{ color: palette.accent, fontWeight: 600 }}>
            Actualizadas desde Instagram
          </span>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
