import type { ReactNode } from "react";
import { Glass, cx, type GlassMaterial, type GlassProps } from "./Glass";

export interface GlassCardProps extends Omit<GlassProps, "title"> {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** 标题行右侧的操作区 */
  actions?: ReactNode;
  /** 卡片右上角角标，例如「内置示例」 */
  badge?: ReactNode;
  material?: GlassMaterial;
  padded?: boolean;
}

/**
 * 标准卡片：玻璃表面 + 可选标题行。
 * 默认不折射：卡片在文档流中，背后只有柔和的光斑，折射几乎看不出来，
 * 却要为每张卡片单独生成位移图与滤镜（作品库卡片越多越卡）。折射留给悬浮表面。
 */
export function GlassCard({
  title,
  subtitle,
  actions,
  badge,
  material = "regular",
  padded = true,
  refract = false,
  className,
  children,
  ...rest
}: GlassCardProps) {
  const hasHeader = title !== undefined || actions !== undefined || badge !== undefined;
  return (
    <Glass as="section" material={material} refract={refract} className={cx(padded && "p-4 sm:p-5", className)} {...rest}>
      {hasHeader ? (
        <header className="mb-3 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {title !== undefined ? <h2 className="text-h2 font-semibold leading-tight text-ink">{title}</h2> : null}
            {subtitle !== undefined ? <p className="mt-1 text-label text-ink-3">{subtitle}</p> : null}
          </div>
          {badge}
          {actions !== undefined ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </Glass>
  );
}
