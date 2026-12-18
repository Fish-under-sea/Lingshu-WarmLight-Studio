import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { APP_BRAND_CONFIG } from "@lingshu/shared";

const container = document.getElementById("root");
if (!container) throw new Error("缺少 #root 挂载节点");

createRoot(container).render(
  <StrictMode>
    <h1>{APP_BRAND_CONFIG.productNameZh}</h1>
  </StrictMode>
);
