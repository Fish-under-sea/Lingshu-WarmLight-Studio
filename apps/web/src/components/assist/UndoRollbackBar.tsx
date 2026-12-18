import { Undo2 } from "lucide-react";
import { useCopy } from "../../copy/useCopy";
import { useAppearance } from "../../theme/AppearanceContext";
import { Glass, cx } from "../glass/Glass";

export interface UndoRollbackBarProps {
  versionNumber: number;
  onRollback: () => void;
  busy?: boolean;
  className?: string;
}

/**
 * 「回到上一版」条：版本号 ≥ 2 时显示，一键回退，无确认弹窗。
 * 标准模式是一条紧凑的薄玻璃胶囊；长辈模式是醒目的琥珀色整行条。
 */
export function UndoRollbackBar({ versionNumber, onRollback, busy = false, className }: UndoRollbackBarProps) {
  const copy = useCopy();
  const { elderMode } = useAppearance();
  if (versionNumber < 2) return null;

  if (elderMode) {
    return (
      <div
        role="region"
        aria-label={copy.undo.label(versionNumber)}
        className={cx(
          "ls-anim-rise flex flex-wrap items-center gap-3 rounded-card bg-[var(--status-warning-soft)] p-3",
          "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--status-warning)_45%,transparent)]",
          className
        )}
      >
        <span className="min-w-0 grow basis-[12em] text-body font-semibold text-ink">{copy.undo.label(versionNumber)}</span>
        <button
          type="button"
          onClick={onRollback}
          disabled={busy}
          className="ls-press inline-flex min-h-btn grow items-center justify-center gap-2 rounded-btn bg-[var(--status-warning)] px-4 text-body font-bold text-white disabled:opacity-60"
        >
          <Undo2 aria-hidden="true" size={22} />
          {copy.undo.action(versionNumber)}
        </button>
      </div>
    );
  }

  return (
    <Glass material="thin" pill className={cx("ls-anim-rise inline-flex items-center gap-2 py-1 pl-3 pr-1", className)}>
      <span className="text-caption font-semibold text-ink-3">{copy.undo.label(versionNumber)}</span>
      <button
        type="button"
        onClick={onRollback}
        disabled={busy}
        className="ls-press inline-flex min-h-tap items-center gap-1.5 rounded-pill px-3 text-label font-bold text-accent hover:bg-accent-soft disabled:opacity-60"
      >
        <Undo2 aria-hidden="true" size={16} />
        {copy.undo.action(versionNumber)}
      </button>
    </Glass>
  );
}
