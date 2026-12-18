import { FolderHeart, Settings2, Sparkles, Store, type LucideIcon } from "lucide-react";
import type { CopyDict } from "../../copy/types";

export interface NavItem {
  to: string;
  icon: LucideIcon;
  labelKey: keyof Pick<CopyDict["nav"], "create" | "works" | "store" | "settings">;
}

/** 4 个一级入口，底部胶囊与侧边栏共用。 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/create", icon: Sparkles, labelKey: "create" },
  { to: "/works", icon: FolderHeart, labelKey: "works" },
  { to: "/store", icon: Store, labelKey: "store" },
  { to: "/settings", icon: Settings2, labelKey: "settings" }
];

export function isNavActive(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}
