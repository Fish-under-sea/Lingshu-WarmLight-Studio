import type { CapacitorConfig } from "@capacitor/cli";

/**
 * 安卓 App 打包配置（Capacitor）。
 * Web 资源来自 `pnpm build:native` 产出的 dist（direct 直连模式、不注册 Service Worker）。
 */
const config: CapacitorConfig = {
  appId: "io.github.fishundersea.lingshu",
  appName: "暖光工坊",
  webDir: "dist",
  // 原生层不输出桥接日志，避免请求头中的 Key 出现在 logcat
  loggingBehavior: "none",
  backgroundColor: "#EEF0F6",
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false
  },
  plugins: {
    // 由原生 HTTP 接管 fetch，App 内直连服务商不受浏览器跨域限制
    CapacitorHttp: { enabled: true },
    SystemBars: { insetsHandling: "native", initialViewportFitValueHint: "cover" }
  }
};

export default config;
