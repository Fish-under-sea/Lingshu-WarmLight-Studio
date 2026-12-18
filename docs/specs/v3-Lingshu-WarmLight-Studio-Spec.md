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

## 2. 液态玻璃设计系统（Liquid Glass，净室自研）

### 2.1 视觉借鉴边界

本节的视觉语言参考了现代代理客户端仪表盘的观感：悬浮半透明卡片、发丝级镜面描边、悬浮导航胶囊、柔和弥散光斑、弹性按压。**只借鉴概念，不复用任何源码或资源**。所有 CSS 变量、SVG 滤镜与 React 组件均为从零编写。

### 2.2 背景：动态弥散光斑（Ambient Aurora）

- 底色：浅色 `#EEF0F6`，深色 `#07080D`。
- 4 个大面积径向光斑：暖橙 `#FF8A3D`、霞粉 `#FF5FA2`、天青 `#38BDF8`、雾紫 `#8B5CF6`。浅色模式下 alpha 为 `0.38–0.55`，深色模式下为 `0.26–0.40`。光斑的饱和度要足够高，这样玻璃的模糊、折射与描边才看得出来。
- 光斑以 `60–90s` 为周期缓慢漂移。在 `prefers-reduced-motion: reduce`、长辈模式、磨砂材质下静止，实心材质下隐藏。

> 性能修订（v3.0.1）：漂移不用 CSS 无限动画，改由 `useAuroraDrift` 每 `250ms` 写一次 `transform`（每次位移 < 0.5px，肉眼无跳变），滚动期间及停止后 `200ms` 内暂停，页面隐藏时停表。原因：只要有 CSS 动画在跑，合成器就会逐帧出图，所有玻璃每帧都要重新模糊光斑，静止页面也持续占用合成线程（实测桌面端打满）。

### 2.3 三档玻璃材质

| 档位 | 用途 | 浅色 alpha | 深色 alpha | 模糊 |
| :--- | :--- | :--- | :--- | :--- |
| `thin` | 导航胶囊、Chip、徽标、顶栏 | `0.38` | `0.32` | `blur(24px) saturate(190%)` |
| `regular` | 普通卡片、宫格入口 | `0.52` | `0.46` | `blur(30px) saturate(190%)` |
| `thick` | 阅读区、编辑器、表单、Sheet | `0.68` | `0.62` | `blur(36px) saturate(200%)` |

浅色玻璃底色为纯白 `rgb(255 255 255 / α)`，深色为 `rgb(22 24 34 / α)`。

**每块玻璃统一叠加以下 4 层效果**（类名 `.lg`，档位修饰类为 `.lg-thin` / `.lg-regular` / `.lg-thick`）：

1. **镜面渐变描边**：`::before` 加 `padding: 1px`，用 `mask-composite: exclude` 抠成 1px 环。环本身是 135° 渐变：左上亮 → 中段几乎透明 → 右下次亮，模拟光从左上方打来。
2. **内高光**：`inset 0 1px 0` 顶边亮线，加 `inset 0 0 0 0.5px` 发丝内环。
3. **底部焦散微光**：`::after` 在底部放一个椭圆径向渐变（alpha `≤ 0.18`），模拟光线穿过玻璃后在底边聚焦。
4. **双层悬浮阴影**：一层近距离的接触阴影加一层远距离的环境阴影。

**性能分层（v3.0.1 修订）**：合成器每画一帧，屏幕上所有带背景模糊的表面都要重新模糊，开销与模糊面积成正比。因此上表的「模糊」只用于**悬浮在滚动内容之上**的表面（`<Glass floating>` → `.lg-float`：吸顶栏、底栏、Sheet、Toast）。

- 文档流中的玻璃（卡片、宫格、侧栏）背后只有柔和光斑，只做 `saturate(...)`，不做模糊。对比截图平均像素差 ≤ 2.8/255，肉眼无法分辨。
- 嵌套在其他玻璃内的二级表面（`.lg .lg`）不做任何 `backdrop-filter`，父级已完成模糊与着色。

### 2.4 SVG 边缘折射（Chromium 渐进增强）

