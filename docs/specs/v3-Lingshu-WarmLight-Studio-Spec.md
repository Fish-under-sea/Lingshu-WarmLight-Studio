# 灵枢-暖光工坊（lingshu）产品与技术规格书 v3.0

**文档版本**：`v3.0（主流液态玻璃 + 长辈模式重定位版）`
**取代**：`docs/specs/v2-Elderly-Media-Workbench-MVP-Spec-ZeroAGPL.md`（v2.0 适老化优先版，仅作历史归档）
**官方软件名称**：**灵枢-暖光工坊（lingshu）** / Lingshu WarmLight Studio
**目标交付日期**：`2026-12-25`
**工程形态**：Monorepo（移动优先 + 桌面自适应 PWA 前端 `@lingshu/web`、无状态 BYOK 代理 `@lingshu/proxy`、共享契约 `@lingshu/shared`）

> 本文件是 v3 实现的**唯一事实来源**。与 v2 冲突之处一律以本文件为准；本文件未提及的细节沿用 v2 对应章节。

## 0. v3 需求重定位（相对 v2 的变更摘要）

| 维度 | v2（已废弃） | v3（当前） |
| :--- | :--- | :--- |
| 目标用户 | 主要服务中老年店主 | **小商家、个体店主、自媒体新手**等主流用户；长辈作为可选辅助人群 |
| 视觉基调 | 高不透明度（0.84–0.94）“磨砂卡片”，近乎实心 | **全局极致液态玻璃**：低–中不透明度三档材质、镜面高光描边、边缘折射、弹簧动效 |
| 文案语气 | 全局大白话口语 | 默认**简洁产品化文案**；大白话整体迁入「长辈模式」 |
| 字号与尺寸 | 正文 19px、主按钮 56px 全局强制 | 默认正文 15–16px、主按钮 44–48px；长辈模式放大至 1.2× / 1.35× 与 ≥56px |
| 布局 | 仅手机竖屏 | **移动优先 + 桌面自适应**（≥1024px 侧边导航 + 仪表盘卡片网格） |
| 适老化能力 | 全局默认开启 | 收拢为设置页 **「长辈模式」** 一个总开关（视觉护栏 + 大白话文案 + 语音优先 + 简化界面） |
| 省电模式 | 「高清晰省电模式」开关 | 并入设置项 **「玻璃材质：液态 / 磨砂 / 实心省电」** |

### 0.1 产品一句话定位

> 一句话说出想宣传的东西，灵枢-暖光工坊并行生成**口播文案、竖屏海报、顺口溜配乐与 15 秒拍摄脚本**——一个面向小生意与自媒体新手的 AI 宣传素材工作台。

### 0.2 用户画像

1. **主流用户（默认界面）**：25–50 岁的实体店主、摊主、电商新手、门店运营、自媒体起步者。熟悉主流 App 的交互范式，在意界面质感与效率。
2. **辅助用户（长辈模式）**：不熟悉智能手机复杂操作的中老年店主，或者由子女帮忙开启长辈模式的家庭店铺。需要更大的字、更实心的卡片、更口语的提示与语音优先的输入方式。

## 1. 工程铁律（沿用 v2 第 1 章，以下为增量）

### 1.1 依赖白名单

沿用 v2 第 1.1 节白名单，**不新增任何运行时依赖**。液态玻璃、SVG 折射与弹簧动效全部用原生 CSS / SVG / React 实现，不引入动画库。

