import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PresetHashImporter } from "./components/settings/PresetHashImporter";
import { AppShell } from "./components/shell/AppShell";
import { ensureSeedTemplatesLoaded } from "./db/seed";
import { useGatewayContext } from "./gateway/client";
import { useAndroidBackButton } from "./native/useAndroidBackButton";
import { CreateWorkbenchPage } from "./pages/CreateWorkbenchPage";

// 首页（创作工作台）随主包加载，其余页面按路由拆分，减小首屏体积
const CopywritingPage = lazy(() => import("./pages/CopywritingPage").then((module) => ({ default: module.CopywritingPage })));
const MobileSlidesPage = lazy(() => import("./pages/MobileSlidesPage").then((module) => ({ default: module.MobileSlidesPage })));
const SongwritingPage = lazy(() => import("./pages/SongwritingPage").then((module) => ({ default: module.SongwritingPage })));
const DouyinSopPage = lazy(() => import("./pages/DouyinSopPage").then((module) => ({ default: module.DouyinSopPage })));
const WorksHistoryPage = lazy(() => import("./pages/WorksHistoryPage").then((module) => ({ default: module.WorksHistoryPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((module) => ({ default: module.SettingsPage })));
const StoreProfilePage = lazy(() => import("./pages/StoreProfilePage").then((module) => ({ default: module.StoreProfilePage })));

function RouteFallback() {
  return (
    <div className="grid place-items-center py-20" role="status">
      <span className="ls-spinner" aria-hidden="true" />
    </div>
  );
}

/** 路由表：页面在各自实现时注册到这里。 */
export function App() {
  const { runtimeMode } = useGatewayContext();
  useAndroidBackButton();

  useEffect(() => {
    ensureSeedTemplatesLoaded().catch((error: unknown) => {
      console.error("[lingshu] 示例作品写入失败：", error);
    });
  }, []);

  return (
    <AppShell runtimeMode={runtimeMode}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/create" replace />} />
          <Route path="/create" element={<CreateWorkbenchPage />} />
          <Route path="/create/copywriting" element={<CopywritingPage />} />
          <Route path="/create/slides" element={<MobileSlidesPage />} />
          <Route path="/create/songwriting" element={<SongwritingPage />} />
          <Route path="/create/douyin-sop" element={<DouyinSopPage />} />
          <Route path="/works" element={<WorksHistoryPage />} />
          <Route path="/store" element={<StoreProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/create" replace />} />
        </Routes>
      </Suspense>
      <PresetHashImporter />
    </AppShell>
  );
}
