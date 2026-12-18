import { useEffect, type RefObject } from "react";

/**
 * 背景光斑的低频漂移（替代 CSS 无限动画）。
 *
 * 光斑每秒只移动约 1.4px，但只要有一条 CSS 动画在跑，合成器就会每个垂直同步都出一帧，
 * 而每一帧都要让所有玻璃重新模糊背后的光斑——静止页面也会持续占用约三成合成线程 CPU，
 * 手机上表现为发热、掉电与滚动卡顿。这里改为每 250ms 写一次 transform：每次位移不到 0.5px，
 * 肉眼看不出跳变，两次更新之间合成器完全空闲。
 *
 * 滚动期间（以及滚动停止后的短暂时间内）暂停更新，避免与滚动争抢同一帧的模糊预算；
 * 页面隐藏时停表。轨迹沿用原 CSS 关键帧：0% → 50% → 100% 往返，正弦缓动。
 */

interface Track {
  /** 单程时长（秒），对应原 CSS 的 animation-duration */
  duration: number;
  /** 起始相位（秒），对应原 CSS 的负 animation-delay */
  offset: number;
}

const TRACKS: Track[] = [
  { duration: 72, offset: 0 },
  { duration: 86, offset: 20 },
  { duration: 64, offset: 36 },
  { duration: 92, offset: 12 }
];

/** 关键帧：[x(vmax), y(vmax), scale] */
const KEYFRAMES: Array<[number, number, number]> = [
  [0, 0, 1],
  [6, 4, 1.08],
  [-4, 7, 0.96]
];

const TICK_MS = 250;
const SCROLL_QUIET_MS = 200;

const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 计算某条轨迹在 seconds 时刻的 transform。 */
export function auroraTransform(track: Track, seconds: number): string {
  const cycle = (seconds + track.offset) / track.duration;
  // alternate：偶数段正向、奇数段反向
  const lap = Math.floor(cycle);
  const forward = cycle - lap;
  const progress = lap % 2 === 0 ? forward : 1 - forward;
  const segments = KEYFRAMES.length - 1;
  const position = progress * segments;
  const index = Math.min(segments - 1, Math.floor(position));
  const local = ease(position - index);
  const from = KEYFRAMES[index]!;
  const to = KEYFRAMES[index + 1]!;
  const x = lerp(from[0], to[0], local).toFixed(3);
  const y = lerp(from[1], to[1], local).toFixed(3);
  const scale = lerp(from[2], to[2], local).toFixed(4);
  return `translate3d(${x}vmax, ${y}vmax, 0) scale(${scale})`;
}

export function useAuroraDrift(containerRef: RefObject<HTMLElement | null>, enabled: boolean): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const blobs = Array.from(container.children) as HTMLElement[];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let timer: number | undefined;
    let lastScroll = 0;

    const paint = () => {
      const seconds = performance.now() / 1000;
      blobs.forEach((blob, i) => {
        const track = TRACKS[i % TRACKS.length]!;
        blob.style.transform = auroraTransform(track, seconds);
      });
    };

    const tick = () => {
      if (document.hidden) return;
      if (performance.now() - lastScroll < SCROLL_QUIET_MS) return;
      paint();
    };

    const onScroll = () => {
      lastScroll = performance.now();
    };

    const stop = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = undefined;
    };

    const sync = () => {
      stop();
      if (enabled && !reduceMotion.matches) {
        paint();
        timer = window.setInterval(tick, TICK_MS);
      } else {
        // 静止状态：回到关键帧起点，与原 CSS 的 animation: none 一致
        for (const blob of blobs) blob.style.transform = "";
      }
    };

    sync();
    reduceMotion.addEventListener("change", sync);
    // capture：页面内部的滚动容器也算滚动
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      stop();
      reduceMotion.removeEventListener("change", sync);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [containerRef, enabled]);
}
