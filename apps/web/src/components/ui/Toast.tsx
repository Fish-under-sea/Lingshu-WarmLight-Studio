import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Glass, cx } from "../glass/Glass";

export type ToastTone = "success" | "info" | "warning";

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

type ShowToast = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<ShowToast | null>(null);

const TONE_ICON: Record<ToastTone, ReactNode> = {
  success: <CheckCircle2 aria-hidden="true" size={20} className="text-ok" />,
  info: <Info aria-hidden="true" size={20} className="text-accent" />,
  warning: <TriangleAlert aria-hidden="true" size={20} className="text-warn" />
};

/** 轻提示：顶部居中的玻璃胶囊，2.6 秒后自动消失，通过 aria-live 播报。 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const show = useCallback<ShowToast>((message, tone = "success") => {
    const id = nextId.current++;
    setItems((prev) => [...prev.slice(-2), { id, tone, message }]);
    window.setTimeout(() => setItems((prev) => prev.filter((item) => item.id !== id)), 2600);
  }, []);

  const value = useMemo(() => show, [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[60] flex flex-col items-center gap-2 px-4"
        >
          {items.map((item) => (
            <Glass
              key={item.id}
              material="thick"
              pill
              floating
              role="status"
              className={cx("ls-anim-pop flex max-w-md items-center gap-2 px-4 py-2.5 text-body font-semibold text-ink")}
            >
              {TONE_ICON[item.tone]}
              <span>{item.message}</span>
            </Glass>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast 必须在 ToastProvider 内使用");
  return show;
}
