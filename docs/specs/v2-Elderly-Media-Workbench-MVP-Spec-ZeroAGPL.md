# 灵枢-暖光工坊（lingshu）MVP 完整产品与技术架构规格书（v2.0 反幻觉工程执行版）

**文档版本**：`v2.0（Anti-Hallucination Execution Edition — 零占位符、零歧义文件树、双模式极致毛玻璃 UI、T00–T29 原子任务清单）`  
**文档文件名**：`Elderly-Media-Workbench-MVP-Spec-ZeroAGPL.md`  
**官方软件名称**：**灵枢-暖光工坊（lingshu）**  
**目标交付日期**：`2026-12-25`  
**Agent 冲刺开发周期**：`1–2 天`（剩余缓冲期用于适老化真机超大字号验收、双模式对比度核验、合规终审与 12·25 客户现场演示彩排）  
**工程形态**：独立 Monorepo 仓库 `lingshu`（Mobile-First PWA 前端 + 轻量无状态 CORS 代理，后续再评估与主工程合并）

## 1. Coding Agent 反幻觉铁律（Anti-Hallucination Rules & Hard Constraints）

Coding Agent 在执行本规格书时，必须将本章视为最高优先级系统指令。任何违反以下约束的代码提交均判定为构建失败。

### 1.1 精确允许的依赖白名单（Exact Allowed Dependencies）

全仓生产与开发依赖严格锁定在以下商业友好许可证（`MIT` / `Apache-2.0` / `ISC`）白名单内。**未经人工书面批准，严禁自行 `pnpm add` 任何未列出的第三方运行时包**：

| 所属包 | 依赖包名 | 锁定版本范围 | 开源协议 | 唯一允许用途 |
| :--- | :--- | :--- | :--- | :--- |
| `@lingshu/root` | `typescript` | `^5.7.2` | `Apache-2.0` | 全仓严格类型检查 (`strict: true`) |
| `@lingshu/root` | `tsx` | `^4.19.2` | `MIT` | 运行许可证与反幻觉门禁脚本 |
| `@lingshu/shared` | `zod` | `^3.24.1` | `MIT` | 多租户 Schema、网关载荷与 BYOK 预设运行时校验 |
| `@lingshu/proxy` | `hono` | `^4.7.0` | `MIT` | 轻量无状态 CORS 路由、请求脱敏与错误统一封装 |
| `@lingshu/proxy` | `@hono/node-server` | `^1.13.7` | `MIT` | Node.js HTTP 服务端适配器（默认端口 `8787`） |
| `@lingshu/proxy` | `@types/node` | `^22.10.2` | `MIT` | Node 类型声明（`devDependencies`） |
| `@lingshu/web` | `react` / `react-dom` | `^19.0.0` | `MIT` | 前端视图渲染核心 |
| `@lingshu/web` | `react-router-dom` | `^7.1.1` | `MIT` | 移动端单页路由切换 |
| `@lingshu/web` | `dexie` | `^4.0.10` | `Apache-2.0` | 本地多租户 IndexedDB 数据库 (`lingshu_db`) |
| `@lingshu/web` | `dexie-react-hooks` | `^1.1.7` | `Apache-2.0` | 响应式本地数据订阅 (`useLiveQuery`) |
| `@lingshu/web` | `lucide-react` | `^0.469.0` | `ISC` | 高辨识度粗线条图标（**必须始终配中文文字标签**） |
| `@lingshu/web` | `modern-screenshot` | `^4.6.0` | `MIT` | 纯浏览器端 DOM 转 `1080x1920` PNG 海报卡（替代 Chromium） |
| `@lingshu/web` | `jszip` | `^3.10.1` | `MIT` | 多页海报卡一键打包 ZIP 下载（显式选用 MIT 授权条款） |
| `@lingshu/web` | `vite` / `@vitejs/plugin-react` | `^6.0.5` / `^4.3.4` | `MIT` | 前端构建与热更新（`devDependencies`） |
| `@lingshu/web` | `tailwindcss` / `postcss` / `autoprefixer` | `^3.4.17` / `^8.4.49` / `^10.4.20` | `MIT` | 原子化样式与厂商前缀补全（`devDependencies`） |
| `@lingshu/web` | `vite-plugin-pwa` | `^0.21.1` | `MIT` | PWA Service Worker 与离线静态壳生成（`devDependencies`） |

### 1.2 严禁引入的仓库、包与重型技术栈（Strictly Forbidden List）

1. **严禁触碰 `op7418/dsh-guizang-design`（`AGPL-3.0-only`）**：零源码、零 Prompt 提示词、零 CSS 样式、零幻灯片模板、零图片字体素材复用。
2. **严禁复制 `chen08209/FlClash` 或 `concord-net/FlClash`（`GPL-3.0`）源码**：`FlClash` 为 `GPL-3.0` 强传染性协议的 Dart/Flutter 项目。本项目**仅借鉴其现代毛玻璃视觉美学概念**（多层半透明磨砂卡片、1px 镜面高光描边、悬浮底部胶囊栏、柔和弥散光斑与弹性按压反馈），所有 Web CSS 变量与 React 组件必须 **100% 净室独立编写**，严禁引入其任何代码、着色器或图标资源。
3. **严禁引入任何传染性或非商用依赖包**：`package.json` 与 `pnpm-lock.yaml` 中严禁出现 `AGPL-3.0`、`GPL-2.0`、`GPL-3.0`、`LGPL-*`、`SSPL-1.0`、`CC-BY-NC-*`。
4. **严禁引入服务端浏览器与重型多媒体工具链**：禁止安装或调用 `playwright`、`puppeteer`、`chromium`、`@ffmpeg/ffmpeg`、`@ffmpeg/core`、`fluent-ffmpeg`、`canvas`（Node 原生 C++ 绑定）。
5. **严禁引入桌面壳、节点画布与虚构原生模块**：禁止安装 `electron`、`tauri`、`@xyflow/react`、`reactflow`，禁止创建任何 Rust `Cargo.toml` 或所谓 `Blender` 绑定。

### 1.3 非虚构与诚实状态铁律（Non-Fabrication Constraints）

- **禁止捏造未验证的 API 路径**：仅允许对接第 5.5 节列出的官方已验证模型端点格式（OpenAI `/chat/completions` 兼容格式、阿里云百炼通义万相异步/同步端点、硅基流动 `/images/generations`、MiniMax `/music_generation`）。不得凭空杜撰不存在的 SDK 方法或私有 REST 字段。
- **禁止硬编码任何真实或伪造密钥**：代码库内严禁出现 `sk-` 开头的测试字符串或硬编码 Token。所有预设配置中 `apiKey` 字段初始值恒为 `""`。
- **禁止用 Mock 假数据冒充真实大模型输出**：
  - 应用顶部状态栏必须常驻显示显式模式徽标组件 `RuntimeModeBadge`：
    - 当 `authMode === "byok_local"` 且已配置有效 API Key 时，显示绿色徽标：`实时 AI 生成模式`。
    - 当 `authMode === "demo_offline_mock"`（用户未配 Key 试用或主动开启离线演示开关）时，必须显示醒目琥珀色徽标：`演示体验模式（当前为内置示例，填钥匙后解锁实时生成）`，且每张由离线演示模式返回的卡片右上角必须标记 `内置示例` 角标。
- **禁止吞掉错误或留空实现**：严禁编写 `catch (e) {}`、`// TODO: implement later`、返回空字符串 `""` 的假按钮回调，所有异常必须映射为 `GatewayError` 并通过 `PlainErrorCard` 向用户展示中文大白话原因与一键修复按钮。

### 1.4 唯一事实来源文件树与导出符号表（Single-Source-of-Truth File Tree）

Coding Agent **必须严格按照以下 38 个文件路径创建工程**，不得另建同义目录（如禁止新建 `src/models`、`src/utils/api`、`backend/` 等冗余目录），确保模块导入路径 100% 确定：

