import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // 开发与构建时直接使用 @lingshu/shared 的 TypeScript 源码
    conditions: ["lingshu-source"]
  },
  server: {
    host: "0.0.0.0",
    port: 5173
  }
});
