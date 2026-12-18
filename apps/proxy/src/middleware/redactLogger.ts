import type { Context, MiddlewareHandler } from "hono";
import {
  BYOK_HEADERS,
  buildGatewayError,
  findProviderPreset,
  type ByokEndpointCredentials,
  type GatewayErrorPayload,
  type ProviderProtocol
} from "@lingshu/shared";

const SECRET_PATTERNS: RegExp[] = [
  /(sk|ak)-[A-Za-z0-9_-]{6,}/gi,
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /("?(api[-_]?key|authorization|x-byok-api-key)"?\s*[:=]\s*"?)[^",\s}]+/gi
];

/** 抹去字符串中的疑似密钥，用于一切日志输出。 */
export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce(
    (acc, pattern) => acc.replace(pattern, (match, prefix: string | undefined) =>
      typeof prefix === "string" && match.startsWith(prefix) && /[:=]/.test(prefix) ? `${prefix}****` : "****"
    ),
    text
  );
}

/** 唯一允许的日志出口：只记录脱敏后的文本，从不记录请求头或请求体。 */
export function safeLog(level: "info" | "warn" | "error", message: string): void {
  const line = `[lingshu-proxy] ${new Date().toISOString()} ${level.toUpperCase()} ${redactSecrets(message)}`;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

/** 请求日志中间件：只记录方法、路径、状态码与耗时，不触碰任何头部。 */
export const redactMiddleware: MiddlewareHandler = async (c, next) => {
  const started = performance.now();
  try {
    await next();
  } finally {
    const elapsed = Math.round(performance.now() - started);
    safeLog("info", `${c.req.method} ${new URL(c.req.url).pathname} ${c.res.status} ${elapsed}ms`);
  }
};

const KNOWN_PROTOCOLS: readonly ProviderProtocol[] = [
  "openai_chat",
  "siliconflow_images",
  "dashscope_wanx_image",
  "dashscope_wanx_video",
  "minimax_music"
];

const PRIVATE_HOST = /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$|\[?f[cd][0-9a-f]{2}:)/i;

/** 校验用户提供的 Base URL：只允许 https 公网地址，防止代理被用来访问内网。 */
export function validateUpstreamBaseUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch (error) {
    safeLog("warn", `拒绝无法解析的 Base URL（${error instanceof Error ? error.name : "unknown"}）`);
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (PRIVATE_HOST.test(url.hostname)) return null;
  return url.toString().replace(/\/+$/, "");
}

export type ByokHeaderResult =
  | { ok: true; credentials: ByokEndpointCredentials }
  | { ok: false; error: GatewayErrorPayload };

/**
 * 从请求头提取 BYOK 凭据。缺少 Key 返回 AUTH_KEY_MISSING（或调用方指定的 KEY_NOT_SET 错误码），
 * 协议或地址不合法返回 BAD_REQUEST。
 */
export function extractByokHeaders(
  c: Context,
  missingKeyCode: "AUTH_KEY_MISSING" | "MUSIC_KEY_NOT_SET" | "IMAGE_KEY_NOT_SET" | "VIDEO_KEY_NOT_SET" = "AUTH_KEY_MISSING"
): ByokHeaderResult {
  const apiKey = c.req.header(BYOK_HEADERS.apiKey)?.trim() ?? "";
  if (!apiKey) return { ok: false, error: buildGatewayError(missingKeyCode) };

  const presetId = c.req.header(BYOK_HEADERS.provider)?.trim() ?? "";
  const preset = findProviderPreset(presetId);
  const protocolHeader = (c.req.header(BYOK_HEADERS.protocol)?.trim() ?? preset?.protocol ?? "") as ProviderProtocol;
  if (!KNOWN_PROTOCOLS.includes(protocolHeader)) {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "未知的服务协议" }) };
  }

  const baseUrlRaw = c.req.header(BYOK_HEADERS.baseUrl)?.trim() || preset?.baseUrl || "";
  const baseUrl = validateUpstreamBaseUrl(baseUrlRaw);
  if (!baseUrl) {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "Base URL 必须是 https 公网地址" }) };
  }

  const model = c.req.header(BYOK_HEADERS.model)?.trim() || preset?.defaultModel || "";
  if (!model) {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "缺少模型名" }) };
  }

  return {
    ok: true,
    credentials: { presetId: presetId || "custom", protocol: protocolHeader, baseUrl, model, apiKey }
  };
}