| 精确文件路径 | 核心职责 | 必须导出的核心符号（Exports） |
| :--- | :--- | :--- |
| `package.json` | Monorepo 根脚本与引擎约束 (`node >= 20`) | npm scripts: `dev`, `build`, `typecheck`, `verify:license`, `verify:all` |
| `pnpm-workspace.yaml` | Workspace 包声明 | `packages: ["apps/*", "packages/*"]` |
| `tsconfig.base.json` | 全局 TypeScript 严格编译基线 | `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true` |
| `THIRD_PARTY_NOTICES.md` | 商用开源归属与零 AGPL/GPL 源码复用声明 | 完整合规文档（第 6 节全文） |
| `README.md` | 启动说明、端口说明与 12·25 演示操作手册 | 项目运行文档 |
| `scripts/verify-zero-agpl.mjs` | 依赖许可证 + 违禁词 + 反幻觉硬编码扫描门禁 | CLI 退出码 `0`（合规）或 `1`（阻断构建） |
| `packages/shared/package.json` | `@lingshu/shared` 包清单 | `"name": "@lingshu/shared"` |
| `packages/shared/tsconfig.json` | 共享包 TS 配置 | 继承 `../../tsconfig.base.json` |
| `packages/shared/src/brand.ts` | 品牌名称与口号单一配置源 | `BrandConfig`, `APP_BRAND_CONFIG` |
| `packages/shared/src/schema/index.ts` | 多租户实体接口与 Zod 校验器 | `TenantScope`, `StoreProfileRecord`, `ProjectRecord`, `SlidePageItem`, `SlideDeckPayload`, `DouyinStoryboardFrame`, `DraftVersionRecord`, `GeneratedAssetRecord`, `DEFAULT_TENANT_SCOPE` |
| `packages/shared/src/gateway/errors.ts` | 错误码枚举与适老化大白话字典 | `GatewayErrorCode`, `GatewayErrorPayload`, `GATEWAY_ERROR_MAP`, `toPlainGatewayError` |
| `packages/shared/src/gateway/presets.ts` | 国内主流 BYOK 服务商预设列表 | `ByokProviderPreset`, `BYOK_PROVIDER_PRESETS` |
| `packages/shared/src/gateway/index.ts` | 统一网关四大 Adapter 与 REST DTO 契约 | `GatewayAuthMode`, `ByokEndpointCredentials`, `ProviderCallContext`, `AsyncMediaJobResult`, `TextAdapter`, `ImageAdapter`, `MusicAdapter`, `VideoAdapter`, `UnifiedProviderGateway` |
| `packages/shared/src/templates/provenance.ts` | 模板资产商用版权溯源类型与校验函数 | `TemplateProvenanceMeta`, `assertCommercialSafeProvenance` |
| `packages/shared/src/templates/starter-seeds.ts` | 3 套 100% 净室原创开箱商业种子模板 | `StarterSeedBundle`, `STARTER_SEED_TEMPLATES` |
| `packages/shared/src/index.ts` | `@lingshu/shared` 统一聚合导出入口 | Re-exports `brand`, `schema`, `gateway`, `templates` |
| `apps/proxy/package.json` | `@lingshu/proxy` 包清单 | `"name": "@lingshu/proxy"` |
| `apps/proxy/tsconfig.json` | 代理服务 TS 配置 | 继承 `../../tsconfig.base.json` |
| `apps/proxy/src/middleware/redactLogger.ts` | 零密钥落盘脱敏日志与请求头提取器 | `redactMiddleware`, `extractByokHeaders` |
| `apps/proxy/src/routes/health.ts` | 存活检测与 BYOK 钥匙可用性极小探针 | `healthRouter` (`GET /api/v1/health`, `POST /api/v1/health/probe`) |
| `apps/proxy/src/routes/chat.ts` | OpenAI 兼容文本生成无状态转发路由 | `chatRouter` (`POST /api/v1/chat`) |
| `apps/proxy/src/routes/image.ts` | 生图无状态转发路由（兼容硅基流动/百炼万相） | `imageRouter` (`POST /api/v1/image`) |
| `apps/proxy/src/routes/music.ts` | 异步音乐生成提交与状态轮询路由（MiniMax 模式） | `musicRouter` (`POST /api/v1/music`, `GET /api/v1/music/:jobId`) |
| `apps/proxy/src/routes/video.ts` | 异步视频分镜提交与状态轮询扩展路由 | `videoRouter` (`POST /api/v1/video`, `GET /api/v1/video/:jobId`) |
| `apps/proxy/src/index.ts` | Hono 服务主入口（绑定 `0.0.0.0:8787` 与 CORS） | `app`, server bootstrap |
| `apps/web/package.json` | `@lingshu/web` 包清单 | `"name": "@lingshu/web"` |
| `apps/web/index.html` | 零闪烁深浅色与省电模式内联初始化脚本 + 双 `theme-color` | HTML entry |
| `apps/web/public/manifest.json` | PWA 安装清单（`灵枢-暖光工坊`） | JSON manifest |
| `apps/web/src/styles/tokens.css` | 晨雾琉璃（Light）/ 曜夜星璃（Dark）+ 实心降级完整令牌 | CSS Custom Properties & Glass utility classes |
| `apps/web/src/theme/ThemeContext.tsx` | 三态主题（跟随系统/浅色/深色）、特大字、高清晰省电模式控制器 | `ThemeProvider`, `useAppAppearance` |
| `apps/web/src/db/dexie.ts` | 带 `tenantId`+`workspaceId` 强制索引的 Dexie 数据库与首启播种 | `LingshuDatabase`, `db`, `ensureSeedTemplatesLoaded`, `scopedQuery` |
| `apps/web/src/db/useDraftRollback.ts` | 通用多版本草稿压栈与一键“回到上一版” Hook | `useDraftRollback` |
| `apps/web/src/prompts/cleanRoomPrompts.ts` | 100% 净室编写的商业口播、海报 JSON、顺口溜与 15s SOP 提示词 | `buildCopywritingPrompt`, `buildSlidesJsonPrompt`, `buildJinglePrompt`, `buildDouyin15sPrompt` |
| `apps/web/src/gateway/client.ts` | 前端 `UnifiedProviderGateway` 实现（含显式 `demo_offline_mock`） | `createBrowserGateway`, `useGatewayContext` |
| `apps/web/src/components/elderly/GlassKit.tsx` | 适老化毛玻璃共享组件集 | `AppShell`, `FloatingGlassNav`, `RuntimeModeBadge`, `GlassCard`, `PrimaryGlassButton`, `VoiceInputCard`, `UndoRollbackBar`, `PlainErrorCard`, `TeleprompterModal` |
| `apps/web/src/pages/*.tsx`（共 8 个页面文件） | `CreateWorkbenchPage.tsx`、`CopywritingPage.tsx`、`MobileSlidesPage.tsx`、`SongwritingPage.tsx`、`DouyinSopPage.tsx`、`StoreProfilePage.tsx`、`WorksHistoryPage.tsx`、`SettingsByokPage.tsx` | 各路由默认页面组件 |
| `apps/web/src/App.tsx` & `apps/web/src/main.tsx` | 路由挂载、首启种子初始化与全局 Provider 装配 | `App` |

### 1.5 全局验收完成定义（Exact Definition of Done Commands）

交付前必须在仓库根目录按顺序执行以下命令且全部返回退出码 `0`：

```bash
pnpm install --frozen-lockfile=false
node scripts/verify-zero-agpl.mjs
pnpm -r typecheck
pnpm -r build
```

## 2. 品牌标识与原生深浅色 + FlClash 灵感极致毛玻璃适老化 UI 系统

### 2.1 官方命名与品牌配置契约（`packages/shared/src/brand.ts`）

```typescript
export interface BrandConfig {
  brandCode: string;
  productNameZh: string;
  shortNameZh: string;
  productNameEn: string;
  sloganZh: string;
  splashSubtitleZh: string;
  alternativeNames: Array<{
    code: string;
    nameZh: string;
    sloganZh: string;
  }>;
}

export const APP_BRAND_CONFIG: BrandConfig = {
  brandCode: "lingshu",
  productNameZh: "灵枢-暖光工坊",
  shortNameZh: "灵枢-暖光工坊",
  productNameEn: "Lingshu WarmLight Studio",
  sloganZh: "动动嘴，好生意传千里 —— 零基础也能拍出抖音好广告",
  splashSubtitleZh: "说话就能写文案 · 做海报 · 配顺口溜 · 教您拍抖音",
  alternativeNames: [
    {
      code: "paihaodian",
      nameZh: "拍好店",
      sloganZh: "拍好自家店，街坊看得见 —— 说话就能做抖音宣传"
    },
    {
      code: "goodbiz",
      nameZh: "好生意工坊",
      sloganZh: "会说话就会做宣传 —— 咱店老板自己的抖音小帮手"
    }
  ]
};
```

### 2.2 FlClash 视觉特征净室解构与适老化融合原则

本界面系统提取现代桌面/移动端精致工具（以 `FlClash` 的仪表盘悬浮玻璃质感为美学启发，**零源码复制**）的六大视觉特征，并与**中老年高可读性护栏**深度融合：

1. **高不透明度磨砂琉璃层（High-Alpha Frosted Glass Cards）**：拒绝普通毛玻璃 `0.2–0.4` 低透明度导致的背景花斑透字问题；所有承载正文的玻璃卡片采用 `0.84–0.94` 高不透明度叠层 + `20px` 饱和模糊（`backdrop-filter: blur(20px) saturate(160%)`），既有温润通透的边缘折射感，又保证卡片内部文字拥有 **>= 4.5:1（主文字 > 13:1）** 的印刷级对比度。
2. **1px 镜面高光双描边（1px Specular Hairline Border）**：每张悬浮卡片通过 `border: 1px solid var(--border-glass-specular)` 搭配顶部内发光 `box-shadow: var(--shadow-glass-inset), var(--shadow-glass-float)`，在深浅双模式下均呈现精致的玻璃切边层次。
3. **柔和静态弥散光球底幕（Calm Ambient Mesh Background）**：背景采用低频柔和的暖琥珀与淡霞光径向渐变，不设高频闪烁动画，绝不干扰长辈视线。
4. **悬浮胶囊底部导航栏（Floating Glass Pill Dock）**：距离屏幕底部安全区悬浮 `12px` 的圆角毛玻璃胶囊底座（高度 `72px`），选中项带暖光胶囊高亮底块与粗体大字。
5. **弹性触觉按压反馈（Tactile Spring Press）**：所有按钮点击具备 `transform: scale(0.98)` 瞬时按压反馈与高对比焦点环，让长辈明确感知“点中了”。
6. **三重实心高清晰退路（Solid Fallback Guardrails）**：针对不支持 `backdrop-filter` 的旧内核、开启系统“减少透明度”的用户，以及在设置页开启 **「高清晰省电模式」** 的老旧千元安卓机，一键退化为 100% 实心高对比卡片，零卡顿掉帧。

### 2.3 完整双模式 CSS 自定义属性与护栏代码（`apps/web/src/styles/tokens.css`）

Coding Agent 必须将以下完整令牌原样实装至 `apps/web/src/styles/tokens.css`：

