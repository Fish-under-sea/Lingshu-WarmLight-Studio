#!/usr/bin/env node
/**
 * 液态玻璃对比度门禁（WCAG 2.x 相对亮度）。
 *
 * 直接解析 apps/web/src/styles 下的真实令牌：tokens.css（浅 / 深两套）、liquid-glass.css（磨砂档 alpha）、
 * elder.css（长辈模式 alpha 覆写），按「玻璃底色以材质 alpha 合成到最坏背景上」计算文字对比度。
 * 最坏背景取：画布底色、每个光斑峰值处（四个光斑分处四角，峰值不会互相重叠），
 * 先按玻璃的 backdrop saturate() 增饱和，再叠加玻璃底色与底部焦散微光，取对比度最低者。
 *
 * 用法：node scripts/check-contrast.mjs（任一项不达标则退出码 1）
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STYLES = join(dirname(fileURLToPath(import.meta.url)), "../apps/web/src/styles");
const read = (file) => readFileSync(join(STYLES, file), "utf8");

/* ---------------- CSS 解析 ---------------- */

/** 取出某个选择器块内的 --var: value 声明。 */
function declarationsOf(css, selectorPattern) {
  const vars = {};
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = blockRe.exec(css))) {
    const selector = match[1].replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!selectorPattern.test(selector)) continue;
    const body = match[2].replace(/\/\*[\s\S]*?\*\//g, "");
    for (const decl of body.split(";")) {
      const at = decl.indexOf(":");
      if (at < 0) continue;
      const name = decl.slice(0, at).trim();
      if (name.startsWith("--")) vars[name] = decl.slice(at + 1).trim();
    }
  }
  return vars;
}

