import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../glass/Glass";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: ReactNode;
}

/** 胶囊标签：用于筛选、快捷改稿、一键试玩。selected 时用 aria-pressed 表达。 */
export function Chip({ selected, icon, className, children, type = "button", ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected === undefined ? undefined : selected}
      className={cx(
        "ls-press inline-flex min-h-tap items-center gap-1.5 rounded-pill px-3.5 text-label font-semibold",
        selected
          ? "bg-accent-soft text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_40%,transparent)]"
          : "lg lg-thin lg-flat lg-pill text-ink-2 hover:text-ink",
        className
      )}
      {...rest}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}
