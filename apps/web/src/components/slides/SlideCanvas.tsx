import type { SlideAspectRatio, SlidePageItem, SlideThemeId } from "@lingshu/shared";
import type { CSSProperties, Ref } from "react";

/**
 * 海报单页渲染（净室自研版式）。
 * 以固定的逻辑尺寸渲染（9:16 为 360×640，16:9 为 640×360），导出时按 3 倍放大到 1080×1920 / 1920×1080。
 * 海报自身配色固定，不受应用深浅色模式影响。
 */

export const SLIDE_SIZE: Record<SlideAspectRatio, { width: number; height: number }> = {
  "9:16": { width: 360, height: 640 },
  "16:9": { width: 640, height: 360 }
};

interface SlideTheme {
  background: string;
  headline: string;
  body: string;
  badgeBg: string;
  badgeText: string;
  accent: string;
  panel: string;
}

export const SLIDE_THEMES: Record<SlideThemeId, SlideTheme> = {
  festive_red: {
    background: "radial-gradient(circle at 20% 15%, #F87171 0%, transparent 45%), linear-gradient(160deg, #B91C1C 0%, #7F1D1D 100%)",
    headline: "#FEF3C7",
    body: "#FFFFFF",
    badgeBg: "#FDE68A",
    badgeText: "#7F1D1D",
    accent: "#FCD34D",
    panel: "rgba(127, 29, 29, 0.55)"
  },
  gold_trust: {
    background: "radial-gradient(circle at 80% 10%, rgba(245, 158, 11, 0.35) 0%, transparent 50%), linear-gradient(165deg, #1E293B 0%, #0F172A 100%)",
    headline: "#FCD34D",
    body: "#F8FAFC",
    badgeBg: "#F59E0B",
    badgeText: "#0F172A",
    accent: "#FBBF24",
    panel: "rgba(15, 23, 42, 0.6)"
  },
  fresh_green: {
    background: "radial-gradient(circle at 15% 85%, rgba(163, 230, 53, 0.35) 0%, transparent 50%), linear-gradient(160deg, #166534 0%, #14532D 100%)",
    headline: "#ECFCCB",
    body: "#FFFFFF",
    badgeBg: "#BEF264",
    badgeText: "#14532D",
    accent: "#A3E635",
    panel: "rgba(20, 83, 45, 0.55)"
  },
  warm_orange: {
    background: "radial-gradient(circle at 75% 20%, rgba(254, 215, 170, 0.5) 0%, transparent 48%), linear-gradient(160deg, #C2410C 0%, #9A3412 100%)",
    headline: "#FFF7ED",
    body: "#FFFFFF",
    badgeBg: "#FFF7ED",
    badgeText: "#9A3412",
    accent: "#FDBA74",
    panel: "rgba(124, 45, 18, 0.5)"
  }
};

export interface SlideCanvasProps {
  slide: SlidePageItem;
  aspectRatio: SlideAspectRatio;
  themeId: SlideThemeId;
  onEdit?: () => void;
  ref?: Ref<HTMLDivElement>;
}

export function SlideCanvas({ slide, aspectRatio, themeId, onEdit, ref }: SlideCanvasProps) {
  const theme = SLIDE_THEMES[themeId];
  const size = SLIDE_SIZE[aspectRatio];
  const portrait = aspectRatio === "9:16";
  const isCover = slide.layoutKind === "cover";
  const isPromo = slide.layoutKind === "promo_price";
  const headlineSize = isCover || isPromo ? (portrait ? 40 : 44) : portrait ? 30 : 34;

  const root: CSSProperties = {
    width: size.width,
    height: size.height,
    background: theme.background,
    color: theme.body,
    fontFamily: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
    position: "relative",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    justifyContent: isCover ? "flex-end" : "center",
    padding: portrait ? "40px 28px" : "28px 44px",
    boxSizing: "border-box"
  };

  const editable = onEdit
    ? { role: "button" as const, tabIndex: 0, onClick: onEdit, onKeyDown: (event: { key: string }) => (event.key === "Enter" ? onEdit() : undefined) }
    : {};

  return (
    <div ref={ref} style={root} data-slide-index={slide.pageIndex}>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          right: -60,
          bottom: -60,
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: theme.accent,
          opacity: 0.18
        }}
      />
      {slide.highlightBadge ? (
        <span
          style={{
            position: "absolute",
            top: portrait ? 28 : 22,
            left: portrait ? 28 : 44,
            background: theme.badgeBg,
            color: theme.badgeText,
            fontWeight: 800,
            fontSize: 16,
            padding: "6px 14px",
            borderRadius: 999
          }}
        >
          {slide.highlightBadge}
        </span>
      ) : null}
      <div {...editable} style={{ cursor: onEdit ? "pointer" : "default", position: "relative", outline: "none" }}>
        {slide.layoutKind === "story_quote" ? (
          <div style={{ fontSize: 64, lineHeight: 0.6, color: theme.accent, fontWeight: 900 }}>“</div>
        ) : null}
        <h3
          style={{
            margin: 0,
            fontSize: headlineSize,
            lineHeight: 1.2,
            fontWeight: 900,
            color: theme.headline,
            letterSpacing: "0.01em",
            textShadow: "0 2px 12px rgba(0,0,0,0.18)"
          }}
        >
          {slide.headline}
        </h3>
        {slide.bodyLines.length > 0 ? (
          <div
            style={{
              marginTop: 18,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              ...(slide.layoutKind === "bullets" || slide.layoutKind === "contact_cta"
                ? { background: theme.panel, borderRadius: 18, padding: "16px 18px" }
                : {})
            }}
          >
            {slide.bodyLines.map((line, index) => (
              <p key={index} style={{ margin: 0, fontSize: portrait ? 20 : 22, lineHeight: 1.45, fontWeight: 700, display: "flex", gap: 10 }}>
                {slide.layoutKind === "bullets" ? <span style={{ color: theme.accent }}>●</span> : null}
                <span>{line}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
