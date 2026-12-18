import type { Context, MiddlewareHandler } from "hono";
import { BYOK_HEADERS, resolveCredentials, type CredentialResult, type MissingKeyCode } from "@lingshu/shared";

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

export type ByokHeaderResult = CredentialResult;

/**
 * 从请求头提取 BYOK 凭据并校验（规则见 @lingshu/shared 的 resolveCredentials）。
 * 缺少 Key 返回 AUTH_KEY_MISSING（或调用方指定的 KEY_NOT_SET 错误码），协议或地址不合法返回 BAD_REQUEST。
 */
export function extractByokHeaders(c: Context, missingKeyCode: MissingKeyCode = "AUTH_KEY_MISSING"): ByokHeaderResult {
  return resolveCredentials(
    {
      apiKey: c.req.header(BYOK_HEADERS.apiKey),
      presetId: c.req.header(BYOK_HEADERS.provider),
      protocol: c.req.header(BYOK_HEADERS.protocol),
      baseUrl: c.req.header(BYOK_HEADERS.baseUrl),
      model: c.req.header(BYOK_HEADERS.model)
    },
    missingKeyCode
  );
}
