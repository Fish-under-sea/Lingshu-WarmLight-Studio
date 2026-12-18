import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { LiquidGlassFilters } from "./components/glass/LiquidGlassFilters";
import { ToastProvider } from "./components/ui/Toast";
import { GatewayProvider } from "./gateway/client";
import "./styles/index.css";
import { AppearanceProvider } from "./theme/AppearanceContext";

const container = document.getElementById("root");
if (!container) throw new Error("缺少 #root 挂载节点");

createRoot(container).render(
  <StrictMode>
    <AppearanceProvider>
      <LiquidGlassFilters>
        <ToastProvider>
          <GatewayProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </GatewayProvider>
        </ToastProvider>
      </LiquidGlassFilters>
    </AppearanceProvider>
  </StrictMode>
);
