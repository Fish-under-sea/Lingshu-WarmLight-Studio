import { CircleAlert, CloudOff, KeyRound, PencilLine, RotateCcw } from "lucide-react";
import { GATEWAY_ERROR_MAP, type GatewayErrorPayload } from "@lingshu/shared";
import { useNavigate } from "react-router-dom";
import { useErrorCopy } from "../../copy/useCopy";
import { useAppearance } from "../../theme/AppearanceContext";
import { Glass, cx } from "../glass/Glass";
import { GlassButton } from "../glass/GlassButton";

export interface PlainErrorCardProps {
  error: GatewayErrorPayload;
  onRetry?: () => void;
  onEditInput?: () => void;
  onUseDemo?: () => void;
  className?: string;
}

/**
 * 大白话错误卡：根据错误码展示标题、说明与一键修复按钮。
 * 修复动作：前往设置 / 重试 / 修改输入 / 开启演示模式；没有可执行动作时只展示说明。
 */
export function PlainErrorCard({ error, onRetry, onEditInput, onUseDemo, className }: PlainErrorCardProps) {
  const errorCopy = useErrorCopy();
  const { elderMode } = useAppearance();
  const navigate = useNavigate();
  const text = errorCopy(error.errorCode);
  const action = GATEWAY_ERROR_MAP[error.errorCode].action;
  const isSoft = action === "none";

  const actionButton = (() => {
    switch (action) {
      case "open_settings":
        return { icon: <KeyRound aria-hidden="true" size={18} />, run: () => navigate("/settings#ai") };
      case "retry":
        return onRetry ? { icon: <RotateCcw aria-hidden="true" size={18} />, run: onRetry } : null;
      case "edit_input":
        return onEditInput ? { icon: <PencilLine aria-hidden="true" size={18} />, run: onEditInput } : null;
      case "use_demo":
        return onUseDemo ? { icon: <CloudOff aria-hidden="true" size={18} />, run: onUseDemo } : null;
      default:
        return null;
    }
  })();

  return (
    <Glass
      material="thick"
      role={isSoft ? "status" : "alert"}
      data-error-code={error.errorCode}
      className={cx(
        "flex flex-col gap-3 p-4",
        isSoft
          ? "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--status-warning)_40%,transparent)]"
          : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--status-danger)_35%,transparent)]",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cx(
            "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-pill",
            isSoft ? "bg-[var(--status-warning-soft)] text-warn" : "bg-[var(--status-danger-soft)] text-danger"
          )}
        >
          <CircleAlert size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-h3 font-bold text-ink">{text.title}</p>
          <p className="mt-1 text-body text-ink-2">{text.message}</p>
        </div>
      </div>
      {actionButton ? (
        <GlassButton variant="primary" icon={actionButton.icon} onClick={actionButton.run} block={elderMode} className="self-start">
          {text.actionLabel}
        </GlassButton>
      ) : null}
      {!elderMode && error.upstreamDetail ? (
        <details className="text-caption text-ink-3">
          <summary className="cursor-pointer select-none">{error.errorCode}</summary>
          <p className="mt-1 break-all">{error.upstreamDetail}</p>
        </details>
      ) : null}
    </Glass>
  );
}
