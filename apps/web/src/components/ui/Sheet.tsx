import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Glass, cx } from "../glass/Glass";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  /** 桌面端对话框最大宽度 */
  size?: "md" | "lg";
}

/**
 * 弹层：手机上是从底部以弹簧弹出的 Sheet，桌面端是居中的对话框。
 * 支持 Esc 关闭、点击遮罩关闭、打开时锁定页面滚动并把焦点移入弹层。
 */
export function Sheet({ open, onClose, title, closeLabel, children, footer, size = "md" }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:p-6">
      <div
        aria-hidden="true"
        className="ls-anim-fade absolute inset-0 bg-[rgba(8,9,14,0.38)] backdrop-blur-[2px]"
        onClick={onClose}
      />
      <Glass
        as="section"
        material="thick"
        floating
        refract={{ edge: 22, scale: 30 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={panelRef}
        className={cx(
          "ls-anim-sheet-adaptive relative flex max-h-[88dvh] w-full flex-col outline-none",
          "rounded-b-none pb-[env(safe-area-inset-bottom)] lg:rounded-b-[var(--radius-card)] lg:pb-0",
          size === "lg" ? "lg:max-w-3xl" : "lg:max-w-lg"
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-10 rounded-pill bg-[var(--hairline)] lg:hidden" />
        <header className="flex items-center gap-3 px-5 pb-2 pt-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-h2 font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="ls-press inline-flex min-h-tap items-center gap-1 rounded-pill px-3 text-label font-semibold text-ink-2 hover:bg-accent-soft"
          >
            <X aria-hidden="true" size={18} />
            <span>{closeLabel}</span>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer ? <footer className="flex flex-wrap gap-2 border-t border-[var(--hairline)] px-5 py-3">{footer}</footer> : null}
      </Glass>
    </div>,
    document.body
  );
}
