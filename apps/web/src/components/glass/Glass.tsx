import { useCallback, useRef, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { useRefraction, type RefractionOptions } from "./LiquidGlassFilters";

export type GlassMaterial = "thin" | "regular" | "thick";
type GlassTag = "div" | "section" | "nav" | "aside" | "header" | "article" | "footer";

export interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: GlassTag;
  material?: GlassMaterial;
  /** 是否启用 SVG 边缘折射（只建议用于大面积表面：卡片、导航、Sheet） */
  refract?: boolean | RefractionOptions;
  pill?: boolean;
  /** 嵌套在其他玻璃内部的二级表面：去掉外阴影与焦散 */
  flat?: boolean;
  ref?: Ref<HTMLElement>;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** 液态玻璃原语：所有玻璃表面都由它渲染。 */
export function Glass({
  as: Tag = "div",
  material = "regular",
  refract = false,
  pill = false,
  flat = false,
  className,
  style,
  ref,
  children,
  ...rest
}: GlassProps) {
  const innerRef = useRef<HTMLElement | null>(null);
  const refractProps = useRefraction(innerRef, Boolean(refract), typeof refract === "object" ? refract : undefined);

  const setRef = useCallback(
    (node: HTMLElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref]
  );

  const mergedStyle = refractProps.style ? ({ ...refractProps.style, ...style } as CSSProperties) : style;

  return (
    <Tag
      ref={setRef as Ref<never>}
      className={cx("lg", `lg-${material}`, pill && "lg-pill", flat && "lg-flat", className)}
      style={mergedStyle}
      data-refract={refractProps["data-refract"]}
      {...rest}
    >
      {children}
    </Tag>
  );
}