> 实现修订（v3.0 落地时实测）：在 `backdrop-filter` 中引用的 SVG 滤镜**不支持** `primitiveUnits="objectBoundingBox"` 尺寸的 `feImage`，位移图不会随元素缩放。因此改为「每块玻璃一张按像素尺寸生成的位移图」。

- 组件 `LiquidGlassFilters` 在 `<body>` 中挂载一个隐藏的 `<svg>`，作为全部折射滤镜的注册表：
  - 需要折射的玻璃（`<Glass refract>`）通过 `useRefraction` 钩子，用 `ResizeObserver` 读取自身像素尺寸，向注册表登记一个独立滤镜 `#ls-refract-<id>`，并把 `url(#…)` 写入 CSS 变量 `--lg-refract-url`。
  - 每个滤镜用一张按该元素实际宽高生成的 SVG 位移图（`feImage` 引用 data URL）：R 通道是水平方向的边缘斜坡，G 通道是垂直方向的边缘斜坡，中心为中性值 `128`，斜坡为透镜式非线性曲线。
  - 默认边缘宽度 `18px`（不超过元素短边的 1/3），位移强度 `scale = 26`，送入 `feDisplacementMap`，让玻璃边缘一圈的背景向内弯折，形成透镜感。
  - 元素尺寸变化时重新生成位移图；元素卸载时注销滤镜。
- 只有当 `navigator.userAgentData.brands` 中包含 `Chromium` 时，才在根节点上设置 `data-glass-engine="refract"`；启用条件为 `[data-glass="liquid"][data-glass-engine="refract"][data-elder="off"] .lg[data-refract="on"]`，此时 `backdrop-filter: var(--lg-refract-url) blur(...) saturate(...)`。
- Safari / Firefox 设置 `data-glass-engine="css"`，只用纯 CSS 模糊，不出现视觉错误。
- 「磨砂」「实心」材质、长辈模式、`prefers-reduced-transparency` 这几种情况一律不启用折射。
- 折射只用于盖在滚动内容上的悬浮表面（悬浮底栏、Sheet 弹层）。那里背后有文字和图片可被弯折，效果明显。`GlassCard` 默认不折射；侧栏与语音输入卡在 v3.0.1 中去掉折射，因为它们背后只有光斑，弯折几乎不可见，却要各自生成滤镜。

### 2.5 弹簧动效令牌（`apps/web/src/styles/motion.css`）

- 用 CSS `linear()` 预计算弹簧曲线，不引入任何 JS 动画库：
  - `--ease-spring-bouncy`：轻微过冲，约 1.15。用于导航指示器、Sheet 弹出。
  - `--ease-spring-snappy`：过冲约 1.04。用于按压回弹、开关滑块。
  - `--ease-out-soft`：用于淡入淡出。
- 时长：`--dur-press: 160ms`、`--dur-spring: 520ms`、`--dur-sheet: 560ms`。
- 按压反馈：`:active` 时 `scale(0.97)`，松开后沿 `--ease-spring-snappy` 回弹。
- 导航指示器、分段控件的滑块用 `transform: translateX()` 配合 bouncy 弹簧滑动，不用宽度动画。
- 在 `prefers-reduced-motion: reduce` 和长辈模式下，所有弹簧时长降为 `0.01ms`，背景漂移停止。

### 2.6 颜色与排版令牌

| 令牌 | 浅色 | 深色 | 说明 |
| :--- | :--- | :--- | :--- |
| `--text-primary` | `#14151B` | `#F5F6FA` | 在 thick 玻璃最坏合成背景上对比度 ≥ 12:1 |
| `--text-secondary` | `#3B3E4C` | `#D3D7E2` | ≥ 7:1 |
| `--text-muted` | `#5A5E6E` | `#B9C0CF` | 在 regular 档最坏背景上 ≥ 4.5:1 |
| `--accent` | `#C2410C` | `#FB923C` | 品牌暖橙（按钮渐变等填充） |
| `--accent-ink` | `#9A3412` | `#FDBA74` | 强调色用作文字时的版本（Tailwind `text-accent`），≥ 4.5:1 |
| `--accent-2` | `#BE185D` | `#F472B6` | 渐变第二色 |
| `--on-accent` | `#FFFFFF` | `#14151B` | 主按钮文字，对比度 ≥ 4.5:1 |
| `--status-success` / `--status-warning` | `#166534` / `#92400E` | `#86EFAC` / `#FCD34D` | 状态角标文字（压在各自的 soft 底色上），≥ 4.5:1 |

