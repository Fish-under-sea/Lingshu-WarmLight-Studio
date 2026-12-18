import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
  type RefObject
} from "react";

/**
 * SVG 边缘折射（Chromium 渐进增强，净室自研）。
 *
 * 实测在 backdrop-filter 中引用的 SVG 滤镜不支持 objectBoundingBox 尺寸的 feImage，
 * 因此为每块启用折射的玻璃按其实际像素尺寸生成一张位移图：
 * R 通道是水平方向的边缘斜坡，G 通道是垂直方向的边缘斜坡，中心为中性值 128，
 * 让玻璃边缘一圈的背景向内弯折，形成透镜感。所有滤镜集中挂载在一个隐藏的 <svg> 中。
 */

interface FilterSpec {
  width: number;
  height: number;
  edge: number;
  scale: number;
}

interface RegistryValue {
  enabled: boolean;
  register: (id: string, spec: FilterSpec) => void;
  unregister: (id: string) => void;
}

const RefractionRegistry = createContext<RegistryValue | null>(null);

/** 透镜式非线性斜坡：越靠近边缘位移越大。 */
function rampStops(edgeFraction: number, axis: "x" | "y"): string {
  const channel = (value: number) => (axis === "x" ? `rgb(${value},0,0)` : `rgb(0,${value},0)`);
  const f = Math.min(Math.max(edgeFraction, 0.001), 0.45);
  const stops: Array<[number, number]> = [
    [0, 255],
    [f * 0.4, 200],
    [f * 0.75, 152],
    [f, 128],
    [1 - f, 128],
    [1 - f * 0.75, 104],
    [1 - f * 0.4, 56],
    [1, 0]
  ];
  return stops.map(([offset, value]) => `<stop offset='${offset.toFixed(4)}' stop-color='${channel(value)}'/>`).join("");
}

export function buildDisplacementMapUrl(width: number, height: number, edge: number): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'>` +
    `<defs>` +
    `<linearGradient id='x' x1='0' x2='1' y1='0' y2='0'>${rampStops(edge / width, "x")}</linearGradient>` +
    `<linearGradient id='y' x1='0' x2='0' y1='0' y2='1'>${rampStops(edge / height, "y")}</linearGradient>` +
    `</defs>` +
    `<rect width='${width}' height='${height}' fill='url(#x)'/>` +
    `<rect width='${width}' height='${height}' fill='url(#y)' style='mix-blend-mode:screen'/>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function RefractionFilter({ id, spec }: { id: string; spec: FilterSpec }) {
  const href = useMemo(
    () => buildDisplacementMapUrl(spec.width, spec.height, spec.edge),
    [spec.width, spec.height, spec.edge]
  );
  return (
    <filter
      id={id}
      x="0"
      y="0"
      width={spec.width}
      height={spec.height}
      filterUnits="userSpaceOnUse"
      primitiveUnits="userSpaceOnUse"
      colorInterpolationFilters="sRGB"
    >
      <feImage href={href} x="0" y="0" width={spec.width} height={spec.height} preserveAspectRatio="none" result="map" />
      <feDisplacementMap in="SourceGraphic" in2="map" scale={spec.scale} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  );
}

function detectRefractionEngine(): boolean {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-glass-engine") === "refract";
}

/** 在应用根部挂载一次：集中渲染所有折射滤镜。非 Chromium 环境下不注册任何滤镜。 */
export function LiquidGlassFilters({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Record<string, FilterSpec>>({});
  const enabled = useMemo(detectRefractionEngine, []);

  const value = useMemo<RegistryValue>(
    () => ({
      enabled,
      register: (id, spec) =>
        setFilters((prev) => {
          const current = prev[id];
          if (
            current &&
            current.width === spec.width &&
            current.height === spec.height &&
            current.edge === spec.edge &&
            current.scale === spec.scale
          ) {
            return prev;
          }
          return { ...prev, [id]: spec };
        }),
      unregister: (id) =>
        setFilters((prev) => {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        })
    }),
    [enabled]
  );

  return (
    <RefractionRegistry.Provider value={value}>
      {children}
      {enabled ? (
        <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: "fixed", width: 0, height: 0 }}>
          {Object.entries(filters).map(([id, spec]) => (
            <RefractionFilter key={id} id={id} spec={spec} />
          ))}
        </svg>
      ) : null}
    </RefractionRegistry.Provider>
  );
}

export interface RefractionOptions {
  /** 折射边缘带宽（px） */
  edge?: number;
  /** 位移强度（px） */
  scale?: number;
}

/**
 * 为元素注册一个与其尺寸匹配的折射滤镜。返回需要写到元素上的属性：
 * data-refract 与 --lg-refract-url，是否真正生效由 liquid-glass.css 中的根属性条件决定。
 */
export function useRefraction(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  { edge = 18, scale = 26 }: RefractionOptions = {}
): { "data-refract"?: "on"; style?: Record<string, string> } {
  const registry = useContext(RefractionRegistry);
  const reactId = useId();
  const filterId = `ls-refract-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const active = Boolean(enabled && registry?.enabled);

  useEffect(() => {
    const element = ref.current;
    if (!active || !registry || !element) return undefined;
    const update = () => {
      const rect = element.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      registry.register(filterId, { width, height, edge: Math.min(edge, width / 3, height / 3), scale });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      observer.disconnect();
      registry.unregister(filterId);
    };
  }, [active, registry, ref, filterId, edge, scale]);

  if (!active) return {};
  return { "data-refract": "on", style: { "--lg-refract-url": `url(#${filterId})` } };
}
