import { APP_BRAND_CONFIG } from "@lingshu/shared";
import { useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useCopy } from "../../copy/useCopy";
import { Glass, cx } from "../glass/Glass";
import { BrandMark } from "./BrandMark";
import { NAV_ITEMS, isNavActive } from "./navItems";
import { useIndicator } from "./useIndicator";

/**
 * 桌面端左侧悬浮玻璃侧栏（≥1024px）：品牌区 + 竖排 4 个入口。
 * 选中项的高亮块以 bouncy 弹簧纵向滑动。
 */
export function SideRail() {
  const copy = useCopy();
  const { pathname } = useLocation();
  const listRef = useRef<HTMLUListElement | null>(null);
  const activeTo = NAV_ITEMS.find((item) => isNavActive(pathname, item.to))?.to ?? "";
  const indicator = useIndicator(listRef, activeTo);

  return (
    <Glass
      as="aside"
      material="regular"
      refract={{ edge: 20, scale: 28 }}
      className="fixed bottom-4 left-4 top-4 z-40 hidden flex-col p-4 lg:flex"
      style={{ width: "var(--side-rail-w)" }}
    >
      <div className="flex items-center gap-3 px-2 pb-6 pt-2">
        <BrandMark size={40} />
        <div className="min-w-0">
          <p className="truncate text-h3 font-bold text-ink">{APP_BRAND_CONFIG.productNameZh}</p>
          <p className="truncate text-caption text-ink-3">{APP_BRAND_CONFIG.productNameEn}</p>
        </div>
      </div>

      <nav aria-label={copy.nav.ariaLabel}>
        <ul ref={listRef} className="relative flex flex-col gap-1">
          {indicator ? (
            <li
              aria-hidden="true"
              className="ls-indicator absolute left-0 top-0 rounded-btn bg-accent-soft shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_28%,transparent),inset_0_1px_0_var(--inner-highlight)]"
              style={{
                width: indicator.width,
                height: indicator.height,
                transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`
              }}
            />
          ) : null}
          {NAV_ITEMS.map((item) => {
            const active = item.to === activeTo;
            const Icon = item.icon;
            return (
              <li key={item.to} data-active={active} className="relative z-[1]">
                <NavLink
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "ls-press flex min-h-btn items-center gap-3 rounded-btn px-3 text-body",
                    active ? "font-bold text-accent" : "font-semibold text-ink-2 hover:text-ink"
                  )}
                >
                  <Icon aria-hidden="true" size={20} strokeWidth={active ? 2.4 : 2} />
                  <span>{copy.nav[item.labelKey]}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto px-2">
        <Glass material="thin" flat className="p-3">
          <p className="text-label font-semibold text-ink-2">{copy.brand.slogan}</p>
          <p className="mt-1 text-caption text-ink-3">{copy.brand.subtitle}</p>
        </Glass>
      </div>
    </Glass>
  );
}
