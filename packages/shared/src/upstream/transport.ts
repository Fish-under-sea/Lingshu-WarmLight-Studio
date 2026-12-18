import { UPSTREAM_TIMEOUT_MS } from "../gateway/index.js";
import { buildGatewayError, toPlainGatewayError, type GatewayErrorPayload } from "../gateway/errors.js";

/**
 * 与运行环境无关的上游传输层：Node 代理与 App 内直连共用。
 * 只依赖标准 fetch / AbortSignal / btoa，不依赖 Node Buffer 或浏览器专有 API。
 */

export type UpstreamResult<T> = { ok: true; data: T } | { ok: false; error: GatewayErrorPayload };

export type UpstreamLogLevel = "info" | "warn" | "error";

export interface UpstreamContext {
  /** 默认使用调用时的全局 fetch（App 内由原生 HTTP 接管，可绕过浏览器跨域限制） */
  fetch?: typeof fetch;
  /** 日志出口：只会收到不含密钥的摘要（主机名、状态码、错误码） */
  log?: (level: UpstreamLogLevel, message: string) => void;
  /** 调用方取消信号；取消时抛出 AbortError，由界面按「用户主动取消」处理 */
  signal?: AbortSignal;
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch (error) {
    return error instanceof Error ? `invalid-url(${error.name})` : "invalid-url";
  }
}

function abortError(): DOMException {
  return new DOMException("已取消", "AbortError");
}

/** 合并调用方取消信号与超时信号（旧环境没有 AbortSignal.any 时只保留超时）。 */
function combinedSignal(timeoutMs: number, caller?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  if (!caller) return timeout;
  return typeof AbortSignal.any === "function" ? AbortSignal.any([caller, timeout]) : timeout;
}

/**
 * 发起上游请求：统一超时、统一把非 2xx 映射为大白话错误，只记录脱敏摘要。
 */
export async function fetchUpstreamJson<T>(
  ctx: UpstreamContext,
  url: string,
  init: RequestInit,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS
): Promise<UpstreamResult<T>> {
  const doFetch = ctx.fetch ?? globalThis.fetch;
  let response: Response;
  try {
    if (ctx.signal?.aborted) throw abortError();
    response = await doFetch(url, { ...init, signal: combinedSignal(timeoutMs, ctx.signal) });
  } catch (error) {
    if (ctx.signal?.aborted) throw abortError();
    const name = error instanceof Error ? error.name : "UnknownError";
    if (name === "TimeoutError" || name === "AbortError") {
      ctx.log?.("warn", `上游超时：${hostOf(url)}`);
      return { ok: false, error: buildGatewayError("UPSTREAM_TIMEOUT") };
    }
    ctx.log?.("warn", `上游不可达：${hostOf(url)}（${name}）`);
    return { ok: false, error: buildGatewayError("UPSTREAM_ERROR", { upstreamDetail: "无法连接到服务商" }) };
  }

  const bodyText = await response.text();
  if (!response.ok) {
    const mapped = toPlainGatewayError(response.status, bodyText);
    ctx.log?.("warn", `上游返回 ${response.status} → ${mapped.errorCode}（${hostOf(url)}）`);
    return { ok: false, error: mapped };
  }

  try {
    return { ok: true, data: JSON.parse(bodyText) as T };
  } catch (error) {
    ctx.log?.("warn", `上游响应不是 JSON（${error instanceof Error ? error.name : "unknown"}）`);
    return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  }
}

export function bearerHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
}

/** 可被调用方取消的等待，用于上游异步任务轮询。 */
export function upstreamWait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** 十六进制字符串转 base64（不依赖 Node Buffer，浏览器与 Node 通用）。 */
export function hexToBase64(hex: string): string {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  let binary = "";
  const CHUNK = 0x8000;
  for (let offset = 0; offset < clean.length; offset += CHUNK * 2) {
    const slice = clean.slice(offset, offset + CHUNK * 2);
    const codes: number[] = [];
    for (let i = 0; i < slice.length; i += 2) codes.push(Number.parseInt(slice.slice(i, i + 2), 16));
    binary += String.fromCharCode(...codes);
  }
  return btoa(binary);
}

export { toPlainGatewayError };