主按钮背景使用 `--accent → --accent-2` 渐变，外加 `inset` 顶部高光与彩色投影，做成「彩色液态玻璃胶囊」的效果。

| 排版令牌 | 标准模式 | 长辈模式（大 / 特大） |
| :--- | :--- | :--- |
| `--font-scale` | `1` | `1.2` / `1.35` |
| 正文 `--fs-body` | `15px` | `18px` / `20.25px` |
| 一级标题 `--fs-h1` | `26px` | `31.2px` / `35.1px` |
| 按钮高度 `--btn-h` | `44px` | `56px` |
| 主按钮高度 `--btn-h-primary` | `48px` | `60px` |
| 最小热区 `--tap-min` | `40px` | `48px` |

### 2.7 玻璃材质设置（取代 v2「高清晰省电模式」）

| `data-glass` | 中文名 | 行为 |
| :--- | :--- | :--- |
| `liquid`（默认） | 液态玻璃 | 三档 alpha、全部 4 层效果、Chromium 上启用折射、背景漂移 |
| `frost` | 磨砂玻璃 | alpha 提升到 `0.72 / 0.80 / 0.88`，保留模糊与描边，关闭折射与背景漂移 |
| `solid` | 实心省电 | `backdrop-filter: none`，使用实心表面，关闭全部动效光斑，适合老旧机型 |

保留 v2 的三重实心退路：`@supports not (backdrop-filter)`、`prefers-reduced-transparency: reduce`、`data-glass="solid"`。

持久化：`localStorage["lingshu_glass_mode"]`。

## 3. 长辈模式（Elder Mode）

### 3.1 开关与持久化

- 入口：设置页 →「长辈模式」卡片，含一个总开关和一个字号二选一（`大字` / `特大字`）。
- 持久化：`localStorage["lingshu_elder_mode"] = "on" | "off"`（默认 `off`）；`localStorage["lingshu_elder_font"] = "large" | "xl"`（默认 `large`）。
- 根节点属性：`data-elder="on|off"`、`data-elder-font="large|xl"`，由 `index.html` 的内联脚本在首帧前同步写入，避免闪烁。

### 3.2 开启后的四项变化

1. **视觉护栏**
   - `--font-scale` 设为 `1.2`（大字）或 `1.35`（特大字）。
   - 玻璃材质至少提升到 `frost` 档，alpha 不低于 `0.88`。用户若选择 `solid`，则保持 `solid`。
   - 按钮高度 ≥ 56px，热区 ≥ 48px。
   - 关闭折射、背景漂移与弹簧过冲，所有交互改为瞬时完成。
   - 所有图标按钮必须同时显示中文标签。
2. **大白话文案**
   - UI 文案集中放在 `apps/web/src/copy/`：`standard.ts`（主流文案）与 `elder.ts`（大白话文案）都满足同一个 `CopyDict` 类型，由编译器保证 key 一一对应。
   - 页面一律通过 `useCopy()` 取文案，**页面组件中不得出现硬编码的 UI 句子**（数据内容除外）。
   - 网关错误文案同样分为两套：`GATEWAY_ERROR_MAP[code].standard` 与 `.elder`。
3. **语音优先**
   - 创作页把 `VoiceInputCard` 置顶并默认展开为大按钮（「按住说话，动动嘴就能写」）。
   - 生成结果卡上常驻「大声读给我听」（0.9× 语速朗读）。
   - 提词器默认字号由 `38px` 提升到 `46px`。
4. **简化界面**
   - 创作页只保留语音/文字输入、「一键生成」和四个大入口。隐藏种子气泡以外的高级项。
   - 海报页隐藏比例切换（固定 `9:16`），主题只保留前两套。
   - 设置页的钥匙区只保留「粘贴配置口令一键填好」与「测试钥匙」，服务商下拉与 Base URL 等字段收进「高级设置」折叠区。
   - 桌面端也改为单列居中布局（最大宽度 `720px`）。
   - 底部导航与侧边导航都显示「图标 + 大号文字」。

