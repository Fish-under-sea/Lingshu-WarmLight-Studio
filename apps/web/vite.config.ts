import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // 本地代理地址：与 apps/proxy 的 LINGSHU_PROXY_PORT 保持一致
  const proxyTarget = env.LINGSHU_PROXY_TARGET || `http://127.0.0.1:${env.LINGSHU_PROXY_PORT || "8787"}`;

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: "auto",
        includeAssets: ["icons/favicon-32.png", "icons/apple-touch-icon-180.png"],
        manifest: {
          id: "/",
          name: "灵枢-暖光工坊",
          short_name: "暖光工坊",
          description: "一句话，生成口播文案、竖屏海报、顺口溜配乐与 15 秒拍摄脚本。",
          lang: "zh-CN",
          start_url: "/create",
          scope: "/",
          display: "standalone",
          orientation: "any",
          background_color: "#EEF0F6",
          theme_color: "#EEF0F6",
          categories: ["business", "productivity"],
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
            { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
          ]
        },
        workbox: {
          globPatterns: ["**/*.{js,css,html,png,svg,webmanifest}"],
          navigateFallback: "/index.html",
          // 代理接口携带用户 Key，绝不进入 Service Worker 缓存
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true
        },
        devOptions: { enabled: false },
        // 安卓 App 由原生壳加载本地资源，不需要也不应注册 Service Worker（避免更新后命中旧缓存）
        disable: mode === "native"
      })
    ],
    resolve: {
      // 开发与构建时直接使用 @lingshu/shared 的 TypeScript 源码
      conditions: ["lingshu-source"]
    },
    build: {
      rollupOptions: {
        output: {
          // 第三方依赖按更新频率拆包，业务代码更新时用户无需重新下载框架
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return "vendor-react";
            if (/[\\/](dexie|dexie-react-hooks|zod)[\\/]/.test(id)) return "vendor-data";
            return undefined;
          }
        }
      }
    },
    optimizeDeps: {
      // 预先打包，避免首次访问新页面时依赖重新优化导致的「Invalid hook call」
      include: ["react", "react-dom", "react-dom/client", "react-router-dom", "dexie", "dexie-react-hooks", "lucide-react", "modern-screenshot", "jszip"]
    },
    server: {
      host: "0.0.0.0",
      port: 5173,
      proxy: {
        "/api": { target: proxyTarget, changeOrigin: true }
      }
    },
    preview: {
      host: "0.0.0.0",
      port: 4173,
      proxy: {
        "/api": { target: proxyTarget, changeOrigin: true }
      }
    }
  };
});
