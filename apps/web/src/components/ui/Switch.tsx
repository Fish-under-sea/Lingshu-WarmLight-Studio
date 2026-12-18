import { useId, type ReactNode } from "react";
import { cx } from "../glass/Glass";

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/** 开关行：整行可点；滑块沿 snappy 弹簧滑动，开启时轨道变为品牌渐变。 */
export function Switch({ checked, onChange, label, description, disabled = false, className }: SwitchProps) {
  const descriptionId = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "ls-press flex min-h-btn w-full items-center gap-4 rounded-btn px-1 py-2 text-left disabled:opacity-55",
        className
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-body font-semibold text-ink">{label}</span>
        {description ? (
          <span id={descriptionId} className="mt-0.5 block text-label text-ink-3">
            {description}
          </span>
        ) : null}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          "relative h-[calc(32px*var(--font-scale))] w-[calc(52px*var(--font-scale))] shrink-0 rounded-pill transition-[background] duration-200",
          checked ? "ls-btn-primary" : "bg-[rgb(var(--glass-tint)/0.55)] shadow-[inset_0_0_0_1px_var(--hairline)]"
        )}
      >
        <span
          className="ls-indicator absolute left-[3px] top-[3px] aspect-square h-[calc(100%-6px)] rounded-pill bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
          style={{ transform: checked ? "translateX(calc(52px * var(--font-scale) - 100% - 6px))" : "translateX(0)" }}
        />
      </span>
    </button>
  );
}