| 所属包 | 依赖包名 | 锁定版本范围 | 开源协议 |
| :--- | :--- | :--- | :--- |
| `@lingshu/root` | `typescript` / `tsx` | `^5.7.2` / `^4.19.2` | Apache-2.0 / MIT |
| `@lingshu/shared` | `zod` | `^3.24.1` | MIT |
| `@lingshu/proxy` | `hono` / `@hono/node-server` / `@types/node` | `^4.7.0` / `^1.13.7` / `^22.10.2` | MIT |
| `@lingshu/web` | `react` / `react-dom` / `react-router-dom` | `^19.0.0` / `^19.0.0` / `^7.1.1` | MIT |
| `@lingshu/web` | `dexie` / `dexie-react-hooks` | `^4.0.10` / `^1.1.7` | Apache-2.0 |
| `@lingshu/web` | `lucide-react` | `^0.469.0` | ISC |
| `@lingshu/web` | `modern-screenshot` / `jszip` | `^4.6.0` / `^3.10.1` | MIT / MIT（选用 MIT 条款） |
| `@lingshu/web`（dev） | `vite` / `@vitejs/plugin-react` / `vite-plugin-pwa` | `^6.0.5` / `^4.3.4` / `^0.21.1` | MIT |
| `@lingshu/web`（dev） | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.17` / `^8.4.49` / `^10.4.20` | MIT |
| 各包（dev） | `@types/react` / `@types/react-dom` | `^19.0.0` | MIT |

> 说明：`@types/react` 与 `@types/react-dom` 是 React 19 + TypeScript 严格模式类型检查的必需声明包（MIT），属于 v2 白名单中 `react` 条目的配套类型，不构成新增运行时依赖。

### 1.2 禁止清单

完全沿用 v2 第 1.2 节，并补充以下要求：

- **FlClash 净室隔离**：仓库**源码与样式**中不得出现 `FlClash` 字样、Dart/Flutter 代码、着色器或图标资源。视觉借鉴关系仅在 `THIRD_PARTY_NOTICES.md` 与 `docs/specs/` 中声明。
- **不得使用 `catch (e) {}` 空吞错误**，包括 `index.html` 中的内联脚本（这一点修正了 v2 第 2.4 节示例代码自身的违规）。

### 1.3 非虚构与诚实状态铁律

完全沿用 v2 第 1.3 节：

- 仅对接官方已验证的模型端点。
- 不硬编码任何 `sk-` 密钥，所有预设的 `apiKey` 一律为 `""`。
- `RuntimeModeBadge` 常驻显示：`byok_local` 时为绿色，`demo_offline_mock` 时为琥珀色。
- 演示数据必须带 `isDemoSample: true` 并显示「内置示例」角标。
- 所有异常统一映射为 `GatewayError`，并由 `PlainErrorCard` 展示。

徽标文案按模式区分：

| 状态 | 标准模式文案 | 长辈模式文案 |
| :--- | :--- | :--- |
| 实时 | `实时 AI` | `实时 AI 生成模式` |
| 演示 | `演示模式 · 示例数据` | `演示体验模式（当前为内置示例，填钥匙后解锁实时生成）` |

### 1.4 品牌配置（`packages/shared/src/brand.ts`）

```typescript
export interface BrandConfig {
  brandCode: string;
  productNameZh: string;
  shortNameZh: string;
  productNameEn: string;
  /** 默认（主流）模式口号 */
  sloganZh: string;
  splashSubtitleZh: string;
  /** 长辈模式口号（大白话） */
  elderSloganZh: string;
  elderSplashSubtitleZh: string;
  alternativeNames: Array<{ code: string; nameZh: string; sloganZh: string }>;
}
```

- `sloganZh`：`一句话，生成整套宣传素材`
- `splashSubtitleZh`：`口播文案 · 竖屏海报 · 顺口溜配乐 · 15 秒拍摄脚本`
- `elderSloganZh`：`动动嘴，好生意传千里 —— 零基础也能拍出抖音好广告`（即 v2 原口号）
- `elderSplashSubtitleZh`：`说话就能写文案 · 做海报 · 配顺口溜 · 教您拍抖音`
- `alternativeNames`：沿用 v2 的两个备选名称（`拍好店`、`好生意工坊`）。

### 1.5 完成定义（DoD）

在仓库根目录依次执行以下命令，退出码必须全部为 `0`：

```bash
pnpm install
node scripts/verify-zero-agpl.mjs
pnpm -r typecheck
pnpm -r build
node scripts/check-contrast.mjs
```
