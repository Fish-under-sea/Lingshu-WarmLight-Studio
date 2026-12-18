import { useLayoutEffect, useState, type RefObject } from "react";

export interface IndicatorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 测量容器内带 data-active="true" 的子元素位置，供弹簧滑动指示器使用。 */
export function useIndicator(containerRef: RefObject<HTMLElement | null>, activeKey: string): IndicatorRect | null {
  const [rect, setRect] = useState<IndicatorRect | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const measure = () => {
      const active = container.querySelector<HTMLElement>('[data-active="true"]');
      if (!active) {
        setRect(null);
        return;
      }
      setRect({ x: active.offsetLeft, y: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, activeKey]);

  return rect;
}
