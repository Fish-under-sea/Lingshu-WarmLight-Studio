import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../glass/Glass";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  block?: boolean;
  className?: string;
}

/** 分段控件：选中的滑块以弹簧曲线滑动（只动 transform 与宽度）。 */
export function Segmented<T extends string>({ options, value, onChange, ariaLabel, block = false, className }: SegmentedProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const measure = () => {
      const active = track.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(value)}"]`);
      if (!active) return;
      setIndicator({ x: active.offsetLeft, y: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [value, options]);

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel}
      className={cx("lg lg-thin lg-flat relative flex flex-wrap gap-1 p-1", block ? "w-full" : "w-fit", className)}
      style={{ ["--lg-radius" as string]: "calc(var(--radius-btn) + 4px)" }}
    >
      {indicator ? (
        <span
          aria-hidden="true"
          className="ls-indicator absolute left-0 top-0 rounded-btn bg-[var(--glass-solid)] shadow-[0_1px_0_var(--inner-highlight)_inset,0_4px_14px_-4px_rgba(0,0,0,0.18)]"
          style={{ width: indicator.width, height: indicator.height, transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)` }}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            data-value={option.value}
            onClick={() => onChange(option.value)}
            className={cx(
              "ls-press relative z-[1] inline-flex min-h-tap flex-1 items-center justify-center gap-1.5 rounded-btn px-3 text-label font-semibold",
              selected ? "text-ink" : "text-ink-3 hover:text-ink-2"
            )}
          >
            {option.icon}
            <span className="whitespace-nowrap">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
