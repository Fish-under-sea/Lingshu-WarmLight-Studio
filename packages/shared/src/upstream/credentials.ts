import type { ByokEndpointCredentials } from "../gateway/index.js";
import { buildGatewayError, type GatewayErrorPayload } from "../gateway/errors.js";
import { findProviderPreset, type ProviderProtocol } from "../gateway/presets.js";

export const KNOWN_PROTOCOLS: readonly ProviderProtocol[] = [
  "openai_chat",
  "siliconflow_images",
  "dashscope_wanx_image",
  "dashscope_wanx_video",
  "minimax_music"
];

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

/** 校验用户提供的 Base URL：只允许 https 公网地址，防止被用来访问内网。不合法返回 null。 */
export function validateUpstreamBaseUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (PRIVATE_HOST.test(url.hostname)) return null;
  return url.toString().replace(/\/+$/, "");
}

export type MissingKeyCode = "AUTH_KEY_MISSING" | "MUSIC_KEY_NOT_SET" | "IMAGE_KEY_NOT_SET" | "VIDEO_KEY_NOT_SET";

export interface RawCredentialInput {
  presetId?: string | undefined;
  protocol?: string | undefined;
  baseUrl?: string | undefined;
  model?: string | undefined;
  apiKey?: string | undefined;
}

export type CredentialResult = { ok: true; credentials: ByokEndpointCredentials } | { ok: false; error: GatewayErrorPayload };

/**
 * 规整并校验一组 BYOK 凭据（代理从请求头读取、App 内直接来自本机设置）。
 * 缺少 Key 返回调用方指定的 KEY_NOT_SET 错误码；协议、地址或模型不合法返回 BAD_REQUEST。
 */
export function resolveCredentials(input: RawCredentialInput, missingKeyCode: MissingKeyCode = "AUTH_KEY_MISSING"): CredentialResult {
  const apiKey = input.apiKey?.trim() ?? "";
  if (!apiKey) return { ok: false, error: buildGatewayError(missingKeyCode) };

  const presetId = input.presetId?.trim() ?? "";
  const preset = findProviderPreset(presetId);
  const protocol = (input.protocol?.trim() || preset?.protocol || "") as ProviderProtocol;
  if (!KNOWN_PROTOCOLS.includes(protocol)) {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "未知的服务协议" }) };
  }

  const baseUrl = validateUpstreamBaseUrl(input.baseUrl?.trim() || preset?.baseUrl || "");
  if (!baseUrl) {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "Base URL 必须是 https 公网地址" }) };
  }

  const model = input.model?.trim() || preset?.defaultModel || "";
  if (!model) return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "缺少模型名" }) };

  return { ok: true, credentials: { presetId: presetId || "custom", protocol, baseUrl, model, apiKey } };
}
