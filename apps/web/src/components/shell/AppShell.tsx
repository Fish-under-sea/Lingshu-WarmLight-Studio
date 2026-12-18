import { APP_BRAND_CONFIG } from "@lingshu/shared";
import { useRef, type ReactNode } from "react";
import { useAppearance } from "../../theme/AppearanceContext";
import { Glass, cx } from "../glass/Glass";
import { BottomDock } from "./BottomDock";
import { BrandMark } from "./BrandMark";
import { RuntimeModeBadge, type RuntimeMode } from "./RuntimeModeBadge";
import { SideRail } from "./SideRail";
import { useAuroraDrift } from "./useAuroraDrift";

/**
 * 应用外壳：背景光斑 + 顶栏（品牌 + 运行模式徽标）+ 响应式导航 + 主内容区。
 * <1024px 使用底部胶囊，≥1024px 使用左侧侧栏；长辈模式下主区在桌面端也收窄为单列（720px）。
 */
export function AppShell({ runtimeMode, children }: { runtimeMode: RuntimeMode; children: ReactNode }) {
  const { elderMode, glassMode } = useAppearance();
  const auroraRef = useRef<HTMLDivElement>(null);
  // 光斑只在液态材质、非长辈模式下漂移（磨砂静止，实心与减少透明度时隐藏）
  useAuroraDrift(auroraRef, glassMode === "liquid" && !elderMode);

  return (
    <>
      <div ref={auroraRef} className="ls-aurora" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      <SideRail />

      <div className="min-h-dvh lg:pl-[calc(var(--side-rail-w)+2rem)]">
        <header className="sticky top-0 z-30 px-3 pt-[calc(env(safe-area-inset-top)+10px)] lg:px-6 lg:pt-4">
          <Glass
            material="thin"
            pill
            floating
            className={cx(
              "mx-auto flex min-h-tap flex-wrap items-center gap-x-3 gap-y-1 py-1.5 pl-2 pr-2",
              elderMode ? "max-w-[720px]" : "max-w-[var(--content-max)]"
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              <BrandMark size={30} />
              <span className="truncate text-h3 font-bold text-ink">{APP_BRAND_CONFIG.productNameZh}</span>
            </div>
            <p className="hidden min-w-0 flex-1 truncate pl-3 text-label font-semibold text-ink-3 lg:block">
              {APP_BRAND_CONFIG.productNameZh} · {APP_BRAND_CONFIG.productNameEn}
            </p>
            <RuntimeModeBadge mode={runtimeMode} className={cx(elderMode && "basis-full justify-center sm:basis-auto")} />
          </Glass>
        </header>

        <main
          id="main"
          className={cx(
            "mx-auto w-full px-4 pt-4 lg:px-6 lg:pb-10",
            "pb-[calc(var(--nav-dock-h)+env(safe-area-inset-bottom)+40px)]",
            elderMode ? "max-w-[720px]" : "max-w-[var(--content-max)]"
          )}
        >
          {children}
        </main>
      </div>

      <BottomDock />
    </>
  );
}
