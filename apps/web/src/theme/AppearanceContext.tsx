import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ThemePref = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
export type GlassMode = "liquid" | "frost" | "solid";
export type ElderFont = "large" | "xl";
export type GlassEngine = "refract" | "css";

export interface AppearanceState {
  themePref: ThemePref;
  resolvedTheme: ResolvedTheme;
  glassMode: GlassMode;
  elderMode: boolean;
  elderFont: ElderFont;
  glassEngine: GlassEngine;
}

export interface AppearanceApi extends AppearanceState {
  setThemePref: (pref: ThemePref) => void;
  setGlassMode: (mode: GlassMode) => void;
  setElderMode: (on: boolean) => void;
  setElderFont: (font: ElderFont) => void;
}

/** 与 index.html 内联脚本保持一致的持久化键名。 */
export const APPEARANCE_STORAGE_KEYS = {
  theme: "lingshu_theme_mode",
  glass: "lingshu_glass_mode",
  elder: "lingshu_elder_mode",
  elderFont: "lingshu_elder_font"
} as const;

const THEME_COLORS: Record<ResolvedTheme, string> = { light: "#EEF0F6", dark: "#07080D" };
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch (error) {
    console.warn("[lingshu] 读取外观设置失败，使用默认值：", error);
    return fallback;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.warn("[lingshu] 外观设置未能持久化（本次会话仍然生效）：", error);
  }
}

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia(DARK_QUERY).matches;
}

function syncThemeColorMeta(themePref: ThemePref, resolved: ResolvedTheme): void {
  const light = document.getElementById("ls-theme-color-light");
  const dark = document.getElementById("ls-theme-color-dark");
  // 跟随系统时恢复两条 meta 各自的颜色，由 media 查询选择；手动指定时两条都改为当前主题色。
  light?.setAttribute("content", themePref === "system" ? THEME_COLORS.light : THEME_COLORS[resolved]);
  dark?.setAttribute("content", themePref === "system" ? THEME_COLORS.dark : THEME_COLORS[resolved]);
}

const AppearanceContext = createContext<AppearanceApi | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [themePref, setThemePrefState] = useState<ThemePref>(() =>
    readStored(APPEARANCE_STORAGE_KEYS.theme, ["system", "light", "dark"], "system")
  );
  const [systemDark, setSystemDark] = useState<boolean>(systemPrefersDark);
  const [glassMode, setGlassModeState] = useState<GlassMode>(() =>
    readStored(APPEARANCE_STORAGE_KEYS.glass, ["liquid", "frost", "solid"], "liquid")
  );
  const [elderMode, setElderModeState] = useState<boolean>(
    () => readStored(APPEARANCE_STORAGE_KEYS.elder, ["on", "off"], "off") === "on"
  );
  const [elderFont, setElderFontState] = useState<ElderFont>(() =>
    readStored(APPEARANCE_STORAGE_KEYS.elderFont, ["large", "xl"], "large")
  );
  const glassEngine: GlassEngine =
    document.documentElement.getAttribute("data-glass-engine") === "refract" ? "refract" : "css";

  // 跟随系统深浅色的实时切换
  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: ResolvedTheme = themePref === "system" ? (systemDark ? "dark" : "light") : themePref;

  // 把状态同步到根节点属性，CSS 令牌据此切换
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolvedTheme);
    root.setAttribute("data-theme-pref", themePref);
    root.setAttribute("data-glass", glassMode);
    root.setAttribute("data-elder", elderMode ? "on" : "off");
    root.setAttribute("data-elder-font", elderFont);
    syncThemeColorMeta(themePref, resolvedTheme);
  }, [resolvedTheme, themePref, glassMode, elderMode, elderFont]);

  const setThemePref = useCallback((pref: ThemePref) => {
    writeStored(APPEARANCE_STORAGE_KEYS.theme, pref);
    setThemePrefState(pref);
  }, []);
  const setGlassMode = useCallback((mode: GlassMode) => {
    writeStored(APPEARANCE_STORAGE_KEYS.glass, mode);
    setGlassModeState(mode);
  }, []);
  const setElderMode = useCallback((on: boolean) => {
    writeStored(APPEARANCE_STORAGE_KEYS.elder, on ? "on" : "off");
    setElderModeState(on);
  }, []);
  const setElderFont = useCallback((font: ElderFont) => {
    writeStored(APPEARANCE_STORAGE_KEYS.elderFont, font);
    setElderFontState(font);
  }, []);

  const value = useMemo<AppearanceApi>(
    () => ({
      themePref,
      resolvedTheme,
      glassMode,
      elderMode,
      elderFont,
      glassEngine,
      setThemePref,
      setGlassMode,
      setElderMode,
      setElderFont
    }),
    [themePref, resolvedTheme, glassMode, elderMode, elderFont, glassEngine, setThemePref, setGlassMode, setElderMode, setElderFont]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance(): AppearanceApi {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error("useAppearance 必须在 AppearanceProvider 内使用");
  return value;
}
