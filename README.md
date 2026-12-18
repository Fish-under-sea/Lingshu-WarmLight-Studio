# 灵枢-暖光工坊 · Lingshu WarmLight Studio

[![CI](https://github.com/Fish-under-sea/Lingshu-WarmLight-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Fish-under-sea/Lingshu-WarmLight-Studio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Fish-under-sea/Lingshu-WarmLight-Studio)](https://github.com/Fish-under-sea/Lingshu-WarmLight-Studio/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> 一句话，生成整套宣传素材：口播文案、竖屏海报、顺口溜配乐、15 秒拍摄脚本。

面向小商家、个体店主与自媒体新手的 AI 宣传素材工作台。默认是主流的**液态玻璃**界面（移动优先，桌面自适应）；在「设置」中打开**长辈模式**，即可切换为大字、高对比、大白话、语音优先的简化界面。

- 🧊 **液态玻璃设计系统**：thin / regular / thick 三档材质，镜面高光描边、顶部内高光、底部焦散、双层阴影、动态弥散光斑；Chromium 上叠加 SVG 边缘折射，Safari / Firefox 自动回退纯 CSS
- 🪀 **弹簧动效**：CSS `linear()` 弹簧令牌，导航指示器、分段控件、Sheet 弹层均为弹簧曲线，零动画库
- 👵 **长辈模式**：视觉护栏（1.2× / 1.35× 字号、56px 按钮、高不透明材质、关闭动态背景与折射）+ 大白话文案 + 语音优先 + 简化界面
- 🔑 **BYOK**：Key 只存在本机浏览器，经本地无状态代理逐次透传，不记录、不落盘
- 📴 **离线演示模式**：未配置 Key 时自动使用内置示例，所有示例结果都带「内置示例」角标
- 📱 **PWA**：可安装到主屏，静态资源离线可用（携带 Key 的 `/api` 请求永不缓存）
- 🤖 **安卓 App**：Capacitor 打包的原生 APK，App 内直连服务商、无需代理；导出海报走系统分享，返回键先关弹层再后退

## 目录结构

```
apps/
  web/      React 19 + Vite 6 + Tailwind 3 PWA（端口 5173）
    android/  Capacitor 8 安卓工程（cap add android 生成，图标由 gen-icons 绘制）
  proxy/    Hono 无状态 BYOK 代理（端口 8787）
packages/
  shared/   前后端共享的类型、Zod 校验、网关契约、错误码、服务商预设、种子模板
scripts/    合规门禁、对比度门禁、图标生成
docs/specs/ v2 原始规格（归档）与 v3 规格（唯一事实来源）
```

## 快速开始

环境要求：Node.js ≥ 20，pnpm 10（仓库已在 `packageManager` 中锁定 `pnpm@10.34.10`，可用 `corepack enable` 自动启用）。

```bash
pnpm install
pnpm dev          # 同时启动 web（5173）与 proxy（8787）
```

打开 http://localhost:5173 。未配置 Key 时即为离线演示模式，可以直接体验全部流程。

也可以分别启动：

```bash
pnpm dev:web      # 仅前端，/api 会转发到 127.0.0.1:8787
pnpm dev:proxy    # 仅代理
```

### 生产构建与预览

```bash
pnpm build                                  # 构建 shared → proxy → web
pnpm --filter @lingshu/proxy start          # 运行构建后的代理
pnpm --filter @lingshu/web preview          # 预览前端（4173，/api 同样转发到代理）
```

### 环境变量

| 变量 | 作用 | 默认值 |
| :--- | :--- | :--- |
| `LINGSHU_PROXY_PORT` | 代理监听端口；web 的 dev / preview 转发也读取它 | `8787` |
| `LINGSHU_PROXY_HOST` | 代理监听地址 | `0.0.0.0` |
| `LINGSHU_ALLOWED_ORIGINS` | 代理额外允许的跨域来源（逗号分隔，本机来源默认放行） | 空 |
| `LINGSHU_PROXY_TARGET` | web 的 `/api` 转发目标（完整 URL，优先于端口） | `http://127.0.0.1:8787` |
| `VITE_LINGSHU_PROXY_BASE` | 前端请求代理的基础路径（前后端分域部署时使用） | `/api/v1` |

## 安卓 App（APK）

直接下载：到 [Releases](https://github.com/Fish-under-sea/Lingshu-WarmLight-Studio/releases) 下载 `lingshu-warmlight-<版本>.apk`，在手机上允许「安装未知来源应用」后安装（安卓 7.0 及以上）。

与网页版的区别：

- **App 内直连**：构建时 `VITE_LINGSHU_TRANSPORT=direct`（见 `apps/web/.env.native`），由 App 经原生 HTTP（CapacitorHttp，不受浏览器跨域限制）直接请求你选择的服务商，**不需要也不经过** `apps/proxy`。Key 仍只保存在本机，并且已关闭系统云备份与设备迁移。
- **导出**：海报 PNG / ZIP 写入 App 缓存后调起系统分享面板，可直接发微信或存到相册 / 文件。
- **语音**：安卓 WebView 不提供 Web Speech API，App 内的语音输入与朗读会按设备能力自动隐藏或降级，其余流程照常（直接打字、复制文本即可）。
- 不注册 Service Worker（资源本来就打包在 App 内）。

### 自行构建

环境要求：JDK 21、Android SDK（`platforms;android-36`、`build-tools;35.0.0`、`platform-tools`），并设置 `ANDROID_HOME`。

```bash
pnpm install
pnpm android:apk     # build:native → cap sync android → gradlew assembleRelease
# 产物：apps/web/android/app/build/outputs/apk/release/app-release.apk
```

发布签名：生成一次密钥库，并把下面的配置文件放在**仓库外**：

```bash
keytool -genkeypair -keystore ~/lingshu-release.jks -storetype PKCS12 \
  -alias lingshu -keyalg RSA -keysize 4096 -validity 10950
```

```properties
# ~/lingshu-keystore.properties（切勿提交）
storeFile=/绝对路径/lingshu-release.jks
storePassword=…
keyAlias=lingshu
keyPassword=…
```

```bash
LINGSHU_SIGNING_PROPERTIES=~/lingshu-keystore.properties pnpm android:apk
```

未提供签名配置时，release 产物不签名，无法直接安装。版本号取自 `apps/web/package.json`（`3.0.0` → versionCode `30000`）。**请务必备份密钥库**：丢失后已安装的用户将无法覆盖升级。

## 配置 AI 服务（BYOK）

进入「设置 → AI 服务」，为每类能力选择服务商并填写自己的 API Key：

| 能力 | 预设服务商 |
| :--- | :--- |
| 文本（文案、海报文字、顺口溜、拍摄脚本） | DeepSeek、通义千问（百炼）、豆包（火山方舟）、自定义 OpenAI 兼容 |
| 图片（封面与配图） | 硅基流动 Kolors、通义万相 |
| 配乐 | MiniMax 音乐生成 |
| 视频（预留） | 通义万相文生视频 |

- 「测试连接」会如实区分**真实探测**与**仅格式校验**（部分服务商没有免费探测接口）。
- 配置好后可「复制配置口令」发给家人；对方在长辈模式下「粘贴开通口令」即可一键开通。也可以把口令放进链接：`https://<你的域名>/create#preset=<口令去掉 LINGSHU-PRESET: 前缀>`。打开链接后会先确认再导入，并立即从地址栏抹掉口令。
- 没有配置音乐 Key 时，顺口溜页零报错降级为「朗读试听 + 复制歌词」。

## 质量门禁

```bash
pnpm verify:license    # 零 AGPL / GPL、禁用词、硬编码密钥、空 catch、依赖许可证白名单
pnpm verify:contrast   # 液态玻璃最坏光斑背景下的 WCAG 对比度（12 种外观组合，107 项）
pnpm typecheck         # 全部包 TypeScript 严格模式
pnpm verify:all        # 以上全部 + 构建
pnpm gen:icons         # 重新生成原创灯笼图标（PWA 图标 + 安卓启动图标 / 自适应图标 / 启动页）
```

## 演示手册（3 分钟）

1. **0:00–0:30 液态玻璃**：在桌面浏览器打开 `/create`，展示侧栏与仪表盘网格的玻璃质感；把窗口拉窄到手机宽度，展示悬浮胶囊底栏的弹簧指示器；在「设置 → 外观」切换深色。
2. **0:30–1:10 一句话出全套**：回到创作页输入「周末土猪肉特惠，买满 50 送香葱」，点「生成全套素材」，文案、封面、配图、分镜并行产出；进入口播文案页，点「更热闹」生成 v2，再点撤销条上的「撤销到 v1」回到上一版。
3. **1:10–1:50 海报**：在海报页左右滑动预览，点海报上的文字直接修改，切换主题；导出当前页 PNG（1080×1920）与全部 ZIP。
4. **1:50–2:20 顺口溜**：选「喜庆锣鼓」生成顺口溜；没有音乐 Key 时展示零报错降级与「朗读试听」。
5. **2:20–3:00 长辈模式**：在「设置」中**打开长辈模式**并选择「特大字」，现场展示字号放大、卡片变实、文案变大白话、语音输入置顶；从首页进入「15 秒拍抖音指导」，打开黑底黄字的大字提词器（46px）收尾。

## 合规

- 全部视觉、组件、文案与图标均为净室自研；不包含任何 AGPL / GPL 源码。
- 依赖许可证白名单与第三方声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)，应用内「设置 → 隐私与开源合规」可直接查看。
- 规格文档见 [docs/specs/v3-Lingshu-WarmLight-Studio-Spec.md](./docs/specs/v3-Lingshu-WarmLight-Studio-Spec.md)。

## 许可证

本项目以 [MIT License](./LICENSE) 开源。第三方依赖各自的许可证见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

参与贡献请看 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全问题请按 [SECURITY.md](./SECURITY.md) 私下报告，版本变化见 [CHANGELOG.md](./CHANGELOG.md)。