### 3.3 标准模式与长辈模式文案对照（节选）

| 位置 | 标准模式 | 长辈模式 |
| :--- | :--- | :--- |
| 创作页标题 | `今天想宣传什么？` | `今天想宣传店里的什么好东西？` |
| 输入框占位 | `描述商品、活动或卖点，例如：烟台樱桃到店，买三斤送一斤` | `直接打字，或者点下面大按钮说话。比如：店里今天新到了烟台树熟大樱桃，买三斤送一斤，帮我做一套发抖音的宣传词和海报！` |
| 主按钮 | `生成全套素材` | `一键帮我生成全套宣传作品` |
| 语音按钮 | `语音输入` | `按住说话，动动嘴就能写` |
| 工具入口 | `口播文案` / `竖屏海报` / `顺口溜配乐` / `15 秒脚本` | `写宣传词` / `做手机海报 PPT` / `编顺口溜配乐` / `15 秒拍抖音指导` |
| 回退条 | `撤销到 v{n-1}` | `刚才那版更好？回到上一版（当前第 N 版）` |
| 复制 | `复制` | `复制全文去发抖音/微信` |
| 朗读 | `朗读` | `大声读给我听` |
| 店铺记忆（已填） | `已关联：{店名}` | `已带上【{店名}】招牌信息（点此修改）` |

## 4. 信息架构与布局

### 4.1 路由

路由沿用 v2 的 8 个页面：

- `/create`：创作工作台
- `/create/copywriting`：口播文案
- `/create/slides`：竖屏海报
- `/create/songwriting`：顺口溜配乐
- `/create/douyin-sop`：15 秒拍摄脚本
- `/store`：店铺资料
- `/works`：作品库
- `/settings`：设置

### 4.2 响应式外壳

| 视口宽度 | 导航 | 主区 |
| :--- | :--- | :--- |
| `< 1024px` | 底部悬浮胶囊 `BottomDock`：4 个 Tab，thin 材质，选中项的指示器以弹簧滑动；距底部为 `12px + safe-area` | 单列，左右边距 `16px` |
| `≥ 1024px` | 左侧悬浮玻璃侧栏 `SideRail`：宽 `232px`，距边缘 `16px`，品牌区在顶部，4 个入口竖排，指示器以弹簧纵向滑动 | 仪表盘卡片网格：创作页 3 列，其余页 2 列，最大宽度 `1200px` |

- 两种宽度下的顶栏都使用 thin 材质，左侧放品牌，右侧放 `RuntimeModeBadge`。
- 长辈模式下，桌面端主区改为单列居中（最大宽度 `720px`）。

### 4.3 设置页结构

1. **外观**
   - 主题三态分段控件：`跟随系统`（默认） / `浅色` / `深色`。
   - 玻璃材质三态：`液态` / `磨砂` / `实心省电`。
2. **长辈模式**
   - 总开关，附一句说明。
   - 开启后显示字号二选一：`大字` / `特大字`。
3. **AI 服务（BYOK）**
   - `#preset=<base64url>` 导入后，立即用 `history.replaceState` 清掉地址栏里的这段内容。
   - 支持粘贴配置口令。
   - 文本、生图、音乐三类服务分别选择预设并填写 Key，Key 只以掩码形式回显。
   - 每类服务都有「测试连接」探针。
   - 提供显式的「离线演示模式」开关。
4. **关于与合规**：以弹窗展示 `THIRD_PARTY_NOTICES.md` 全文。

## 5. 单一事实来源文件树（v3）

在 v2 第 1.4 节的基础上做如下调整。**不得另建同义目录。**

