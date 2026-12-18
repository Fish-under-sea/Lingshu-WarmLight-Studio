import { useCallback, useRef, type CSSProperties, type HTMLAttributes, type Ref } from "react";
import { useRefraction, type RefractionOptions } from "./LiquidGlassFilters";

export type GlassMaterial = "thin" | "regular" | "thick";
type GlassTag = "div" | "section" | "nav" | "aside" | "header" | "article" | "footer";

export interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: GlassTag;
  material?: GlassMaterial;
  /**
   * 是否启用 SVG 边缘折射。只用于悬浮在滚动内容之上的表面（底栏、侧栏、Sheet）：
   * 那里背后有文字图片可被弯折，效果明显；文档流中的卡片背后只有光斑，不值得付出滤镜开销。
   * 嵌套在其他玻璃内的表面不要开启。
   */
  refract?: boolean | RefractionOptions;
  pill?: boolean;
  /** 嵌套在其他玻璃内部的二级表面：去掉外阴影与焦散 */
  flat?: boolean;
  /**
   * 悬浮在滚动内容之上的表面（吸顶栏、底栏、Sheet、Toast）：做完整的背景模糊。
   * 不悬浮的表面背后只有柔和的光斑，模糊与否肉眼几乎无差别（实测平均像素差 ≈ 2/255），
   * 因此只提饱和度、不做模糊，滚动时合成开销大幅下降。
   */
  floating?: boolean;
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
  floating = false,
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
      className={cx("lg", `lg-${material}`, pill && "lg-pill", flat && "lg-flat", floating && "lg-float", className)}
      style={mergedStyle}
      data-refract={refractProps["data-refract"]}
      {...rest}
    >
      {children}
    </Tag>
  );
}
