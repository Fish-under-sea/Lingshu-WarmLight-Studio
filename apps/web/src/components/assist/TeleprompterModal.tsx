import { Gauge, Pause, Play, RotateCcw, Type, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCopy } from "../../copy/useCopy";
import { useAppearance } from "../../theme/AppearanceContext";

export interface TeleprompterModalProps {
  open: boolean;
  onClose: () => void;
  /** 每一段是一张台词卡（例如 15 秒脚本的三段） */
  segments: string[];
}

const SPEED_PX_PER_SECOND = { slow: 28, medium: 52 } as const;
type Speed = keyof typeof SPEED_PX_PER_SECOND;

/**
 * 全屏提词器：不受主题与玻璃材质影响，强制纯黑底 #000000 + 明黄粗体 #FFD43B（对比度约 15:1）。
 * 默认字号 38px（长辈模式 46px），可一键放大；慢 / 中两档自动平滑滚动，滚到底自动停住。
 */
export function TeleprompterModal({ open, onClose, segments }: TeleprompterModalProps) {
  const copy = useCopy();
  const { elderMode } = useAppearance();
  const baseSize = elderMode ? 46 : 38;
  const [enlarged, setEnlarged] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("slow");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    setPlaying(false);
    scrollRef.current?.scrollTo({ top: 0 });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === " ") {
        event.preventDefault();
        setPlaying((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // 用 requestAnimationFrame 按时间增量平滑滚动，滚到底自动停住
  useEffect(() => {
    if (!open || !playing) return undefined;
    const element = scrollRef.current;
    if (!element) return undefined;
    let frame = 0;
    let last = performance.now();
    let carry = 0;
    const step = (now: number) => {
      const delta = (now - last) / 1000;
      last = now;
      carry += SPEED_PX_PER_SECOND[speed] * delta;
      const whole = Math.floor(carry);
      if (whole > 0) {
        element.scrollTop += whole;
        carry -= whole;
      }
      if (element.scrollTop + element.clientHeight >= element.scrollHeight - 1) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [open, playing, speed]);

  if (!open) return null;

  const fontSize = enlarged ? baseSize + 8 : baseSize;
  const controlClass =
    "inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl px-3 text-[18px] font-bold transition-transform active:scale-[0.97]";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.teleprompter.title}
      className="fixed inset-0 z-[70] flex flex-col"
      style={{ background: "#000000", color: "#FFD43B" }}
    >
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-6 pt-[calc(env(safe-area-inset-top)+28vh)]"
        style={{ scrollbarWidth: "none" }}
      >
        <div className="mx-auto max-w-3xl pb-[60vh]">
          {segments.map((segment, index) => (
            <p
              key={index}
              className="mb-[1.2em] font-extrabold"
              style={{ fontSize, lineHeight: 1.45, letterSpacing: "0.02em" }}
            >
              {segment}
            </p>
          ))}
        </div>
      </div>

      <div
        className="grid grid-cols-2 gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 sm:grid-cols-5"
        style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, #000 30%)" }}
      >
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          className={`${controlClass} col-span-2 sm:col-span-1`}
          style={{ background: "#FFD43B", color: "#000000" }}
        >
          {playing ? <Pause aria-hidden="true" size={22} /> : <Play aria-hidden="true" size={22} />}
          {playing ? copy.teleprompter.pause : copy.teleprompter.play}
        </button>
        <button
          type="button"
          onClick={() => setSpeed((value) => (value === "slow" ? "medium" : "slow"))}
          className={controlClass}
          style={{ background: "#1C1C1C", color: "#FFD43B" }}
        >
          <Gauge aria-hidden="true" size={22} />
          {speed === "slow" ? copy.teleprompter.slow : copy.teleprompter.medium}
        </button>
        <button
          type="button"
          onClick={() => setEnlarged((value) => !value)}
          className={controlClass}
          style={{ background: "#1C1C1C", color: "#FFD43B" }}
        >
          <Type aria-hidden="true" size={22} />
          {enlarged ? copy.teleprompter.normalSize : copy.teleprompter.bigger}
        </button>
        <button
          type="button"
          onClick={() => {
            scrollRef.current?.scrollTo({ top: 0 });
            setPlaying(false);
          }}
          className={controlClass}
          style={{ background: "#1C1C1C", color: "#FFD43B" }}
        >
          <RotateCcw aria-hidden="true" size={22} />
          {copy.teleprompter.restart}
        </button>
        <button
          type="button"
          onClick={onClose}
          className={controlClass}
          style={{ background: "#1C1C1C", color: "#FFFFFF" }}
        >
          <X aria-hidden="true" size={22} />
          {copy.teleprompter.exit}
        </button>
      </div>
    </div>,
    document.body
  );
}
