import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PresetHashImporter } from "./components/settings/PresetHashImporter";
import { AppShell } from "./components/shell/AppShell";
import { ensureSeedTemplatesLoaded } from "./db/seed";
import { useGatewayContext } from "./gateway/client";
import { CopywritingPage } from "./pages/CopywritingPage";
import { CreateWorkbenchPage } from "./pages/CreateWorkbenchPage";
import { MobileSlidesPage } from "./pages/MobileSlidesPage";
import { SongwritingPage } from "./pages/SongwritingPage";
import { DouyinSopPage } from "./pages/DouyinSopPage";
import { WorksHistoryPage } from "./pages/WorksHistoryPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StoreProfilePage } from "./pages/StoreProfilePage";

/** 路由表：页面在各自实现时注册到这里。 */
export function App() {
  const { runtimeMode } = useGatewayContext();

  useEffect(() => {
    ensureSeedTemplatesLoaded().catch((error: unknown) => {
      console.error("[lingshu] 示例作品写入失败：", error);
    });
  }, []);

  return (
    <AppShell runtimeMode={runtimeMode}>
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
      <PresetHashImporter />
    </AppShell>
  );
}
