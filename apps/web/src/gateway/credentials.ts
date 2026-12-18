import { useSyncExternalStore } from "react";
import {
  findProviderPreset,
  presetsForCapability,
  type ByokEndpointCredentials,
  type GatewayAuthMode,
  type ProviderCapability
} from "@lingshu/shared";

/**
 * BYOK 凭据的本地存储（仅保存在本机浏览器）。
 * 代理不落盘任何密钥；界面上 API Key 只以掩码回显。
 */

export interface EndpointSetting {
  presetId: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface ByokSettings {
  /** 显式开启的离线演示模式 */
  demoMode: boolean;
  endpoints: Partial<Record<ProviderCapability, EndpointSetting>>;
}

const STORAGE_KEY = "lingshu_byok_settings";
const CAPABILITIES: readonly ProviderCapability[] = ["text", "image", "music", "video"];
const EMPTY: ByokSettings = { demoMode: false, endpoints: {} };

function isEndpointSetting(value: unknown): value is EndpointSetting {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return ["presetId", "baseUrl", "model", "apiKey"].every((key) => typeof v[key] === "string");
}

function sanitize(raw: unknown): ByokSettings {
  if (typeof raw !== "object" || raw === null) return EMPTY;
  const value = raw as { demoMode?: unknown; endpoints?: unknown };
  const endpoints: ByokSettings["endpoints"] = {};
  if (typeof value.endpoints === "object" && value.endpoints !== null) {
    for (const capability of CAPABILITIES) {
      const entry = (value.endpoints as Record<string, unknown>)[capability];
      if (isEndpointSetting(entry)) {
        endpoints[capability] = {
          presetId: entry.presetId.trim(),
          baseUrl: entry.baseUrl.trim(),
          model: entry.model.trim(),
          apiKey: entry.apiKey.trim()
        };
      }
    }
  }
  return { demoMode: value.demoMode === true, endpoints };
}

let cache: ByokSettings | null = null;
const listeners = new Set<() => void>();

export function loadByokSettings(): ByokSettings {
  if (cache) return cache;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    cache = stored ? sanitize(JSON.parse(stored)) : EMPTY;
  } catch (error) {
    console.warn("[lingshu] 读取 AI 服务配置失败，已按未配置处理：", error);
    cache = EMPTY;
  }
  return cache;
}

export function saveByokSettings(next: ByokSettings): void {
  cache = sanitize(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("[lingshu] AI 服务配置未能持久化（本次会话仍然生效）：", error);
  }
  listeners.forEach((listener) => listener());
}

export function updateEndpoint(capability: ProviderCapability, setting: EndpointSetting | null): void {
  const current = loadByokSettings();
  const endpoints = { ...current.endpoints };
  if (setting) endpoints[capability] = setting;
  else delete endpoints[capability];
  saveByokSettings({ ...current, endpoints });
}

export function setDemoMode(on: boolean): void {
  saveByokSettings({ ...loadByokSettings(), demoMode: on });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** 订阅 BYOK 配置（跨组件、跨标签页同步）。 */
export function useByokSettings(): ByokSettings {
  return useSyncExternalStore(subscribe, loadByokSettings, () => EMPTY);
}

/** 文本 Key 已配置且未开离线演示时为 byok_local，否则为 demo_offline_mock。 */
export function resolveAuthMode(settings: ByokSettings): GatewayAuthMode {
  if (settings.demoMode) return "demo_offline_mock";
  return settings.endpoints.text?.apiKey ? "byok_local" : "demo_offline_mock";
}

export function toCredentials(capability: ProviderCapability, settings: ByokSettings): ByokEndpointCredentials | undefined {
  const endpoint = settings.endpoints[capability];
  if (!endpoint?.apiKey) return undefined;
  const preset = findProviderPreset(endpoint.presetId);
  if (!preset || preset.capability !== capability) return undefined;
  return {
    presetId: preset.presetId,
    protocol: preset.protocol,
    baseUrl: endpoint.baseUrl || preset.baseUrl,
    model: endpoint.model || preset.defaultModel,
    apiKey: endpoint.apiKey
  };
}

/** 掩码回显：sk-****...9a3f。过短的 Key 只显示星号。 */
export function maskApiKey(apiKey: string): string {
  const key = apiKey.trim();
  if (!key) return "";
  if (key.length <= 8) return "****";
  const prefix = key.startsWith("sk-") ? "sk-" : key.slice(0, 2);
  return `${prefix}****...${key.slice(-4)}`;
}

export function defaultEndpointFor(capability: ProviderCapability): EndpointSetting {
  const preset = presetsForCapability(capability)[0];
  return {
    presetId: preset?.presetId ?? "",
    baseUrl: preset?.baseUrl ?? "",
    model: preset?.defaultModel ?? "",
    apiKey: ""
  };
}

/** 导入口令：同类能力覆盖，其余保留；演示开关以口令为准。 */
export function importPresetSettings(imported: ByokSettings): void {
  const current = loadByokSettings();
  saveByokSettings({ demoMode: imported.demoMode, endpoints: { ...current.endpoints, ...imported.endpoints } });
}

/* ---------------- 配置口令：#preset=<base64url> 与粘贴导入 ---------------- */

export interface PresetPayloadV1 {
  v: 1;
  demoMode?: boolean;
  endpoints: Partial<Record<ProviderCapability, EndpointSetting>>;
}

const PASTE_PREFIX = "LINGSHU-PRESET:";

function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(encoded: string): string {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePresetPayload(settings: ByokSettings): string {
  const payload: PresetPayloadV1 = { v: 1, demoMode: settings.demoMode, endpoints: settings.endpoints };
  return `${PASTE_PREFIX}${base64UrlEncode(JSON.stringify(payload))}`;
}

/**
 * 解析配置口令：支持「LINGSHU-PRESET:xxx」、裸 base64url，或直接粘贴 JSON。
 * 解析失败返回 null，由界面给出提示。
 */
export function parsePresetPayload(input: string): ByokSettings | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  let jsonText: string;
  try {
    if (trimmed.startsWith("{")) jsonText = trimmed;
    else jsonText = base64UrlDecode(trimmed.startsWith(PASTE_PREFIX) ? trimmed.slice(PASTE_PREFIX.length) : trimmed);
    const parsed = JSON.parse(jsonText) as Partial<PresetPayloadV1>;
    if (parsed.v !== 1) return null;
    const settings = sanitize({ demoMode: parsed.demoMode, endpoints: parsed.endpoints });
    const hasAny = Object.values(settings.endpoints).some((endpoint) => endpoint && findProviderPreset(endpoint.presetId));
    return hasAny ? settings : null;
  } catch (error) {
    console.warn("[lingshu] 配置口令无法解析：", error instanceof Error ? error.name : error);
    return null;
  }
}

/**
 * 从地址栏读取 #preset=...，读取后立即用 history.replaceState 抹掉，避免密钥留在地址栏与历史记录中。
 */
export function consumePresetFromLocationHash(): ByokSettings | null | "absent" {
  const match = window.location.hash.match(/(?:^#|&)preset=([^&]+)/);
  if (!match?.[1]) return "absent";
  const cleanUrl = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(window.history.state, "", cleanUrl);
  return parsePresetPayload(decodeURIComponent(match[1]));
}
