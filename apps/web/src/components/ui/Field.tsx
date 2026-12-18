import { ChevronDown } from "lucide-react";
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "../glass/Glass";

interface FieldShellProps {
  label: ReactNode;
  hint?: ReactNode;
  children: (id: string, hintId: string | undefined) => ReactNode;
  className?: string;
}

function FieldShell({ label, hint, children, className }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-label font-semibold text-ink-2">
        {label}
      </label>
      {children(id, hintId)}
      {hint ? (
        <p id={hintId} className="text-caption text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_CLASS =
  "lg lg-thin lg-flat w-full rounded-btn px-3.5 text-body text-ink placeholder:text-ink-3 focus:outline-none";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: ReactNode;
  hint?: ReactNode;
  containerClassName?: string;
}

export function TextField({ label, hint, containerClassName, className, ...rest }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} className={containerClassName}>
      {(id, hintId) => (
        <input
          id={id}
          aria-describedby={hintId}
          className={cx(CONTROL_CLASS, "min-h-btn", className)}
          style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {
  label: ReactNode;
  hint?: ReactNode;
  containerClassName?: string;
}

export function TextAreaField({ label, hint, containerClassName, className, rows = 3, ...rest }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} hint={hint} className={containerClassName}>
      {(id, hintId) => (
        <textarea
          id={id}
          rows={rows}
          aria-describedby={hintId}
          className={cx(CONTROL_CLASS, "resize-y py-3 leading-relaxed", className)}
          style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
          {...rest}
        />
      )}
    </FieldShell>
  );
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
  label: ReactNode;
  hint?: ReactNode;
  options: ReadonlyArray<{ value: string; label: string }>;
  containerClassName?: string;
}

/** 原生下拉框（移动端调起系统选择器，无障碍最好），外观与输入框一致。 */
export function SelectField({ label, hint, options, containerClassName, className, ...rest }: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint} className={containerClassName}>
      {(id, hintId) => (
        <div className="relative">
          <select
            id={id}
            aria-describedby={hintId}
            className={cx(CONTROL_CLASS, "min-h-btn appearance-none pr-10", className)}
            style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
            {...rest}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden="true" size={18} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
        </div>
      )}
    </FieldShell>
  );
}
