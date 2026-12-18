import { useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useCopy } from "../../copy/useCopy";
import { Glass, cx } from "../glass/Glass";
import { NAV_ITEMS, isNavActive } from "./navItems";
import { useIndicator } from "./useIndicator";

/**
 * 移动端底部悬浮胶囊导航（<1024px）：薄玻璃 + 折射，距底部 12px + 安全区。
 * 选中项的高亮胶囊以 bouncy 弹簧横向滑动；每项都显示图标和文字。
 */
export function BottomDock() {
  const copy = useCopy();
  const { pathname } = useLocation();
  const listRef = useRef<HTMLUListElement | null>(null);
  const activeTo = NAV_ITEMS.find((item) => isNavActive(pathname, item.to))?.to ?? "";
  const indicator = useIndicator(listRef, activeTo);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] lg:hidden">
      <Glass
        as="nav"
        material="thin"
        pill
        floating
        refract={{ edge: 16, scale: 24 }}
        aria-label={copy.nav.ariaLabel}
        className="pointer-events-auto w-full max-w-md p-1.5"
      >
        <ul ref={listRef} className="relative flex items-stretch" style={{ minHeight: "calc(var(--nav-dock-h) - 12px)" }}>
          {indicator ? (
            <li
              aria-hidden="true"
              className="ls-indicator absolute left-0 top-0 rounded-pill bg-accent-soft shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_28%,transparent),inset_0_1px_0_var(--inner-highlight)]"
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
              <li key={item.to} data-active={active} className="relative z-[1] flex flex-1">
                <NavLink
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "ls-press flex min-h-[52px] min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 rounded-pill",
                    active ? "text-accent" : "text-ink-3 hover:text-ink-2"
                  )}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={active ? 2.4 : 2} />
                  <span className={cx("text-caption leading-tight", active ? "font-bold" : "font-semibold")}>
                    {copy.nav[item.labelKey]}
                  </span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </Glass>
    </div>
  );
}