/** 解析 #rgb / #rrggbb / rgb(a)() / "r g b" 三元组为 [r, g, b, a]。 */
function parseColor(value) {
  const v = value.trim();
  if (v.startsWith("#")) {
    const hex = v.length === 4 ? [...v.slice(1)].map((c) => c + c).join("") : v.slice(1, 7);
    const n = Number.parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(v);
  if (fn) {
    const parts = fn[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [parts[0], parts[1], parts[2], parts[3] ?? 1];
  }
  const triplet = v.split(/\s+/).map(Number);
  if (triplet.length === 3 && triplet.every((n) => Number.isFinite(n))) return [...triplet, 1];
  throw new Error(`无法解析颜色：${value}`);
}

/* ---------------- 颜色计算 ---------------- */

const over = (top, bottom) => {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1);
};
const withAlpha = (color, alpha) => [color[0], color[1], color[2], alpha];

/** CSS saturate() 滤镜矩阵（Filter Effects Module Level 1）。 */
function saturate([r, g, b, a], amount) {
  const s = amount;
  const clamp = (v) => Math.min(255, Math.max(0, v));
  return [
    clamp((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b),
    clamp((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b),
    clamp((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b),
    a
  ];
}
const linear = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------------- 令牌装配 ---------------- */

const tokensCss = read("tokens.css");
const glassCss = read("liquid-glass.css");
const elderCss = read("elder.css");

const THEMES = {
  light: declarationsOf(tokensCss, /^:root/),
  dark: { ...declarationsOf(tokensCss, /^:root/), ...declarationsOf(tokensCss, /^\[data-theme="dark"\]$/) }
};
const ELDER = declarationsOf(elderCss, /^\[data-elder="on"\]$/);

function frostAlpha(material) {
  const re = new RegExp(`\\[data-glass="frost"\\]\\s+\\.lg-${material}\\s*\\{\\s*--lg-alpha:\\s*([\\d.]+)`);
  const found = re.exec(glassCss);
  if (!found) throw new Error(`liquid-glass.css 中缺少磨砂档 .lg-${material} 的 alpha`);
  return Number(found[1]);
}

const MATERIALS = ["thin", "regular", "thick"];

/** 读取材质档位上的 --lg-sat（百分比），缺省回落到 .lg 基类。 */
function backdropSaturation(material) {
  const own = declarationsOf(glassCss, new RegExp(`^\\.lg-${material}$`))["--lg-sat"];
  const base = declarationsOf(glassCss, /^\.lg$/)["--lg-sat"];
  const value = own ?? base;
  if (!value) throw new Error("liquid-glass.css 中缺少 --lg-sat");
  return Number.parseFloat(value) / 100;
}

function alphaFor(vars, glass, elder, material) {
  if (glass === "solid") return 1;
  const base = Number(vars[`--glass-alpha-${material}`]);
  const elderAlpha = elder ? Number(ELDER[`--glass-alpha-${material}`]) : 0;
  const glassAlpha = glass === "frost" ? frostAlpha(material) : base;
  return Math.max(glassAlpha, elderAlpha);
}

/** 返回某材质在所有最坏背景候选下的玻璃合成色。 */
function glassSurfaces(vars, glass, elder, material) {
  const canvas = parseColor(vars["--bg-canvas"]);
  const auroras = ["--aurora-1", "--aurora-2", "--aurora-3", "--aurora-4"].map((key) => parseColor(vars[key]));
  const sat = backdropSaturation(material);
  const backdrops = [canvas, ...auroras.map((a) => over(a, canvas))].map((backdrop) => saturate(backdrop, sat));
  const caustic = parseColor(vars["--caustic"]);
  if (glass === "solid") {
    const solid = parseColor(vars["--glass-solid"]);
    return [solid, over(caustic, solid)];
  }
  const tint = withAlpha(parseColor(vars["--glass-tint"]), alphaFor(vars, glass, elder, material));
  return backdrops.flatMap((backdrop) => {
    const surface = over(tint, backdrop);
    return [surface, over(caustic, surface)];
  });
}

/* ---------------- 校验项 ---------------- */

const results = [];
function check(label, foreground, surfaces, minimum) {
  const worst = Math.min(...surfaces.map((surface) => contrast(foreground, surface)));
  results.push({ label, worst, minimum, pass: worst >= minimum });
}

for (const theme of ["light", "dark"]) {
  for (const glass of ["liquid", "frost", "solid"]) {
    for (const elder of [false, true]) {
      const vars = THEMES[theme];
      const tag = `${theme}/${glass}${elder ? "/elder" : ""}`;
      const surface = (material) => glassSurfaces(vars, glass, elder, material);
      const color = (key) => parseColor(vars[key]);
      // 正文：所有材质 ≥ 4.5；长辈模式 thick 阅读区要求 AAA 7:1
      for (const material of MATERIALS) check(`${tag} 正文 on ${material}`, color("--text-primary"), surface(material), 4.5);
      if (elder) check(`${tag} 正文 on thick (AAA)`, color("--text-primary"), surface("thick"), 7);
      check(`${tag} 次级文字 on regular`, color("--text-secondary"), surface("regular"), 4.5);
      check(`${tag} 弱化文字 on regular`, color("--text-muted"), surface("regular"), 4.5);
      check(`${tag} 强调色文字 on regular`, color("--accent-ink"), surface("regular"), 4.5);
      // 状态角标：文字压在半透明状态底色上，底色再压在 regular 玻璃上
      for (const [fg, bg] of [["--status-success", "--status-success-soft"], ["--status-warning", "--status-warning-soft"]]) {
        const tinted = surface("regular").map((s) => over(color(bg), s));
        check(`${tag} ${fg.replace("--status-", "")} 角标`, color(fg), tinted, 4.5);
      }
    }
  }
  // 主按钮：on-accent 文字压在 accent → accent-2 渐变上（文字中线处高光约 1%）
  const vars = THEMES[theme];
  const sheen = [255, 255, 255, 0.28 * (1 - 0.5 / 0.52)];
  for (const stop of ["--accent", "--accent-2"]) {
    check(`${theme} 主按钮文字 on ${stop}`, parseColor(vars["--on-accent"]), [over(sheen, parseColor(vars[stop]))], 4.5);
  }
}
// 提词器：固定纯黑底 + 明黄字
check("提词器 #FFD43B on #000000", parseColor("#FFD43B"), [parseColor("#000000")], 7);

/* ---------------- 输出 ---------------- */

const failures = results.filter((r) => !r.pass);
const width = Math.max(...results.map((r) => r.label.length));
for (const r of results) {
  if (!r.pass || process.argv.includes("--verbose")) {
    console.log(`${r.pass ? "[PASS]" : "[FAIL]"} ${r.label.padEnd(width)}  ${r.worst.toFixed(2)}:1 (≥ ${r.minimum}:1)`);
  }
}
const minimum = results.reduce((lowest, r) => (r.worst / r.minimum < lowest.worst / lowest.minimum ? r : lowest));
console.log(`\n共 ${results.length} 项，最紧的一项：${minimum.label} ${minimum.worst.toFixed(2)}:1（要求 ≥ ${minimum.minimum}:1）`);
if (failures.length) {
  console.error(`[FAIL] 对比度校验未通过：${failures.length} 项不达标`);
  process.exit(1);
}
console.log("[PASS] 液态玻璃对比度校验通过（最坏光斑背景下）");
