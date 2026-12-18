import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./Glass";

export type GlassButtonVariant = "primary" | "glass" | "ghost" | "danger";

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GlassButtonVariant;
  size?: "md" | "lg";
  icon?: ReactNode;
  loading?: boolean;
  block?: boolean;
}

const VARIANT_CLASS: Record<GlassButtonVariant, string> = {
  primary: "ls-btn-primary",
  glass: "lg lg-thin lg-flat text-ink",
  ghost: "text-ink-2 hover:bg-[var(--accent-soft)]",
  danger: "ls-btn-danger"
};

/**
 * 按钮：主按钮是彩色液态玻璃胶囊，次按钮是薄玻璃。
 * 一律要求带文字标签，长辈模式下高度自动提升到 56 / 60px。
 */
export function GlassButton({
  variant = "glass",
  size = "md",
  icon,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: GlassButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        "ls-press relative inline-flex select-none items-center justify-center gap-2 rounded-btn px-4 font-semibold",
        "text-body disabled:cursor-not-allowed disabled:opacity-55",
        size === "lg" ? "min-h-btn-primary px-6" : "min-h-btn",
        block && "w-full",
        VARIANT_CLASS[variant],
        className
      )}
      {...rest}
    >
      {loading ? <span className="ls-spinner" aria-hidden="true" /> : icon}
      <span className="min-w-0 truncate">{children}</span>
    </button>
  );
}
