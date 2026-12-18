#!/usr/bin/env node
/**
 * 零 AGPL/GPL 与反幻觉静态扫描门禁。
 * 退出码 0 表示合规，1 表示阻断构建。
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();

const FORBIDDEN_PACKAGES = [
  "playwright", "puppeteer", "chromium", "electron", "tauri", "@tauri-apps/api",
  "@ffmpeg/ffmpeg", "@ffmpeg/core", "fluent-ffmpeg", "canvas",
  "reactflow", "@xyflow/react"
];

/** 适用于全仓文本文件的违禁模式。 */
const FORBIDDEN_PATTERNS = [
  { regex: /dsh-guizang-design/i, reason: "引用了被禁止的 AGPL-3.0 仓库" },
  { regex: /\bAGPL-3\.0\b/i, reason: "源码或锁文件中出现 AGPL 许可证标记" },
  { regex: /\bsk-[A-Za-z0-9]{20,}\b/, reason: "检测到硬编码的 API 密钥" },
  { regex: /TODO:\s*implement/i, reason: "检测到未完成的占位实现" }
];

/** 只适用于 apps/ 与 packages/ 源码的违禁模式。 */
const SOURCE_ONLY_PATTERNS = [
  { regex: /catch\s*(\([^)]*\))?\s*\{\s*\}/, reason: "检测到吞掉错误的空 catch 块" },
  { regex: /flclash/i, reason: "源码中不得出现第三方 GPL 客户端名称（净室隔离）" }
];

/** 允许出现合规声明字样的文件。 */
const ALLOWED_NOTICE_FILES = new Set([
  "THIRD_PARTY_NOTICES.md",
  "verify-zero-agpl.mjs",
  "Elderly-Media-Workbench-MVP-Spec-ZeroAGPL.md",
  "v2-Elderly-Media-Workbench-MVP-Spec-ZeroAGPL.md",
  "v3-Lingshu-WarmLight-Studio-Spec.md"
]);

const SKIP_DIRS = new Set([
  "node_modules", ".git", "dist", "dev-dist", ".vite", "coverage",
  // 安卓构建产物与 Gradle 缓存
  "build", ".gradle", "capacitor-cordova-android-plugins"
]);
// 由 `cap sync` 从 dist 复制而来的 web 产物（已被 .gitignore 忽略），源码已在上面扫描过
const SKIP_PATHS = new Set([path.join("apps", "web", "android", "app", "src", "main", "assets", "public")]);
const TEXT_EXTENSIONS = new Set([
  ".ts", ".tsx", ".js", ".mjs", ".cjs", ".jsx", ".json", ".css", ".html",
  ".md", ".yaml", ".yml", ".svg", ".txt", ""
]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (SKIP_PATHS.has(path.relative(ROOT, full))) continue;
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

let hasError = false;
function fail(message) {
  console.error(`[FAIL] ${message}`);
  hasError = true;
}

let scanned = 0;
for (const file of walk(ROOT)) {
  const ext = path.extname(file).toLowerCase();
  if (!TEXT_EXTENSIONS.has(ext)) continue;
  const base = path.basename(file);
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, "utf8");
  scanned += 1;

  if (base === "package.json") {
    const pkg = JSON.parse(content);
    const allDeps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.optionalDependencies,
      ...pkg.peerDependencies
    };
    for (const bad of FORBIDDEN_PACKAGES) {
      if (Object.prototype.hasOwnProperty.call(allDeps, bad)) {
        fail(`${rel} 中出现被禁止的依赖 "${bad}"`);
      }
    }
  }

  if (ALLOWED_NOTICE_FILES.has(base)) continue;

  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.regex.test(content)) fail(`${rule.reason}：${rel}`);
  }

  const isSource = rel.startsWith(`apps${path.sep}`) || rel.startsWith(`packages${path.sep}`);
  if (isSource) {
    for (const rule of SOURCE_ONLY_PATTERNS) {
      if (rule.regex.test(content)) fail(`${rule.reason}：${rel}`);
    }
  }
}

/**
 * 依赖许可证白名单扫描：解析 `pnpm licenses list --json` 的结果，
 * 支持 SPDX 的 OR / AND 表达式（OR 只要有一个选项在白名单内即可，AND 要求全部在白名单内）。
 */
const ALLOWED_LICENSES = new Set([
  "MIT", "MIT-0", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "CC0-1.0", "CC-BY-4.0", "Zlib", "BlueOak-1.0.0", "Unlicense", "Python-2.0"
]);

function isLicenseAllowed(expression) {
  const expr = String(expression).trim().replace(/^\((.*)\)$/, "$1");
  if (/\sOR\s/i.test(expr)) return expr.split(/\s+OR\s+/i).some(isLicenseAllowed);
  if (/\sAND\s/i.test(expr)) return expr.split(/\s+AND\s+/i).every(isLicenseAllowed);
  return ALLOWED_LICENSES.has(expr);
}

function scanDependencyLicenses() {
  if (!fs.existsSync(path.join(ROOT, "node_modules"))) {
    console.warn("[WARN] 未找到 node_modules，跳过依赖许可证扫描（请先执行 pnpm install）");
    return;
  }
  let report;
  try {
    // 经由 `pnpm verify:license` 运行时复用当前 pnpm，避免 PATH 中混入其他版本的 pnpm。
    const execPath = process.env.npm_execpath;
    const usesCurrentPnpm = Boolean(execPath && /pnpm/i.test(execPath) && /\.c?js$/.test(execPath));
    const command = usesCurrentPnpm ? process.execPath : "pnpm";
    const args = usesCurrentPnpm ? [execPath, "licenses", "list", "--json"] : ["licenses", "list", "--json"];
    const raw = execFileSync(command, args, {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"]
    });
    report = JSON.parse(raw);
  } catch (error) {
    fail(`无法执行 pnpm licenses list：${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  let count = 0;
  for (const [license, packages] of Object.entries(report)) {
    for (const pkg of packages) {
      if (String(pkg.name).startsWith("@lingshu/")) continue;
      count += 1;
      const declared = pkg.license ?? license;
      if (!isLicenseAllowed(declared)) {
        fail(`依赖 ${pkg.name}@${(pkg.versions ?? []).join(",")} 的许可证 "${declared}" 不在商用白名单内`);
      }
    }
  }
  console.log(`[INFO] 已校验 ${count} 个第三方依赖的许可证`);
}

scanDependencyLicenses();

if (hasError) process.exit(1);
console.log(`[PASS] Zero-AGPL & Anti-Hallucination Audit Passed（扫描 ${scanned} 个文本文件）`);
