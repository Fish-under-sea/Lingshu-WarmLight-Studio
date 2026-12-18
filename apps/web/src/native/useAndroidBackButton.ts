import { App as CapacitorApp } from "@capacitor/app";
import { useEffect } from "react";
import { isNativeApp } from "./platform";

/**
 * 安卓返回键：先关闭当前弹层（Sheet、提词器等，复用它们已有的 Esc 关闭逻辑），
 * 再在应用内后退，已在首屏时退出 App。浏览器环境下不做任何事。
 */
export function useAndroidBackButton(): void {
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    const handle = CapacitorApp.addListener("backButton", ({ canGoBack }) => {
      if (document.querySelector('[role="dialog"]')) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return;
      }
      if (canGoBack) window.history.back();
      else void CapacitorApp.exitApp();
    });
    return () => {
      void handle.then((listener) => listener.remove());
    };
  }, []);
}