| 路径 | 职责 / 必须导出 |
| :--- | :--- |
| `package.json` / `pnpm-workspace.yaml` / `tsconfig.base.json` / `.gitignore` / `.editorconfig` / `.npmrc` | 根工程 |
| `THIRD_PARTY_NOTICES.md` / `README.md` | 合规声明 / 运行与演示手册 |
| `scripts/verify-zero-agpl.mjs` | 违禁包、违禁词、硬编码密钥、空 catch、依赖许可证白名单扫描 |
| `scripts/check-contrast.mjs` | 解析 `tokens.css` / `liquid-glass.css` / `elder.css`，按「光斑峰值 → backdrop 增饱和 → 玻璃底色 → 焦散」的最坏合成背景计算 WCAG 对比度（12 种外观组合 × 正文 / 次级 / 弱化 / 强调 / 角标 / 按钮 / 提词器） |
| `scripts/gen-icons.mjs` | 用 Node 自带的 zlib 编码 PNG，程序化绘制原创灯笼图标 |
| `packages/shared/src/brand.ts` | `BrandConfig`, `APP_BRAND_CONFIG` |
| `packages/shared/src/schema/index.ts` | 沿用 v2 的全部接口 + Zod 校验器：`StoreProfileSchema`, `SlideDeckPayloadSchema`, `DouyinStoryboardSchema` |
| `packages/shared/src/gateway/errors.ts` | `GatewayErrorCode`, `GatewayErrorPayload`, `GATEWAY_ERROR_MAP`（每项含 `standard` 与 `elder` 两套文案）, `toPlainGatewayError` |
| `packages/shared/src/gateway/presets.ts` | `ByokProviderPreset`, `BYOK_PROVIDER_PRESETS` |
| `packages/shared/src/gateway/index.ts` | v2 中的全部网关契约 |
| `packages/shared/src/templates/{provenance,starter-seeds}.ts` | 同 v2 |
| `apps/proxy/src/middleware/redactLogger.ts` | `redactMiddleware`, `extractByokHeaders` |
| `apps/proxy/src/jobs/jobStore.ts` | `createJobStore`（内存任务表，TTL 30 分钟，只存不含密钥的状态） |
| `apps/proxy/src/routes/{health,chat,image,music,video}.ts` | 同 v2 |
| `apps/proxy/src/index.ts` | `app`，绑定 `0.0.0.0:8787` |
| `apps/web/index.html` | 首帧同步写入 `data-theme` / `data-glass` / `data-glass-engine` / `data-elder` / `data-elder-font` |
| `apps/web/src/styles/tokens.css` | 颜色、排版、尺寸令牌（浅色、深色、长辈模式） |
| `apps/web/src/styles/liquid-glass.css` | `.lg` 系列材质、背景光斑、三重实心退路 |
| `apps/web/src/styles/motion.css` | 弹簧令牌与按压反馈 |
| `apps/web/src/styles/elder.css` | 长辈模式的覆写 |
| `apps/web/src/styles/index.css` | Tailwind 入口，聚合上面 4 个样式文件 |
| `apps/web/src/theme/AppearanceContext.tsx` | `AppearanceProvider`, `useAppearance` |
| `apps/web/src/copy/{types,standard,elder,useCopy}.ts` | `CopyDict`, `STANDARD_COPY`, `ELDER_COPY`, `useCopy` |
| `apps/web/src/components/glass/{LiquidGlassFilters,Glass,GlassCard,GlassButton}.tsx` | 玻璃原语 |
| `apps/web/src/components/ui/{Segmented,Switch,Chip,Sheet,Toast}.tsx` | 交互控件 |
| `apps/web/src/components/shell/{AppShell,RuntimeModeBadge,BottomDock,SideRail,navItems}.tsx` | 应用外壳 |
| `apps/web/src/components/assist/{VoiceInputCard,UndoRollbackBar,PlainErrorCard,TeleprompterModal}.tsx` | 辅助组件 |
| `apps/web/src/db/{dexie,seed,useDraftRollback}.ts` | `LingshuDatabase`, `db`, `scopedQuery`, `ensureSeedTemplatesLoaded`, `useDraftRollback` |
| `apps/web/src/gateway/{credentials,client,demoAdapter}.ts` | BYOK 本地凭据与掩码、`createBrowserGateway`、`useGatewayContext`、离线演示适配器 |
| `apps/web/src/prompts/{cleanRoomPrompts,parseJson}.ts` | 4 个 Prompt 构造函数 + 去除代码围栏的 Zod 容错解析 |
| `apps/web/src/pages/*.tsx` | 8 个页面，文件名同 v2 |
| `apps/web/src/App.tsx` / `main.tsx` | 路由与 Provider 装配 |
| `apps/web/public/{manifest.json,icons/*.png}` / `apps/web/vite.config.ts` | PWA 与开发代理 |