```css
:root,
[data-theme="light"] {
  color-scheme: light;

  /* 浅色模式：晨雾琉璃（Morning Mist Glass） */
  --bg-canvas: #FAF6F0;
  --bg-ambient-mesh:
    radial-gradient(circle at 12% 8%, rgba(251, 146, 60, 0.20) 0%, rgba(251, 146, 60, 0) 48%),
    radial-gradient(circle at 88% 18%, rgba(244, 114, 182, 0.12) 0%, rgba(244, 114, 182, 0) 45%),
    radial-gradient(circle at 50% 92%, rgba(56, 189, 248, 0.10) 0%, rgba(56, 189, 248, 0) 50%),
    #FAF6F0;

  /* 三级毛玻璃表面（高不透明度确保正文对比度 >= 4.5:1，主文字达 14.8:1） */
  --surface-glass-1: rgba(255, 253, 250, 0.85);
  --surface-glass-2: rgba(255, 248, 238, 0.90);
  --surface-glass-elevated: rgba(255, 255, 255, 0.95);
  --surface-solid-fallback: #FFFFFF;
  --surface-solid-subtle: #FFF4E6;

  /* 模糊与镜面描边阴影 */
  --backdrop-blur-card: blur(20px) saturate(165%);
  --backdrop-blur-nav: blur(28px) saturate(180%);
  --border-glass-specular: rgba(255, 255, 255, 0.85);
  --border-glass-outer: rgba(120, 90, 65, 0.16);
  --shadow-glass-inset: inset 0 1px 0 0 rgba(255, 255, 255, 0.92);
  --shadow-glass-float: 0 10px 28px -6px rgba(95, 67, 44, 0.10), 0 2px 6px -1px rgba(95, 67, 44, 0.06);

  /* 文字与语义动作令牌（全部通过 WCAG AA+/AAA 对比度校验） */
  --text-primary: #17171A;          /* 对比度 > 14.5:1 */
  --text-secondary: #3A3A44;        /* 对比度 > 8.8:1 */
  --text-muted: #555562;            /* 对比度 >= 5.7:1（严禁低于 4.5:1） */

  --accent-primary: #C2410C;        /* 暖光朱砂橙，配白字对比度 5.18:1 (AA+) */
  --accent-primary-active: #9A3412;
  --accent-on-primary: #FFFFFF;
  --accent-soft-bg: rgba(234, 88, 12, 0.12);

  --status-success: #15803D;
  --status-warning: #B45309;
  --status-danger: #B91C1C;
  --undo-bg: rgba(254, 243, 199, 0.95);
  --undo-text: #92400E;
  --undo-border: rgba(217, 119, 6, 0.40);

  /* 适老化字号与触控尺寸基准 */
  --font-scale: 1;
  --font-sans: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  --fs-h1: calc(1.75rem * var(--font-scale));     /* 28px */
  --fs-h2: calc(1.375rem * var(--font-scale));    /* 22px */
  --fs-body: calc(1.1875rem * var(--font-scale)); /* 19px（严格 >= 18px） */
  --fs-btn: calc(1.1875rem * var(--font-scale));  /* 19px 粗体 */
  --fs-label: calc(1.125rem * var(--font-scale)); /* 18px */
  --lh-reading: 1.65;

  --tap-min: 48px;                  /* 最小触控热区 48x48px */
  --tap-primary-btn: 56px;          /* 主按钮高度 >= 52px (实取 56px) */
  --radius-glass-card: 20px;
  --radius-glass-pill: 9999px;
  --radius-glass-btn: 14px;
}

/* 深色模式：曜夜星璃（Obsidian Starlight Glass） */
[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas: #0E1015;
  --bg-ambient-mesh:
    radial-gradient(circle at 15% 10%, rgba(249, 115, 22, 0.16) 0%, rgba(249, 115, 22, 0) 48%),
    radial-gradient(circle at 85% 16%, rgba(139, 92, 246, 0.14) 0%, rgba(139, 92, 246, 0) 46%),
    radial-gradient(circle at 50% 90%, rgba(14, 165, 233, 0.11) 0%, rgba(14, 165, 233, 0) 50%),
    #0E1015;

  --surface-glass-1: rgba(24, 27, 36, 0.86);
  --surface-glass-2: rgba(31, 35, 47, 0.90);
  --surface-glass-elevated: rgba(38, 43, 58, 0.95);
  --surface-solid-fallback: #181B24;
  --surface-solid-subtle: #232734;

  --border-glass-specular: rgba(255, 255, 255, 0.14);
  --border-glass-outer: rgba(255, 255, 255, 0.09);
  --shadow-glass-inset: inset 0 1px 0 0 rgba(255, 255, 255, 0.15);
  --shadow-glass-float: 0 14px 34px -8px rgba(0, 0, 0, 0.62), 0 2px 8px -2px rgba(0, 0, 0, 0.45);

  --text-primary: #F5F5F7;          /* 对比度 > 13.8:1 */
  --text-secondary: #D4D8E2;        /* 对比度 > 9.4:1 */
  --text-muted: #A3ACBD;            /* 对比度 >= 5.5:1（严格 >= 4.5:1） */

  --accent-primary: #FB923C;        /* 曜夜暖琥珀橙，配深墨字对比度 8.27:1 (AAA) */
  --accent-primary-active: #F97316;
  --accent-on-primary: #111318;
  --accent-soft-bg: rgba(251, 146, 60, 0.16);

  --status-success: #4ADE80;
  --status-warning: #FBBF24;
  --status-danger: #F87171;
  --undo-bg: rgba(69, 44, 14, 0.92);
  --undo-text: #FDE68A;
  --undo-border: rgba(251, 191, 36, 0.42);
}

/* 特大字号开关 */
[data-font-mode="extra-large"] {
  --font-scale: 1.15;
}

/* 标准毛玻璃卡片基类 */
.ls-glass-card {
  background: var(--surface-glass-1);
  backdrop-filter: var(--backdrop-blur-card);
  -webkit-backdrop-filter: var(--backdrop-blur-card);
  border: 1px solid var(--border-glass-outer);
  box-shadow: var(--shadow-glass-inset), var(--shadow-glass-float);
  border-radius: var(--radius-glass-card);
}

.ls-glass-nav-pill {
  background: var(--surface-glass-elevated);
  backdrop-filter: var(--backdrop-blur-nav);
  -webkit-backdrop-filter: var(--backdrop-blur-nav);
  border: 1px solid var(--border-glass-specular);
  box-shadow: var(--shadow-glass-inset), var(--shadow-glass-float);
  border-radius: var(--radius-glass-pill);
}

/* 护栏 1：浏览器不支持 backdrop-filter 时自动切换实心高对比表面 */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .ls-glass-card,
  .ls-glass-nav-pill {
    background: var(--surface-solid-fallback);
  }
}

/* 护栏 2：系统开启“减少透明度”无障碍偏好时自动实心化 */
@media (prefers-reduced-transparency: reduce) {
  .ls-glass-card,
  .ls-glass-nav-pill {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: var(--surface-solid-fallback);
  }
  body {
    background: var(--bg-canvas) !important;
  }
}

/* 护栏 3：设置页手动开启「高清晰省电模式」（老旧安卓机零 GPU 模糊开销） */
[data-clarity-mode="solid"] .ls-glass-card,
[data-clarity-mode="solid"] .ls-glass-nav-pill {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  background: var(--surface-solid-fallback) !important;
}
[data-clarity-mode="solid"] body {
  background: var(--bg-canvas) !important;
}
```

### 2.4 原生零闪烁系统主题初始化脚本（`apps/web/index.html`）

