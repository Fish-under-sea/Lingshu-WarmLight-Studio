#!/usr/bin/env node
/**
 * 程序化生成原创「暖光灯笼」应用图标（净室绘制，无任何第三方美术素材）。
 * 几何与 apps/web/src/components/shell/BrandMark.tsx 一致（48 单位坐标系），
 * 用有向距离场 + 4×4 超采样抗锯齿逐像素栅格化，再用 Node 自带 zlib 手写 PNG 编码。
 *
 * 用法：node scripts/gen-icons.mjs
 *   → PWA 图标输出到 apps/web/public/icons/
 *   → 若存在安卓工程，同时输出 mipmap 各密度的启动图标、自适应图标前景/背景/单色层
 *     以及启动页图标到 apps/web/android/app/src/main/res/
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "apps/web/public/icons");
const ANDROID_RES = join(ROOT, "apps/web/android/app/src/main/res");

/* ---------------- 颜色工具 ---------------- */

const hex = (value) => {
  const n = Number.parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** src-over 合成：dst/src 为 [r,g,b,a]，颜色为非预乘 0–255，alpha 0–1。 */
function over(dst, rgb, alpha) {
  if (alpha <= 0) return dst;
  const outA = alpha + dst[3] * (1 - alpha);
  if (outA <= 0) return [0, 0, 0, 0];
  const blend = (i) => (rgb[i] * alpha + dst[i] * dst[3] * (1 - alpha)) / outA;
  return [blend(0), blend(1), blend(2), outA];
}

/* ---------------- 有向距离场（灯笼坐标系 48×48） ---------------- */

function sdRoundRect(x, y, rx, ry, w, h, r) {
  const cx = rx + w / 2;
  const cy = ry + h / 2;
  const qx = Math.abs(x - cx) - w / 2 + r;
  const qy = Math.abs(y - cy) - h / 2 + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/** 灯笼主体：上下略收的超椭圆，近似 BrandMark 中的贝塞尔轮廓。 */
function lanternBody(x, y) {
  const nx = (x - 24) / 16;
  const ny = (y - 24.5) / 15.5;
  const k = 2.35;
  return Math.pow(Math.abs(nx), k) + Math.pow(Math.abs(ny), k) - 1; // <0 在内部（非精确距离，仅用于覆盖判定）
}

function segmentDistance(x, y, ax, ay, bx, by) {
  const px = x - ax;
  const py = y - ay;
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp01((px * dx + py * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - dx * t, py - dy * t);
}

const BODY_A = hex("#FB923C");
const BODY_B = hex("#DB2777");
const CAP = hex("#7C2D12");
const TASSEL = hex("#F59E0B");
const CREAM = hex("#FFF7ED");

/** 在灯笼坐标 (x, y) 处采样灯笼各图层，叠加到 dst 上。 */
function paintLantern(dst, x, y) {
  let color = dst;
  // 顶盖
  if (sdRoundRect(x, y, 18, 4, 12, 5, 2) <= 0) color = over(color, CAP, 1);
  // 主体渐变（左上 → 右下）
  if (lanternBody(x, y) <= 0) {
    const t = clamp01(((x - 8) + (y - 9)) / 63);
    color = over(color, mix(BODY_A, BODY_B, t), 1);
    // 竹骨：两条对称弧线
    const rib = 7 * Math.sin((Math.PI * (y - 9.5)) / 30.5);
    if (Math.abs(x - (24 - rib)) <= 0.7 || Math.abs(x - (24 + rib)) <= 0.7) color = over(color, CREAM, 0.45);
    // 内部暖光
    const gx = (x - 24) / 11;
    const gy = (y - 24) / 12;
    const glow = 1 - Math.hypot(gx, gy);
    if (glow > 0) color = over(color, CREAM, 0.95 * glow * glow);
  }
  // 底座与流苏
  if (sdRoundRect(x, y, 19, 39, 10, 4, 1.6) <= 0) color = over(color, CAP, 1);
  if (segmentDistance(x, y, 24, 43, 24, 47) <= 1) color = over(color, TASSEL, 1);
  return color;
}

/* ---------------- 背景 ---------------- */

const BG_TOP = hex("#4A1D3F");
const BG_BOTTOM = hex("#160E24");
const HALO = hex("#FB923C");

function paintBackground(u, v) {
  // u, v ∈ [0,1]：竖向深色渐变 + 灯笼后方暖色光晕
  let color = [...mix(BG_TOP, BG_BOTTOM, clamp01(v * 1.1)), 1];
  const halo = 1 - Math.hypot((u - 0.5) / 0.42, (v - 0.5) / 0.42);
  if (halo > 0) color = over(color, HALO, 0.38 * halo * halo);
  return color;
}

/* ---------------- 栅格化 ---------------- */

/**
 * @param size 输出边长（像素）
 * @param options.lanternScale 灯笼高度占画布比例
 * @param options.cornerRadius 背景圆角（占边长比例，0 = 满版方形）
 * @param options.shape "rounded"（默认，按 cornerRadius）| "circle"
 * @param options.layer "full"（默认）| "foreground"（仅灯笼，透明底）| "background"（仅背景）
 *                      | "mono"（灯笼剪影，白色 + alpha，供安卓 13 主题图标）
 */
function renderIcon(size, { lanternScale = 0.72, cornerRadius = 0, shape = "rounded", layer = "full" }) {
  const pixels = new Uint8Array(size * size * 4);
  const SS = 4;
  const lanternPx = size * lanternScale;
  const unit = lanternPx / 44; // 灯笼可见高度约 4→47，共 43–44 单位
  const offsetX = size / 2 - 24 * unit;
  const offsetY = size / 2 - 25.5 * unit;
  const radius = cornerRadius * size;

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let acc = [0, 0, 0, 0];
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const x = px + (sx + 0.5) / SS;
          const y = py + (sy + 0.5) / SS;
          let sample = [0, 0, 0, 0];
          const inside =
            shape === "circle"
              ? Math.hypot(x - size / 2, y - size / 2) <= size / 2
              : radius > 0
                ? sdRoundRect(x, y, 0, 0, size, size, radius) <= 0
                : true;
          if (inside) {
            if (layer !== "foreground" && layer !== "mono") sample = paintBackground(x / size, y / size);
            if (layer !== "background") sample = paintLantern(sample, (x - offsetX) / unit, (y - offsetY) / unit);
            if (layer === "mono") sample = [255, 255, 255, sample[3]];
          }
          // 预乘累加，最后再还原
          acc = [acc[0] + sample[0] * sample[3], acc[1] + sample[1] * sample[3], acc[2] + sample[2] * sample[3], acc[3] + sample[3]];
        }
      }
      const n = SS * SS;
      const alpha = acc[3] / n;
      const index = (py * size + px) * 4;
      pixels[index] = alpha > 0 ? Math.round(acc[0] / acc[3]) : 0;
      pixels[index + 1] = alpha > 0 ? Math.round(acc[1] / acc[3]) : 0;
      pixels[index + 2] = alpha > 0 ? Math.round(acc[2] / acc[3]) : 0;
      pixels[index + 3] = Math.round(alpha * 255);
    }
  }
  return pixels;
}