## 6. 原子任务与提交约定

- 每个任务拆成一个或多个**原子提交**，格式为 `type(scope): 中文描述`。每个提交只做一件事。
- 提交前对受影响的包执行 `typecheck`。
- 任务依赖顺序沿用 v2 第 5 章的 T00–T29，按以下映射调整：

| v2 任务 | v3 调整 |
| :--- | :--- |
| T04–T08（适老化毛玻璃 UI） | 拆分为：令牌 → 液态玻璃材质 → SVG 折射 → 弹簧动效 → 长辈覆写 → 外观上下文 → 文案字典 → 玻璃原语 → 控件 → 外壳（底栏 / 侧栏） → 辅助组件 |
| T05（三态主题 + 特大字 + 省电） | 改为 `AppearanceContext`：主题三态 + 玻璃材质三态 + 长辈模式 + 长辈字号 |
| T16（音乐 / 视频代理） | 内存任务表单独拆出 `jobs/jobStore.ts` |
| T17（前端网关） | 拆分为：凭据存储 → BYOK 网关 → 离线演示适配器 |
| T22（海报页） | 拆分为：渲染与编辑 → PNG / ZIP 导出 |
| T26（设置页） | 拆分为：外观与长辈模式 → BYOK → 合规弹窗 |
| T28（终验） | 新增 `check-contrast.mjs` |

## 7. 验收清单（v3 增量，v2 第 7.2 节的反幻觉核查全部保留）

| 核查项 | 动作 | 通过标准 |
| :--- | :--- | :--- |
| 液态玻璃可见性 | 默认设置下打开 `/create` | 背景光斑可见；卡片透出光斑颜色，有镜面描边和底部焦散；吸顶栏与底栏有背景模糊；Chromium 上底栏边缘可见折射弯曲 |
| 玻璃性能 | 静止停留在 `/create`，再上下滚动 | 只有悬浮表面带模糊（`/create` 为 2 块）；光斑每 250ms 更新一次，滚动时暂停；无持续运行的 CSS 动画 |
| 材质三档 | 在设置页切换「液态 / 磨砂 / 实心省电」 | `data-glass` 同步变化；选「实心省电」后所有 `.lg` 元素的 `backdrop-filter` 计算值为 `none` |
| 长辈模式四项 | 开启长辈模式后刷新页面 | 正文 ≥ 18px，按钮 ≥ 56px；文案切换为大白话；语音卡置顶；海报页无比例切换；桌面端变为单列；刷新后保持 |
| 文案完整性 | 运行 `pnpm -r typecheck` | `ELDER_COPY` 缺少任何 key 时编译失败 |
| 响应式 | 在 375 / 390 / 1280px 下检查 | 无横向滚动；`<1024px` 显示底栏，`≥1024px` 显示侧栏 |
| 首帧无闪烁 | 系统深色 + 硬刷新 | 首帧背景即为 `#07080D` |
| 对比度 | 运行 `pnpm verify:contrast` | 正文、次级 / 弱化 / 强调色文字与状态角标在所有档位与主题下 ≥ 4.5:1，长辈模式 thick 正文 ≥ 7:1，退出码为 0 |

## 8. 12·25 演示剧本（v3）

1. `0:00–0:30`：在桌面浏览器打开，展示侧栏与仪表盘网格的液态玻璃质感；切到手机宽度，展示底部胶囊导航的弹簧动效；切换深色模式。
2. `0:30–1:10`：在创作页输入一句话，点「生成全套素材」，并行产出文案、海报、分镜；在口播文案页「改得更热闹」后撤销回上一版。
3. `1:10–1:50`：在海报页滑动预览、点字修改，导出 PNG / ZIP。
4. `1:50–2:20`：在顺口溜配乐页生成顺口溜；演示无音乐 Key 时零报错降级为朗读。
5. `2:20–3:00`：在设置页**打开长辈模式**，现场展示字号放大、卡片变实、文案变口语、语音按钮置顶；进入 15 秒拍摄脚本页，打开黑底黄字提词器（46px）收尾。
