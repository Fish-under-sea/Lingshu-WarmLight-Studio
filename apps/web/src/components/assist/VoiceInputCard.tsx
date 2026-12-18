import { Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useCopy } from "../../copy/useCopy";
import { useAppearance } from "../../theme/AppearanceContext";
import { Glass, cx } from "../glass/Glass";
import { GlassButton } from "../glass/GlassButton";
import { getSpeechRecognitionCtor, type SpeechRecognitionLike } from "./speech";

export interface VoiceInputCardProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  rows?: number;
  maxLength?: number;
  /** 输入框下方的附加内容（如一键试玩气泡） */
  footer?: ReactNode;
  className?: string;
}

const HOLD_THRESHOLD_MS = 350;

/**
 * 语音 + 文字输入卡。
 * - 支持 Web Speech API 时：点按切换收音；按住超过 350ms 再松开则结束（「按住说话」）。
 * - 不支持时：温和提示改用手机键盘自带的麦克风，不报红字错误。
 * - 长辈模式「语音优先」：语音大按钮置于输入框上方并占满整行。
 */
export function VoiceInputCard({ value, onChange, placeholder, label, rows = 4, maxLength = 600, footer, className }: VoiceInputCardProps) {
  const copy = useCopy();
  const { elderMode } = useAppearance();
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTextRef = useRef("");
  const pressStartRef = useRef(0);
  const startedOnPressRef = useRef(false);
  const valueRef = useRef(value);
  valueRef.current = value;

  const supported = getSpeechRecognitionCtor() !== null;

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const stop = () => {
    recognitionRef.current?.stop();
  };

  const start = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setNotice(copy.voice.unsupportedHint);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = "zh-CN";
    recognition.continuous = true;
    recognition.interimResults = true;
    baseTextRef.current = valueRef.current;
    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      const separator = baseTextRef.current && !/[\s，。！？,.!?]$/.test(baseTextRef.current) ? "，" : "";
      onChange(`${baseTextRef.current}${separator}${finalText}${interimText}`.slice(0, maxLength));
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setNotice(copy.voice.permissionDenied);
      else if (event.error !== "aborted" && event.error !== "no-speech") setNotice(copy.voice.unsupportedHint);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    setNotice(null);
    setListening(true);
    recognition.start();
  };

  const voiceButton = (
    <GlassButton
      variant={listening ? "danger" : elderMode ? "primary" : "glass"}
      size={elderMode ? "lg" : "md"}
      block={elderMode}
      icon={listening ? <MicOff aria-hidden="true" size={20} /> : <Mic aria-hidden="true" size={20} />}
      aria-pressed={listening}
      onPointerDown={() => {
        pressStartRef.current = performance.now();
        startedOnPressRef.current = !listening;
        if (!listening) start();
      }}
      onPointerUp={() => {
        const held = performance.now() - pressStartRef.current;
        // 按住说话：本次按下开始收音且按住超过阈值，松手即结束；
        // 点按切换：已在收音时再点一下结束。
        if ((startedOnPressRef.current && held >= HOLD_THRESHOLD_MS) || !startedOnPressRef.current) stop();
      }}
      onClick={(event) => {
        // 键盘触发（detail 为 0）时按切换处理；指针操作已由 pointer 事件处理
        if (event.detail !== 0) return;
        if (listening) stop();
        else start();
      }}
    >
      {listening ? copy.voice.listening : copy.voice.button}
    </GlassButton>
  );

  return (
    <Glass as="section" material="thick" refract className={cx("flex flex-col gap-3 p-4 sm:p-5", className)}>
      {elderMode ? voiceButton : null}
      <label className="flex flex-col gap-2">
        <span className="text-label font-semibold text-ink-2">{label}</span>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
          placeholder={placeholder}
          rows={rows}
          className="lg lg-thin lg-flat w-full resize-y rounded-btn px-3.5 py-3 text-body leading-relaxed text-ink placeholder:text-ink-3 focus:outline-none"
          style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {elderMode ? null : voiceButton}
        <span className="ml-auto text-caption text-ink-3" aria-live="polite">
          {value.length}/{maxLength}
        </span>
      </div>
      {!supported || notice ? (
        <p role="status" className="rounded-btn bg-[var(--status-warning-soft)] px-3 py-2 text-label text-ink-2">
          {!supported && !notice ? (
            <>
              <strong className="text-warn">{copy.voice.unsupportedTitle}</strong>
              <span className="block">{copy.voice.unsupportedHint}</span>
            </>
          ) : (
            notice
          )}
        </p>
      ) : null}
      {footer}
    </Glass>
  );
}