/* ---------------- PNG 编码 ---------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 位深
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0; // 过滤类型 None
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

/* ---------------- 输出清单 ---------------- */

const TARGETS = [
  // 常规图标：圆角方形，透明四角
  { file: "icon-192.png", size: 192, lanternScale: 0.72, cornerRadius: 0.225 },
  { file: "icon-512.png", size: 512, lanternScale: 0.72, cornerRadius: 0.225 },
  // maskable：满版背景，灯笼收进 80% 安全区
  { file: "icon-maskable-512.png", size: 512, lanternScale: 0.56, cornerRadius: 0 },
  // iOS 主屏：系统自动加圆角，需满版不透明
  { file: "apple-touch-icon-180.png", size: 180, lanternScale: 0.66, cornerRadius: 0 },
  { file: "favicon-32.png", size: 32, lanternScale: 0.84, cornerRadius: 0.2 }
];

/** 安卓密度倍率：mdpi = 1×。 */
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const ANDROID_TARGETS = Object.entries(DENSITIES).flatMap(([density, scale]) => {
  const mipmap = `mipmap-${density}`;
  const legacy = Math.round(48 * scale); // 旧版启动图标 48dp
  const adaptive = Math.round(108 * scale); // 自适应图标画布 108dp，安全区为中心 66dp 圆
  const splash = Math.round(96 * scale); // 安卓 11 及以下启动页居中图标 96dp
  return [
    { file: `${mipmap}/ic_launcher.png`, size: legacy, lanternScale: 0.72, cornerRadius: 0.225 },
    { file: `${mipmap}/ic_launcher_round.png`, size: legacy, lanternScale: 0.66, shape: "circle" },
    { file: `${mipmap}/ic_launcher_foreground.png`, size: adaptive, lanternScale: 0.5, layer: "foreground" },
    { file: `${mipmap}/ic_launcher_background.png`, size: adaptive, layer: "background" },
    { file: `${mipmap}/ic_launcher_monochrome.png`, size: adaptive, lanternScale: 0.5, layer: "mono" },
    { file: `drawable-${density}/splash_icon.png`, size: splash, lanternScale: 0.72, cornerRadius: 0.225 }
  ];
});

function emit(dir, targets) {
  for (const target of targets) {
    const png = encodePng(target.size, renderIcon(target.size, target));
    const file = join(dir, target.file);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, png);
    console.log(`[gen-icons] ${target.file} ${target.size}×${target.size} ${(png.length / 1024).toFixed(1)} KB`);
  }
}

emit(OUT_DIR, TARGETS);
if (existsSync(ANDROID_RES)) emit(ANDROID_RES, ANDROID_TARGETS);
else console.log("[gen-icons] 未找到安卓工程，跳过安卓图标（先执行 npx cap add android）");