必须在 `<head>` 内同步执行主题与省电模式水合，杜绝深色系统下首屏白光刺眼（FOUC），并动态同步移动端状态栏 `theme-color`：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" id="ls-theme-color-light" media="(prefers-color-scheme: light)" content="#FAF6F0" />
    <meta name="theme-color" id="ls-theme-color-dark" media="(prefers-color-scheme: dark)" content="#0E1015" />
    <link rel="manifest" href="/manifest.json" />
    <title>灵枢-暖光工坊</title>
    <script>
      (function () {
        try {
          var savedTheme = localStorage.getItem("lingshu_theme_mode") || "system";
          var savedClarity = localStorage.getItem("lingshu_clarity_mode") || "glass";
          var savedFont = localStorage.getItem("lingshu_font_mode") || "normal";
          var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
          var resolved = savedTheme === "system" ? (prefersDark ? "dark" : "light") : savedTheme;
          var root = document.documentElement;
          root.setAttribute("data-theme", resolved);
          root.setAttribute("data-theme-pref", savedTheme);
          root.setAttribute("data-clarity-mode", savedClarity);
          root.setAttribute("data-font-mode", savedFont);
          var metaColor = resolved === "dark" ? "#0E1015" : "#FAF6F0";
          var lightMeta = document.getElementById("ls-theme-color-light");
          var darkMeta = document.getElementById("ls-theme-color-dark");
          if (savedTheme !== "system") {
            if (lightMeta) lightMeta.setAttribute("content", metaColor);
            if (darkMeta) darkMeta.setAttribute("content", metaColor);
          }
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### 2.5 PWA `manifest.json` 规范（`apps/web/public/manifest.json`）

```json
{
  "id": "/?app=lingshu&source=pwa",
  "name": "灵枢-暖光工坊 - 零基础抖音与商业宣传工作台",
  "short_name": "灵枢-暖光工坊",
  "description": "灵枢-暖光工坊（lingshu）：动动嘴，好生意传千里。专为零基础店主与长辈打造的商业文案、手机海报PPT、顺口溜配乐与15秒抖音跟拍工作台。",
  "lang": "zh-CN",
  "start_url": "/create?utm_source=pwa",
  "scope": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#FAF6F0",
  "theme_color": "#C2410C",
  "categories": ["business", "productivity", "photo"],
  "icons": [
    { "src": "/icons/lingshu-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/lingshu-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/lingshu-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

## 3. 完整信息架构与逐页交互文案规格

### 3.1 顶部毛玻璃品牌状态栏与底部悬浮胶囊四导航

- **顶部状态栏（`AppShell` Header）**：左侧为暖光灯笼小图标 + **`灵枢-暖光工坊`** 粗体标题；右侧常驻 **`RuntimeModeBadge`**：
  - 已配置有效 BYOK 钥匙且未开离线开关：绿色玻璃胶囊 `实时 AI 生成`
  - 未配置钥匙或主动开启离线体验：琥珀色玻璃胶囊 `演示体验模式（示例数据）`（点击直跳 `/settings`）
- **底部悬浮毛玻璃胶囊导航栏（`FloatingGlassNav` — 固定 4 大 Tab，高度 `72px`，每项触控区 `>= 64×52px`）**：
  1. **创作**（`/create`）：一站式工作台与四大工具入口
  2. **作品**（`/works`）：历史保存的全部文案、海报图片、顺口溜与跟拍脚本
  3. **店铺**（`/store`）：我家店铺记忆卡（填一次自动带上）
  4. **设置**（`/settings`）：通行钥匙扫码/粘贴、外观深浅色三态切换、高清晰省电模式、特大字号

### 3.2 八大路由页面交互流、按钮文案与空状态规格

1. **创作工作台（`/create`）**：
   - 标题：`今天想宣传店里的什么好东西？`
   - 店铺记忆胶囊：已填显示 `已带上【老张社区鲜肉铺】招牌信息（点此修改）`；未填显示 `点此填一次自家店名，以后写词自动带上`。
   - 大字多行输入框占位符：`直接打字，或者点下面大按钮说话。比如：店里今天新到了烟台树熟大樱桃，买三斤送一斤，帮我做一套发抖音的宣传词和海报！`
   - 语音大按钮（高 `56px`）：`按住说话，动动嘴就能写`（不支持 `SpeechRecognition` 时温和提示使用手机键盘自带小话筒，不报错）。
   - 3 个一键试玩种子气泡：`鲜肉熟食店周末特价` / `果园大樱桃现摘直发` / `社区养生茶铺新品宣传`。
   - 主按钮（高 `60px`）：`一键帮我生成全套宣传作品` -> `Promise.allSettled` 并行展示 **抖音口播宣传词**、**9:16 竖屏封面海报**（无生图 Key 时自动渲染高对比渐变排版海报卡）、**商品氛围配图**、**6 格傻瓜跟拍分镜卡**，每卡支持独立重试与一键存入作品库。
   - 2×2 专项工具琉璃入口卡：`写宣传词`（`/create/copywriting`）、`做手机海报 PPT`（`/create/slides`）、`编顺口溜配乐`（`/create/songwriting`）、`15 秒拍抖音指导`（`/create/douyin-sop`）。
2. **写宣传词（`/create/copywriting`）**：
   - 4 大净室口语文风选择：`门店促销吆喝`、`抖音真人口播`、`微信群接龙团购`、`良心手艺故事`。
   - 顶部常驻 `UndoRollbackBar`（版本号 >= 2 时显示）：`刚才那版更好？` + `回到上一版（当前第 N 版）`。
   - 快捷改稿胶囊：`改得更喜庆热闹` / `改短一点更好念` / `把优惠再突出点`。
   - 底部双大按钮：`大声读给我听`（`0.9x` 慢速 TTS）+ `复制全文去发抖音/微信`。
3. **做手机海报 PPT（`/create/slides`）**：
   - 比例切换：`抖音竖屏海报 (9:16)` | `电视/横屏展示 (16:9)`；4 套高对比商业主题：`喜庆开门红`、`诚信金字招牌`、`生态鲜果绿`、`温暖烟火橙`。
   - CSS Scroll-Snap 左右滑动预览（默认 4–5 页），点击任意文字弹出大字修改框（带 `回到上一版`）。
   - 纯浏览器端 `modern-screenshot` 导出 `1080×1920` / `1920×1080` PNG：`保存当前这页图片` + `一键导出全部海报卡（直接发抖音图文）`。
4. **编顺口溜配乐（`/create/songwriting`）**：
   - 3 大曲风：`喜庆锣鼓热闹风`、`亲切民谣故事风`、`轻快洗脑抖音风`。
   - 第一步：`先帮我编一段押韵顺口溜`；第二步：若已配音乐 Key 显示 `帮我配成真歌（大约等半分钟）`（3 秒轮询进度并支持播放下载）；若未配音乐 Key **零红字报错**，自动渲染暖色降级卡：`点我按节奏大声念一遍`（本地 TTS）+ `复制歌词和曲风口令`。
5. **15 秒拍抖音指导（`/create/douyin-sop`）**：
   - 轻量化 `commerce-ugc-15s-ad` 三段式行动卡：`第 1 步：黄金前 3 秒（留住人）`、`第 2 步：中间 4–11 秒（秀真本事）`、`第 3 步：最后 12–15 秒（喊大家到店）`，每步清晰拆分 `【镜头怎么拍】` 与 `【嘴里念什么】`。
   - 底部超大按钮：`打开大字提词器边看边拍` -> 启动纯黑底（`#000000`）+ 明黄字（`#FFD43B`，`38px`）全屏可调速滚动提词器。
6. **店铺记忆卡（`/store`）**：5 大字段（店名招牌、主营好物、拿手卖点、近期优惠、门店地址/联系方式）+ `自动带上我家店信息` 开关 + `保存我家店铺信息` 大按钮。
7. **我的作品（`/works`）**：按 `全部作品 / 宣传词 / 海报PPT / 顺口溜音乐 / 拍抖音步骤` 过滤回看、继续编辑或重新导出；空状态引导跳回 `/create`。
8. **设置页（`/settings`）**：
   - **外观与适老化显示卡**：
     - 主题三态分段大开关：**`跟随系统`**（默认） | **`浅色模式（晨雾琉璃）`** | **`深色模式（曜夜星璃）`**（持久化至 `localStorage["lingshu_theme_mode"]`）
     - 字号开关：**`标准大字（19px）`** | **`特大号字（22px）`**（持久化至 `localStorage["lingshu_font_mode"]`）
     - 老旧手机流畅开关：**`高清晰省电模式（关闭背景模糊，更省电更顺滑）`**（持久化至 `localStorage["lingshu_clarity_mode"]`）
   - **通行钥匙（BYOK）与演示模式卡**：
     - `#preset=<base64url>` 扫码自动导入并立刻清空 URL Hash；`粘贴助老配置口令一键填好`；显式 `开启离线演示体验模式` 开关。
     - 服务商预设下拉 + 单框粘贴 API Key + 掩码脱敏回显（`sk-****...9a3f`）+ `点我测试钥匙能不能用` 连通性探针。
   - **开源合规声明入口**：弹窗完整展示 `THIRD_PARTY_NOTICES.md`。

## 4. 核心技术契约（Schema、网关、REST 代理与种子模板）

### 4.1 多租户数据模型（`packages/shared/src/schema/index.ts`）

```typescript
export interface TenantScope {
  tenantId: string;       // 默认固定值: "tenant_lingshu_local"
  workspaceId: string;    // 默认固定值: "ws_shopkeeper_default"
}

export const DEFAULT_TENANT_SCOPE: TenantScope = {
  tenantId: "tenant_lingshu_local",
  workspaceId: "ws_shopkeeper_default"
};

export interface StoreProfileRecord extends TenantScope {
  storeProfileId: string;
  storeName: string;
  businessCategory: string;
  sellingPoints: string[];
  promoOfferText: string;
  addressAndContact: string;
  autoInjectToPrompts: boolean;
  updatedAt: string;
  schemaVersion: 1;
}

export type WorkbenchModuleKind =
  | "workbench_bundle"
  | "copywriting"
  | "mobile_slides"
  | "songwriting"
  | "douyin_15s_sop";

export interface ProjectRecord extends TenantScope {
  projectId: string;
  storeProfileId?: string;
  moduleKind: WorkbenchModuleKind;
  titleZh: string;
  rawUserIdea: string;
  activeDraftVersionId: string;
  isDemoSample: boolean;  // 反幻觉字段：显式区分离线示例与真实 AI 产出
  createdAt: string;
  updatedAt: string;
  schemaVersion: 1;
}

export interface SlidePageItem {
  pageIndex: number;
  layoutKind: "cover" | "bullets" | "story_quote" | "promo_price" | "contact_cta";
  headline: string;
  bodyLines: string[];
  highlightBadge?: string;
}

export interface SlideDeckPayload {
  aspectRatio: "9:16" | "16:9";
  themeId: "festive_red" | "gold_trust" | "fresh_green" | "warm_orange";
  slides: SlidePageItem[];
}

export interface DouyinStoryboardFrame {
  frameIndex: number;
  timeRangeLabel: string;
  whatToShootZh: string;
  whatToSayZh: string;
  visualPrompt?: string;
  previewAssetId?: string;
}

export interface DraftVersionRecord<TPayload = unknown> extends TenantScope {
  draftVersionId: string;
  projectId: string;
  versionNumber: number;
  changeReasonZh: string;
  isDemoSample: boolean;
  payload: TPayload;
  createdAt: string;
  schemaVersion: 1;
}

export interface GeneratedAssetRecord extends TenantScope {
  assetId: string;
  projectId: string;
  draftVersionId: string;
  assetKind: "cover_image" | "scene_image" | "slide_png_card" | "music_audio" | "video_clip";
  mimeType: "image/png" | "image/jpeg" | "audio/mpeg" | "video/mp4";
  dataUrlOrRemoteUrl: string;
  isDemoSample: boolean;
  width?: number;
  height?: number;
  durationSec?: number;
  providerId: string;
  createdAt: string;
  schemaVersion: 1;
}
```

### 4.2 统一模型网关与无状态 CORS Proxy REST 契约

- **四大 Adapter 接口（`packages/shared/src/gateway/index.ts`）**：`TextAdapter`（`generateText`）、`ImageAdapter`（`generateImage`）、`MusicAdapter`（`submitMusic` / `pollMusic`）、`VideoAdapter`（`submitVideo` / `pollVideo`），聚合为 `UnifiedProviderGateway`，调用上下文携带 `authMode: "byok_local" | "managed_cloud" | "demo_offline_mock"`，每个返回结果强制附带 `isDemoSample: boolean`。
- **五大代理 REST 端点（`@lingshu/proxy`，默认 `http://localhost:8787`）**：
  - `GET /api/v1/health` & `POST /api/v1/health/probe`（使用 `max_tokens: 4` 验证上游 BYOK 连通性）
  - `POST /api/v1/chat`（透传 `X-BYOK-Provider`、`X-BYOK-Base-Url`、`X-BYOK-Api-Key` 至上游 OpenAI 兼容 `/chat/completions`，超时 `45s`）
  - `POST /api/v1/image`（兼容硅基流动 OpenAI `/images/generations` 与阿里云百炼通义万相 `text2image` 协议转换）
  - `POST /api/v1/music` & `GET /api/v1/music/:jobId`（对接 MiniMax Music 音频生成与异步任务状态查询）
  - `POST /api/v1/video` & `GET /api/v1/video/:jobId`（预埋异步动态分镜任务转发，未配 Key 时返回结构化 `VIDEO_KEY_NOT_SET` 供前端优雅回退至静态分镜卡）
- **大白话错误映射枚举（`GatewayErrorCode`）**：`AUTH_KEY_MISSING`、`AUTH_INVALID_KEY`、`QUOTA_EXHAUSTED`、`RATE_LIMITED`、`UPSTREAM_TIMEOUT`、`CONTENT_FILTERED`、`MUSIC_KEY_NOT_SET`、`NETWORK_OFFLINE`（文案与修复按钮保持 v1.2 定义不变）。
- **预置 BYOK 服务商常量（`BYOK_PROVIDER_PRESETS`）**：内置 `deepseek_openai`（`https://api.deepseek.com/v1`, `deepseek-chat`）、`qwen_dashscope_text`（`https://dashscope.aliyuncs.com/compatible-mode/v1`, `qwen-plus`）、`qwen_wanx_image`（`wanx2.1-t2i-turbo`）、`doubao_ark_text`（`https://ark.cn-beijing.volces.com/api/v3`）、`siliconflow_image`（`https://api.siliconflow.cn/v1`, `Kwai-Kolors/Kolors`）、`minimax_music`（`https://api.minimax.chat/v1/music_generation`, `music-01`）、`custom_openai_compat`，所有 `apiKey` 初始恒为 `""`。
- **3 套 100% 净室原创开箱种子模板（`STARTER_SEED_TEMPLATES`）**：完整保留 v1.2 定义的 `tpl_fresh_meat_promo_01`（老张社区鲜肉铺周末特惠）、`tpl_agri_cherry_direct_02`（烟台老果农树熟大樱桃现摘直发）、`tpl_tea_wellness_03`（陈姐草本暖茶铺秋冬红枣桂圆暖身饮），每套均包含 `TemplateProvenanceMeta`（`commercialSafe: true`, `authorOrAttribution: "Lingshu WarmLight Studio (lingshu) Clean-Room Original (2026)"`）、`storeSample`、`spokenScriptZh`、4 页 `slides`、`jingleLyricsZh` 与 3 步 `douyin15sSop`。

## 5. 零歧义原子任务执行清单（T00–T29 / Zero-Ambiguity Atomic Tasks）

Coding Agent 必须严格按依赖拓扑顺序逐项执行，每完成一个 Task 必须勾选其可量化验收标准后再进入下一项。

### Phase 0：Monorepo 脚手架、零 AGPL/GPL 门禁与合规文件（T00–T03）

- **T00｜初始化 Monorepo 工作区与 TypeScript 严格基线**
  - **Exact File Path(s)**：`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`
  - **Contract**：定义 `apps/*` 与 `packages/*` 工作区；开启 `strict: true`、`noUnusedLocals: true`、`moduleResolution: "bundler"`；配置根脚本 `dev`、`build`、`typecheck`、`verify:license`。
  - **Blocked by**：无
  - **Acceptance Criteria**：
    - [ ] `pnpm install` 正常解析 `@lingshu/shared`、`@lingshu/proxy`、`@lingshu/web` 三个子包，无幽灵目录。
- **T01｜实装零 AGPL/GPL 与反幻觉静态扫描门禁脚本**
  - **Exact File Path(s)**：`scripts/verify-zero-agpl.mjs`
  - **Contract**：扫描全仓所有 `package.json`、`pnpm-lock.yaml` 及 `apps/`、`packages/` 源码（见第 7.1 节完整脚本），发现 `AGPL`、`GPL-3.0`、`dsh-guizang-design`、`playwright`、`puppeteer`、`ffmpeg`、`electron`、`reactflow` 或硬编码 `sk-[a-zA-Z0-9]{16,}` 立即返回退出码 `1`。
  - **Blocked by**：`T00`
  - **Acceptance Criteria**：
    - [ ] 执行 `node scripts/verify-zero-agpl.mjs` 输出 `[PASS] Zero-AGPL & Anti-Hallucination Audit Passed` 且退出码为 `0`。
- **T02｜落盘商用第三方开源归属与 FlClash 仅视觉灵感隔离声明**
  - **Exact File Path(s)**：`THIRD_PARTY_NOTICES.md`
  - **Contract**：原样写入本规格书第 6 节全文（包含 MIT `dsh-media-desk`、MIT `dsh-cuigengji-plugin`、Apache-2.0 `opendesign-tv` 修改说明，以及 `op7418/dsh-guizang-design` AGPL-3.0 与 `FlClash` GPL-3.0 零代码复用声明）。
  - **Blocked by**：`T00`
  - **Acceptance Criteria**：
    - [ ] `/THIRD_PARTY_NOTICES.md` 存在且非空，包含上述全部 5 个仓库的明确合规条款。
- **T03｜创建 `@lingshu/shared` 包骨架与官方品牌配置**
  - **Exact File Path(s)**：`packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/brand.ts`
  - **Contract**：导出 `BrandConfig` 与 `APP_BRAND_CONFIG`（`productNameZh: "灵枢-暖光工坊"`, `brandCode: "lingshu"` 及 2 个备选名称）。
  - **Blocked by**：`T00`
  - **Acceptance Criteria**：
    - [ ] `pnpm --filter @lingshu/shared typecheck` 零错误通过。

### Phase 1：原生深浅色 + FlClash 灵感毛玻璃 UI 组件库与应用外壳（T04–T08）

- **T04｜实装零闪烁双模式 HTML 入口与双模式毛玻璃 CSS 设计令牌**
  - **Exact File Path(s)**：`apps/web/index.html`, `apps/web/src/styles/tokens.css`, `apps/web/tailwind.config.js`
  - **Contract**：写入第 2.3 节完整 CSS 变量（浅色晨雾琉璃 + 深色曜夜星璃 + `@supports not` / `prefers-reduced-transparency` / `[data-clarity-mode="solid"]` 三重实心退路）与第 2.4 节 `<head>` 同步主题初始化脚本。
  - **Blocked by**：`T03`
  - **Acceptance Criteria**：
    - [ ] 在浏览器开启系统深色模式刷新页面时零白屏闪烁；`--fs-body >= 18px`，所有正文卡片对比度实测 `>= 4.5:1`，关闭 `backdrop-filter` 或设置 `data-clarity-mode="solid"` 时自动变为实心高对比背景。
- **T05｜实现三态主题、字号放大与高清晰省电模式控制器**
  - **Exact File Path(s)**：`apps/web/src/theme/ThemeContext.tsx`
  - **Contract**：导出 `ThemeProvider` 与 `useAppAppearance()`，管理 `themePref: "system" | "light" | "dark"`、`resolvedTheme: "light" | "dark"`、`fontMode: "normal" | "extra-large"`、`clarityMode: "glass" | "solid"`；监听 `matchMedia("(prefers-color-scheme: dark)")` 实时切换并同步更新 `<meta name="theme-color">` 与 `localStorage`。
  - **Blocked by**：`T04`
  - **Acceptance Criteria**：
    - [ ] 当处于“跟随系统”时，切换操作系统深浅色，页面与顶栏颜色毫秒级无刷新同步响应；手动切为浅色/深色后刷新保持持久化。
- **T06｜构建显式运行模式徽标与 FlClash 风格悬浮胶囊底部导航外壳**
  - **Exact File Path(s)**：`apps/web/src/components/elderly/GlassKit.tsx`（`AppShell`, `FloatingGlassNav`, `RuntimeModeBadge` 部分）
  - **Contract**：顶部渲染 `灵枢-暖光工坊` 与诚实的 `RuntimeModeBadge`（严格区分 `实时 AI 生成` 与 `演示体验模式（示例数据）`）；底部渲染悬浮 `12px` 的 4-Tab 毛玻璃胶囊栏（`创作 / 作品 / 店铺 / 设置`），每项热区 `>= 64×52px`。
  - **Blocked by**：`T05`
  - **Acceptance Criteria**：
    - [ ] 375px 窄屏下底部 4 个图标+中文标签完整显示无挤压，底部留足 `env(safe-area-inset-bottom)` 间距不遮挡正文。
- **T07｜构建适老化毛玻璃交互原子组件集**
  - **Exact File Path(s)**：`apps/web/src/components/elderly/GlassKit.tsx`（`GlassCard`, `PrimaryGlassButton`, `VoiceInputCard`, `UndoRollbackBar`, `PlainErrorCard` 部分）
  - **Contract**：主按钮高度 `>= 56px` 且带 `active:scale-[0.98]` 触感反馈；`VoiceInputCard` 封装 Web Speech API 中文语音识别及不支持时的键盘小话筒温和引导；`UndoRollbackBar` 展示版本号与一键回退；`PlainErrorCard` 接收 `GatewayErrorPayload` 渲染大白话解释与修复动作按钮。
  - **Blocked by**：`T06`
  - **Acceptance Criteria**：
    - [ ] 所有可点击控件 DOM 实测几何尺寸 `>= 48×48px`，主行动按钮高度 `>= 52px`，无纯图标无文字按钮。
- **T08｜构建全屏黑底明黄大字提词器模态框**
  - **Exact File Path(s)**：`apps/web/src/components/elderly/GlassKit.tsx`（`TeleprompterModal` 部分）
  - **Contract**：不受深浅毛玻璃主题影响，强制采用纯黑底 `#000000` + 明黄粗体字 `#FFD43B`（默认 `38px`，可一键切 `46px`），支持慢/中两档自动平滑滚动与随时暂停退出。
  - **Blocked by**：`T07`
  - **Acceptance Criteria**：
    - [ ] 打开提词器后对比度 `> 14:1`，支持长台词自动滚动到底部停住，底部三颗控制键高度均 `>= 56px`。

### Phase 2：多租户数据 Schema、IndexedDB 存储与一键回退引擎（T09–T12）

- **T09｜实装多租户 TypeScript 接口与 Zod 校验器**
  - **Exact File Path(s)**：`packages/shared/src/schema/index.ts`, `packages/shared/src/index.ts`
  - **Contract**：完整导出第 4.1 节定义的 `TenantScope`、`StoreProfileRecord`、`ProjectRecord`、`DraftVersionRecord`、`GeneratedAssetRecord`、`SlideDeckPayload`、`DouyinStoryboardFrame`（含 `isDemoSample: boolean` 反幻觉标记）。
  - **Blocked by**：`T03`
  - **Acceptance Criteria**：
    - [ ] 所有持久化类型均强制包含 `tenantId`、`workspaceId`、`schemaVersion: 1`。
- **T10｜实装商用模板溯源校验与 3 套净室原创种子模板**
  - **Exact File Path(s)**：`packages/shared/src/templates/provenance.ts`, `packages/shared/src/templates/starter-seeds.ts`
  - **Contract**：实现 `assertCommercialSafeProvenance()`（若 `commercialSafe !== true` 或协议不在白名单则抛错），完整写入老张鲜肉铺、老王烟台樱桃园、陈姐草本暖茶铺 3 套原创模板数据。
  - **Blocked by**：`T09`
  - **Acceptance Criteria**：
    - [ ] 3 套种子模板全部通过 `assertCommercialSafeProvenance` 校验，零占位省略号。
- **T11｜实装 Dexie 多租户数据库与首次启动自动播种器**
  - **Exact File Path(s)**：`apps/web/src/db/dexie.ts`
  - **Contract**：创建 `lingshu_db`（表：`storeProfiles`, `projects`, `draftVersions`, `assets`），全部建立 `[tenantId+workspaceId]` 复合索引；提供 `scopedQuery(scope)` 禁止裸表无租户查询；实现 `ensureSeedTemplatesLoaded()` 在空库首次启动时幂等写入 3 套示例项目（标记 `isDemoSample: true`）。
  - **Blocked by**：`T10`
  - **Acceptance Criteria**：
    - [ ] 清空浏览器存储首次打开时，`lingshu_db` 自动生成 3 条带 `tenant_lingshu_local` 作用域的种子作品，刷新页面不重复插入。
- **T12｜实装多版本草稿快照与一键“回到上一版”引擎**
  - **Exact File Path(s)**：`apps/web/src/db/useDraftRollback.ts`
  - **Contract**：导出 `useDraftRollback<TPayload>(projectId)`，每次 AI 生成或用户改稿时自动递增 `versionNumber` 写入 `draftVersions` 并更新 `ProjectRecord.activeDraftVersionId`；调用 `rollbackToPrevious()` 立即切回 `versionNumber - 1` 版本。
  - **Blocked by**：`T11`
  - **Acceptance Criteria**：
    - [ ] 连续修改 3 次文案后点击 2 次“回到上一版”，正文精确恢复至第 1 版初稿，零确认弹窗阻断。

### Phase 3：轻量无状态 CORS 代理与统一 BYOK 模型网关（T13–T17）

- **T13｜实装网关四大 Adapter 契约、BYOK 预设表与大白话错误映射表**
  - **Exact File Path(s)**：`packages/shared/src/gateway/errors.ts`, `packages/shared/src/gateway/presets.ts`, `packages/shared/src/gateway/index.ts`
  - **Contract**：导出 `UnifiedProviderGateway`、7 组 `BYOK_PROVIDER_PRESETS`（`apiKey: ""`）及 `toPlainGatewayError(status, rawBody)` 转换函数。
  - **Blocked by**：`T09`
  - **Acceptance Criteria**：
    - [ ] `401`、`403`、`429`、`504`、余额不足及敏感词错误均能稳定映射为对应的中文大白话提示与操作按钮文案。
- **T14｜搭建 `@lingshu/proxy` 无状态 Hono 服务与零密钥脱敏中间件**
  - **Exact File Path(s)**：`apps/proxy/package.json`, `apps/proxy/tsconfig.json`, `apps/proxy/src/middleware/redactLogger.ts`, `apps/proxy/src/routes/health.ts`, `apps/proxy/src/index.ts`
  - **Contract**：监听 `8787` 端口，开启本地与同源 PWA CORS；`redactMiddleware` 确保控制台与异常输出绝不打印 `X-BYOK-Api-Key` 或 `Authorization`；实装 `GET /api/v1/health` 与 `POST /api/v1/health/probe`。
  - **Blocked by**：`T13`
  - **Acceptance Criteria**：
    - [ ] 启动代理后 `curl http://localhost:8787/api/v1/health` 返回 `{"ok":true,"service":"lingshu-proxy","version":"2.0.0","statelessByok":true}`；故意传入错误 Key 触发报错时服务端终端日志不含明文 Key。
- **T15｜实装同步文本与图像无状态代理路由**
  - **Exact File Path(s)**：`apps/proxy/src/routes/chat.ts`, `apps/proxy/src/routes/image.ts`
  - **Contract**：`POST /api/v1/chat` 对接 OpenAI 兼容 `/chat/completions`（45 秒 `AbortSignal.timeout`）；`POST /api/v1/image` 支持标准 `/images/generations` 与阿里云通义万相 `text2image` 协议适配。
  - **Blocked by**：`T14`
  - **Acceptance Criteria**：
    - [ ] 缺失 `X-BYOK-Api-Key` 时立即返回 HTTP `401` 与 `{ ok: false, errorCode: "AUTH_KEY_MISSING", messagePlainZh: "..." }`，绝不崩溃。
- **T16｜实装异步音乐与视频任务提交及轮询代理路由**
  - **Exact File Path(s)**：`apps/proxy/src/routes/music.ts`, `apps/proxy/src/routes/video.ts`
  - **Contract**：参考 Apache-2.0 `opendesign-tv` 异步网关模式，实装 `POST /api/v1/music`、`GET /api/v1/music/:jobId`（对接 MiniMax Music）及 `/api/v1/video` 异步接口，内存仅缓存无密钥的任务状态映射（TTL 30 分钟自动清理）。
  - **Blocked by**：`T14`
  - **Acceptance Criteria**：
    - [ ] 未传音乐 Key 调用 `/api/v1/music` 时返回结构化 `MUSIC_KEY_NOT_SET`，前端据此平滑触发歌词朗读降级。
- **T17｜实装前端 `UnifiedProviderGateway` 客户端与诚实离线演示适配器**
  - **Exact File Path(s)**：`apps/web/src/gateway/client.ts`
  - **Contract**：根据用户设置自动路由至 `byok_local`（调用 `apps/proxy`）或 `demo_offline_mock`（基于用户输入关键词智能匹配并套用店铺记忆卡生成带 `isDemoSample: true` 标记的本地演示结果）；为未来切换 `managed_cloud` 预留 `Bearer` 注入点。
  - **Blocked by**：`T15`, `T16`
  - **Acceptance Criteria**：
    - [ ] 在 `demo_offline_mock` 模式下生成的所有数据 `isDemoSample` 恒为 `true` 且顶部显示琥珀色演示徽标；填入真实 BYOK Key 并关闭离线开关后，顶部徽标立即变为绿色 `实时 AI 生成`。

### Phase 4：五大核心业务模块与店铺记忆卡完整实装（T18–T24）

- **T18｜编写 100% 净室中文商业口语 Prompt 模板库**
  - **Exact File Path(s)**：`apps/web/src/prompts/cleanRoomPrompts.ts`
  - **Contract**：从零独立编写 4 个构造函数：`buildCopywritingPrompt`（4 大体裁，强制短句口语、禁用《广告法》极限词、自动融合 `StoreProfileRecord`）、`buildSlidesJsonPrompt`（输出严格符合 `SlideDeckPayload` Zod 校验的 JSON）、`buildJinglePrompt`（四句/六句押尾韵顺口溜）、`buildDouyin15sPrompt`（输出 3 段或 6 格跟拍动作+台词 JSON）。
  - **Blocked by**：`T09`
  - **Acceptance Criteria**：
    - [ ] 全部 JSON 类 Prompt 均附带 Zod 解析与容错提取器（剥离 Markdown 代码围栏），解析失败时有明确大白话重试提示。
- **T19｜实装店铺记忆卡页面（`/store`）**
  - **Exact File Path(s)**：`apps/web/src/pages/StoreProfilePage.tsx`
  - **Contract**：5 个大字表单项 + `自动带上我家店信息` 开关 + 一键填入示例店铺体验按钮，读写 `lingshu_db.storeProfiles`。
  - **Blocked by**：`T07`, `T11`
  - **Acceptance Criteria**：
    - [ ] 保存店铺信息后刷新页面不丢失，返回 `/create` 顶部胶囊立即显示 `已带上【<店名>】招牌信息`。
- **T20｜实装写宣传词页面（`/create/copywriting`）**
  - **Exact File Path(s)**：`apps/web/src/pages/CopywritingPage.tsx`
  - **Contract**：4 大体裁大按钮切换、顶部 `UndoRollbackBar` 一键“回到上一版”、3 个快捷改稿按钮、`0.9x` 慢速 Web Speech TTS `大声读给我听`、一键复制大字成功反馈。
  - **Blocked by**：`T12`, `T17`, `T18`, `T19`
  - **Acceptance Criteria**：
    - [ ] 生成初稿并点“改得更喜庆热闹”后，顶部出现“回到上一版（当前第 2 版）”，点击可瞬时回退；点击朗读在支持语音合成的浏览器上清晰播报中文。
- **T21｜实装 Muse 风格一站式创作工作台首页（`/create`）**
  - **Exact File Path(s)**：`apps/web/src/pages/CreateWorkbenchPage.tsx`
  - **Contract**：语音/文本大输入卡 + 3 个种子试玩气泡 + `一键帮我生成全套宣传作品` 主按钮（`Promise.allSettled` 并行生成口播文案、9:16 封面图/渐变字卡兜底、商品配图、6 格跟拍分镜卡）+ 单卡独立重生成 + 2×2 专项工具导航宫格。
  - **Blocked by**：`T20`
  - **Acceptance Criteria**：
    - [ ] 即使未配置生图 Key 仅配置了文本 Key，`Promise.allSettled` 也能成功产出文案、6 格分镜及纯 CSS 高对比排版封面卡，绝不因单项无 Key 导致整页失败。
- **T22｜实装 100% 净室手机海报 PPT 页面与纯前端 PNG 导图器（`/create/slides`）**
  - **Exact File Path(s)**：`apps/web/src/pages/MobileSlidesPage.tsx`
  - **Contract**：`9:16` / `16:9` 比例切换、4 套高对比商业主题、CSS Scroll-Snap 滑动预览、点击任意文字大弹窗编辑（接入 `useDraftRollback`）、调用 `modern-screenshot` (`domToPng`) 在浏览器本地导出高清 PNG 海报卡与 `jszip` 批量下载（零 Playwright Chromium）。
  - **Blocked by**：`T12`, `T17`, `T18`
  - **Acceptance Criteria**：
    - [ ] 导出的 PNG 图片分辨率清晰（2x DPR）、中文字体无乱码裁切，深色系统模式下海报自身主题配色保持稳定不被反向污染。
- **T23｜实装编顺口溜与异步配乐页面（`/create/songwriting`）**
  - **Exact File Path(s)**：`apps/web/src/pages/SongwritingPage.tsx`
  - **Contract**：3 大热闹曲风选择 -> 生成押韵顺口溜（支持回退改词）-> 若有音乐 Key 则异步调用 `gateway.music.submitMusic` + 3 秒 `pollMusic` 轮询并渲染大字音频播放器与下载键；若无音乐 Key 则**零报错**渲染暖色 TTS 节拍朗读 + 一键复制歌词曲风口令降级卡。
  - **Blocked by**：`T12`, `T17`, `T18`
  - **Acceptance Criteria**：
    - [ ] 在未填 MiniMax Key 状态下点击写歌，全流程无任何红色异常弹窗，顺口溜生成、节拍试读与复制口令 100% 可用。
- **T24｜实装 15 秒商业广告抖音跟拍 SOP 与大字提词器联动（`/create/douyin-sop`）**
  - **Exact File Path(s)**：`apps/web/src/pages/DouyinSopPage.tsx`
  - **Contract**：生成黄金前 3 秒、中间 4–11 秒、结尾 12–15 秒三张超大字跟拍卡（`【镜头怎么拍】` + `【嘴里念什么】`），点击底部 `打开大字提词器边看边拍` 自动拼接三段台词送入 `TeleprompterModal`。
  - **Blocked by**：`T08`, `T17`, `T18`
  - **Acceptance Criteria**：
    - [ ] 三张跟拍卡正文 `>= 20px`，一键唤起全屏黑底黄字滚动提词器台词完整无遗漏。

### Phase 5：作品库、BYOK 扫码配置与外观省电设置闭环（T25–T26）

- **T25｜实装我的作品历史库页面（`/works`）**
  - **Exact File Path(s)**：`apps/web/src/pages/WorksHistoryPage.tsx`
  - **Contract**：基于 `useLiveQuery` 按当前 `DEFAULT_TENANT_SCOPE` 读取 `projects`，支持 5 类胶囊筛选、显式展示 `内置示例` 或 `AI创作` 标签、一键打开继续编辑及带二次大白话确认的删除功能。
  - **Blocked by**：`T11`, `T21`, `T22`, `T23`, `T24`
  - **Acceptance Criteria**：
    - [ ] 首次进入即可看到 3 套种子示例作品，新生成的作品实时出现在列表顶部。
- **T26｜实装 BYOK 通行钥匙扫码配置、外观三态切换与省电模式设置页（`/settings`）**
  - **Exact File Path(s)**：`apps/web/src/pages/SettingsByokPage.tsx`, `apps/web/src/App.tsx`, `apps/web/src/main.tsx`
  - **Contract**：
    1. 外观区：`跟随系统 / 浅色模式 / 深色模式` 三态大按钮、`标准大字 / 特大号字` 切换、`高清晰省电模式` 开关。
    2. 钥匙区：解析 `#preset=<base64url>` URL Hash 一键导入并执行 `history.replaceState` 抹除地址栏敏感串；支持粘贴助老口令导入；7 大预设服务商选择 + 掩码脱敏回显（`sk-****...xxxx`）+ `点我测试钥匙能不能用` 探针按钮 + 显式 `离线演示体验模式` 开关。
    3. 合规区：弹窗查看 `THIRD_PARTY_NOTICES.md` 声明。
  - **Blocked by**：`T05`, `T17`, `T25`
  - **Acceptance Criteria**：
    - [ ] 访问 `/settings#preset=<合法base64配置>` 后自动导入成功且浏览器地址栏 `#preset=...` 立即被清除；保存后的 API Key 重新进入页面时仅显示掩码，绝不明文裸露。

### Phase 6：PWA 离线壳、自动化门禁与真机适老化终验（T27–T29）

- **T27｜配置 PWA Manifest、原创灯笼图标集与 Vite 构建代理**
  - **Exact File Path(s)**：`apps/web/public/manifest.json`, `apps/web/public/icons/lingshu-192.png`, `apps/web/public/icons/lingshu-512.png`, `apps/web/public/icons/lingshu-maskable-512.png`, `apps/web/vite.config.ts`
  - **Contract**：生成纯原创暖光灯笼 PNG 图标（严禁抓取外部有版权图标），配置 Vite 开发期 `/api` 代理至 `http://localhost:8787` 及 `vite-plugin-pwa` 静态资源缓存。
  - **Blocked by**：`T26`
  - **Acceptance Criteria**：
    - [ ] Chrome / Safari 开发者工具 Application -> Manifest 检查无图标缺失警告，满足“添加到主屏幕”条件。
- **T28｜执行全仓自动化零 AGPL、类型、构建与对比度验收套件**
  - **Exact File Path(s)**：全仓构建产物验证
  - **Contract**：连续运行 `node scripts/verify-zero-agpl.mjs`、`pnpm -r typecheck`、`pnpm -r build` 及代理端健康检查全部零告警通过。
  - **Blocked by**：`T01`, `T02`, `T27`
  - **Acceptance Criteria**：
    - [ ] 全部 4 条自动化验证指令退出码均为 `0`，打包产物中不含任何 `AGPL`、`guizang` 或明文 `sk-` 字符串。
- **T29｜真机深浅色 / 省电实心降级 / 超大字号 QA 与 12·25 演示彩排**
  - **Exact File Path(s)**：`README.md`（补充真机扫码演示说明与启动步骤）
  - **Contract**：在 `375×667` 与 `390×844` 手机视口下分别测试浅色晨雾琉璃、深色曜夜星璃、特大号字（`1.15x`）与高清晰省电模式（实心无模糊），按第 7.4 节完成 3 分钟客户演示全流程走查。
  - **Blocked by**：`T28`
  - **Acceptance Criteria**：
    - [ ] 四种视觉组合下均无横向滚动条、无文字重叠截断、无背景光球干扰文字阅读，离线演示与实时 BYOK 双态切换丝滑。

## 6. 可直接落盘的 `THIRD_PARTY_NOTICES.md` 完整合规文本

```markdown
# Third-Party Open Source Notices & Commercial Compliance Attestation

**Product**: 灵枢-暖光工坊 (Lingshu WarmLight Studio / `lingshu` — Mobile-First Commercial Self-Media Workbench)  
**Version**: v2.0.0  
**Last Audit Date**: 2026-12-17

## 1. Zero-AGPL & Zero-GPL Code Commercialization Attestation

灵枢-暖光工坊 (`lingshu`) is built for commercial SaaS deployment under strict copyleft-isolation rules:

1. **Total Exclusion of `op7418/dsh-guizang-design` (`AGPL-3.0-only`)**:  
   Zero source code, prompt templates, CSS styles, HTML slide templates, or media assets from `op7418/dsh-guizang-design` are used or referenced anywhere in this repository.
2. **Clean-Room Visual Design Only — Zero `FlClash` (`GPL-3.0`) Source Reuse**:  
   `chen08209/FlClash` (`concord-net/FlClash`) is a Dart/Flutter client licensed under `GPL-3.0`. WarmLight Studio (`lingshu`) takes **high-level visual aesthetic inspiration only** (frosted translucent cards, hairline specular borders, floating bottom navigation pill, and tactile press feedback). Zero Dart/Flutter source code, shaders, icons, or assets from `FlClash` were copied, translated, or imported; all Web CSS tokens (`apps/web/src/styles/tokens.css`) and React components were authored 100% from scratch.
3. **100% Clean-Room Core Assets**:  
   - Mobile HTML Slide Renderer & Browser PNG Poster Exporter (`modern-screenshot`, MIT; zero Playwright/Chromium).
   - Colloquial Chinese commercial prompts, jingle prompts, and the 3 starter seed templates (`packages/shared/src/templates/starter-seeds.ts`).
4. **Permissive Runtime Dependency Allowlist**:  
   All production npm dependencies across `@lingshu/*` use permissive commercial-friendly licenses (`MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `0BSD`), enforced via `scripts/verify-zero-agpl.mjs`. `jszip` is used explicitly under its MIT license option.

## 2. Attributions for Permissively Licensed Architectural Foundations

### 2.1 `woniuniuniu/dsh-media-desk` (v2.9.0 — MIT License)
- **Scope**: Parallel 1-sentence idea-to-deliverables creative workbench workflow concept and domestic BYOK model preset patterns.
- **License**: Copyright (c) woniuniuniu and dsh-media-desk contributors. Licensed under the MIT License.

### 2.2 `mistnest/dsh-cuigengji-plugin` (v0.7.3 — MIT License)
- **Scope**: Draft snapshot version stack for one-tap rollback ("回到上一版") and persistent Store/Brand Memory Card prompt injection pattern.
- **License**: Copyright (c) mistnest and dsh-cuigengji-plugin contributors. Licensed under the MIT License.

### 2.3 `nexu-io/opendesign-tv` (v0.1.3-test.2 — Apache License 2.0)
- **Scope & Apache-2.0 Section 4(b) Modification Notice**:  
  References ONLY (1) the asynchronous multimodal job submission and polling gateway pattern (`server/providers/`, MiniMax Music async handling) and (2) the 3-stage 15-second UGC commercial ad storyboard structure (`commerce-ugc-15s-ad`). Re-implemented from scratch in TypeScript for `@lingshu/proxy` (Hono) and `@lingshu/web` (React PWA), omitting all desktop Electron shell code, React Flow node canvas editors, and local FFmpeg pipelines.
- **License**: Copyright (c) nexu-io and opendesign-tv contributors. Licensed under the Apache License, Version 2.0 (`http://www.apache.org/licenses/LICENSE-2.0`).
```

*(注：落盘时保留 MIT 许可证标准三段授权正文与 Apache-2.0 标准声明段，同 v1.2 第 5 节全文结构。)*

## 7. 严格验证门禁、Agent 幻觉审查清单与风险矩阵

### 7.1 可直接复制执行的零 AGPL 与反幻觉门禁脚本（`scripts/verify-zero-agpl.mjs`）

```javascript
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FORBIDDEN_PACKAGES = [
  "playwright", "puppeteer", "chromium", "electron", "tauri",
  "@ffmpeg/ffmpeg", "@ffmpeg/core", "fluent-ffmpeg", "reactflow", "@xyflow/react"
];
const FORBIDDEN_SOURCE_PATTERNS = [
  { regex: /dsh-guizang-design/i, reason: "Forbidden AGPL-3.0 repository reference" },
  { regex: /\bAGPL-3\.0\b/i, reason: "Forbidden AGPL license token in source/lockfile" },
  { regex: /\bsk-[A-Za-z0-9]{20,}\b/, reason: "Hardcoded API secret key detected" },
  { regex: /TODO:\s*implement/i, reason: "Unfinished stub/placeholder implementation detected" }
];
const ALLOWED_NOTICE_FILES = new Set(["THIRD_PARTY_NOTICES.md", "verify-zero-agpl.mjs", "Elderly-Media-Workbench-MVP-Spec-ZeroAGPL.md"]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "dist"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    entry.isDirectory() ? walk(full, out) : out.push(full);
  }
  return out;
}

let hasError = false;
for (const file of walk(ROOT)) {
  const base = path.basename(file);
  const content = fs.readFileSync(file, "utf8");

  if (base === "package.json") {
    const pkg = JSON.parse(content);
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const bad of FORBIDDEN_PACKAGES) {
      if (allDeps[bad]) {
        console.error(`[FAIL] Forbidden dependency "${bad}" found in ${file}`);
        hasError = true;
      }
    }
  }

  if (!ALLOWED_NOTICE_FILES.has(base)) {
    for (const rule of FORBIDDEN_SOURCE_PATTERNS) {
      if (rule.regex.test(content)) {
        console.error(`[FAIL] ${rule.reason} in ${file}`);
        hasError = true;
      }
    }
  }
}

if (hasError) process.exit(1);
console.log("[PASS] Zero-AGPL & Anti-Hallucination Audit Passed.");
```

### 7.2 Coding Agent 幻觉逐项审查清单（Supervisor Hallucination Check）

当 Coding Agent 声称“全部任务开发完成”时，验收人必须逐条执行以下反幻觉核查：

| 核查项 | 反幻觉核验动作（怎么抓假实现） | 通过标准 |
| :--- | :--- | :--- |
| **1. 假网关 / 硬编码假返回** | 检查 `apps/web/src/gateway/client.ts` 与 `apps/proxy/src/routes/*.ts` 是否直接 `return` 静态字符串而未发起真实 `fetch`。 | `byok_local` 模式下必须真实请求 `/api/v1/*` 并透传至上游；仅当 `authMode === "demo_offline_mock"` 时走本地示例且必须置 `isDemoSample: true` 并点亮琥珀色演示徽标。 |
| **2. 假多租户 Schema** | 搜索 `apps/web/src/db/dexie.ts` 与各页面数据库读写调用。 | 所有写入对象必须含 `tenantId`、`workspaceId`、`projectId`；禁止出现 `db.projects.toArray()` 这类无租户作用域过滤的全局裸查。 |
| **3. 毛玻璃透字伤眼幻觉** | 在深色与浅色模式下检查 `.ls-glass-card` 实际计算背景色 Alpha 与正文对比度。 | 正文卡片表面 Alpha 必须 `>= 0.84`，正文字号 `>= 18px`，主按钮高度 `>= 52px`，开启「高清晰省电模式」后 `backdrop-filter` 必须彻底变为 `none`。 |
| **4. 首屏闪白与状态栏失步** | 将系统设为深色模式后硬刷新（`Ctrl/Cmd+Shift+R`）页面，并在设置页切换 3 态主题。 | 首帧背景即为 `#0E1015` 零白闪；切换主题后 `<meta name="theme-color">` 的 `content` 同步更新。 |
| **5. 海报导图偷懒调 `window.print`** | 检查 `MobileSlidesPage.tsx` 导出按钮事件处理函数。 | 必须真实调用 `modern-screenshot` 的 `domToPng` 生成高清 PNG DataURL/Blob 下载，严禁偷懒调用 `window.print()` 或空弹窗。 |
| **6. 无音乐 Key 报错崩页** | 清空 MiniMax Key 后在 `/create/songwriting` 点击生成顺口溜与配乐。 | 顺口溜正常生成，配乐区平滑渲染暖色 TTS 节拍朗读与复制口令降级卡，控制台与界面零红字未捕获异常。 |

### 7.3 工程与现场演示风险应对矩阵（Risk Matrix）

| 风险场景 | 等级 | 已内建的工程缓解方案 |
| :--- | :--- | :--- |
| **老旧千元安卓机多层 `backdrop-filter` 滚动掉帧** | 高 | 内置 `@supports not`、`prefers-reduced-transparency` 自动实心化 + 设置页一键开启 **「高清晰省电模式」** 关闭 GPU 模糊并保持高对比圆角质感。 |
| **微信 / 抖音内置 WebView 禁用 `SpeechRecognition` 或拦截 `<a>` 下载** | 高 | 语音组件自动探测能力，不支持时弹出大白话引导点手机输入法自带小话筒；海报导出同时提供“全屏预览图长按保存到手机相册”抽屉，100% 兼容微信内保存。 |
| **12·25 客户演示现场 Wi-Fi 抖动或上游大模型限流 (`429`/超时)** | 中 | 45 秒超时自动捕获并展示大白话一键重试；设置页内置显式 **「离线演示体验模式」** 双保险开关，断网亦可完整展示全套流程。 |
| **长辈误触改坏文案或看不清浅色细字** | 中 | 全局文本卡片 `>= 0.85` 高不透明度 + `>= 4.5:1`（主文字 `> 13:1`）高对比度 + 顶部常驻琥珀色一键 **「回到上一版」** 无弹窗秒回退。 |

### 7.4 12·25 客户现场 3 分钟实机演示剧本（含双模式琉璃 UI 亮点展示）

1. **`0:00 – 0:35`｜扫码即配钥匙 + 原生深浅色琉璃质感亮眼开场**：手机扫码打开 **灵枢-暖光工坊（lingshu）**，展示温润护眼的“晨雾琉璃”浅色界面与悬浮胶囊底栏；在【设置】轻点切换至“曜夜星璃”深色模式与“特大号字”（以及针对老手机的“高清晰省电模式”），展示“既有旗舰级精致毛玻璃颜值，又让叔叔阿姨看得清清楚楚”，同时确认顶部绿色徽标处于 `实时 AI 生成` 且【店铺】已记牢“老张社区鲜肉铺”。
2. **`0:35 – 1:15`｜按住说话一键出全套作品 + 一键“回到上一版”**：回到【创作】按住大按钮语音输入周末土猪肉特惠，10 秒并行跳出口播词、9:16 封面卡与 6 格分镜；进【写宣传词】演示一键改热闹、顶部一键【回到上一版】秒恢复与【大声读给我听】。
3. **`1:15 – 1:55`｜净室手机海报 PPT 滑动改字存相册**：进【做手机海报 PPT】左右滑动 4 页“喜庆开门红”竖屏海报，点字当场改优惠金额，一键纯前端导出高清 PNG 存相册发抖音图文。
4. **`1:55 – 2:30`｜押韵顺口溜与异步真歌配乐（含无 Key 降级双态说明）**：进【编顺口溜配乐】生成“老张鲜肉铺”喜庆快板词，播放异步生成的店歌伴奏，并演示无音乐钥匙时零报错切至节拍试读的贴心兜底。
5. **`2:30 – 3:00`｜15 秒抖音三步跟拍卡 + 全屏黑底明黄大字提词器收尾**：进【15 秒拍抖音指导】看三步傻瓜拍摄动作，点【打开大字提词器边看边拍】亮起 `38px` 黑底明黄滚动台词——验证从灵感、文案、海报、配乐到架手机开拍的 3 分钟商业闭环，全栈零 AGPL 污染，随时可商业化 SaaS 交付！
