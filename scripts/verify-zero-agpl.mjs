#!/usr/bin/env node
/**
 * 零 AGPL/GPL 与反幻觉静态扫描门禁。
 * 退出码 0 表示合规，1 表示阻断构建。
 */
import fs from "node:fs";
import path from "node:path";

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

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "dev-dist", ".vite", "coverage"]);
const TEXT_EXTENSIONS = new Set([
  ".ts", ".tsx", ".js", ".mjs", ".cjs", ".jsx", ".json", ".css", ".html",
  ".md", ".yaml", ".yml", ".svg", ".txt", ""
]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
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

if (hasError) process.exit(1);
console.log(`[PASS] Zero-AGPL & Anti-Hallucination Audit Passed（扫描 ${scanned} 个文本文件）`);
