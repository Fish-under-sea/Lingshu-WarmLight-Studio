import { useId } from "react";

/** 原创暖光灯笼标识（纯 SVG，净室绘制）。 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const body = `ls-mark-body-${uid}`;
  const glow = `ls-mark-glow-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={body} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FB923C" />
          <stop offset="1" stopColor="#DB2777" />
        </linearGradient>
        <radialGradient id={glow} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#FFF7ED" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFF7ED" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="18" y="4" width="12" height="5" rx="2" fill="#7C2D12" />
      <path d="M24 9 C 11 10, 8 18, 8 25 C 8 32, 11 39, 24 40 C 37 39, 40 32, 40 25 C 40 18, 37 10, 24 9 Z" fill={`url(#${body})`} />
      <path d="M24 10 C 18 14, 17 20, 17 25 C 17 30, 18 36, 24 39" stroke="#FFF7ED" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <path d="M24 10 C 30 14, 31 20, 31 25 C 31 30, 30 36, 24 39" stroke="#FFF7ED" strokeOpacity="0.45" strokeWidth="1.4" fill="none" />
      <ellipse cx="24" cy="24" rx="11" ry="12" fill={`url(#${glow})`} />
      <rect x="19" y="39" width="10" height="4" rx="1.6" fill="#7C2D12" />
      <path d="M24 43 L24 47" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
