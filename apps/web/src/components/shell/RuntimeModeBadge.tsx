import { useNavigate } from "react-router-dom";
import { useCopy } from "../../copy/useCopy";
import { cx } from "../glass/Glass";

export type RuntimeMode = "live" | "demo";

/**
 * 诚实的运行模式徽标：常驻顶栏。
 * live（已配置 BYOK 且未开离线演示）显示绿色；demo 显示琥珀色，点击跳转设置页。
 */
export function RuntimeModeBadge({ mode, className }: { mode: RuntimeMode; className?: string }) {
  const copy = useCopy();
  const navigate = useNavigate();
  const isLive = mode === "live";

  return (
    <button
      type="button"
      onClick={() => navigate("/settings#ai")}
      title={isLive ? copy.badge.liveTitle : copy.badge.demoTitle}
      data-runtime-mode={mode}
      className={cx(
        "ls-press inline-flex min-h-tap max-w-full items-center gap-2 rounded-pill px-3 py-1 text-left text-caption font-bold",
        isLive
          ? "bg-[var(--status-success-soft)] text-ok shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--status-success)_35%,transparent)]"
          : "bg-[var(--status-warning-soft)] text-warn shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--status-warning)_40%,transparent)]",
        className
      )}
    >
      <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
        {isLive ? <span className="absolute inset-0 animate-ping rounded-pill bg-current opacity-50" /> : null}
        <span className="relative h-2 w-2 rounded-pill bg-current" />
      </span>
      <span>{isLive ? copy.badge.live : copy.badge.demo}</span>
    </button>
  );
}
