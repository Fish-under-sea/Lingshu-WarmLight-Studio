import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import {
  UPSTREAM_TIMEOUT_MS,
  buildGatewayError,
  toPlainGatewayError,
  type ByokEndpointCredentials,
  type ChatMessage,
  type GatewayErrorPayload
} from "@lingshu/shared";
import { safeLog } from "./middleware/redactLogger.js";

export type UpstreamResult<T> = { ok: true; data: T } | { ok: false; error: GatewayErrorPayload };

/** 把错误载荷写成 HTTP 响应。网络层失败（httpStatus 0）对外统一为 502。 */
export function respondError(c: Context, error: GatewayErrorPayload) {
  const status = (error.httpStatus >= 400 && error.httpStatus <= 599 ? error.httpStatus : 502) as ContentfulStatusCode;
  return c.json(error, status);
}

/**
 * 发起上游请求：统一 45 秒超时、统一把非 2xx 映射为大白话错误。
 * 只把脱敏后的错误摘要写入日志。
 */
export async function fetchUpstreamJson<T>(
  url: string,
  init: RequestInit,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS
): Promise<UpstreamResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    const name = error instanceof Error ? error.name : "UnknownError";
    if (name === "TimeoutError" || name === "AbortError") {
      safeLog("warn", `上游超时：${new URL(url).host}`);
      return { ok: false, error: buildGatewayError("UPSTREAM_TIMEOUT") };
    }
    safeLog("warn", `上游不可达：${new URL(url).host}（${name}）`);
    return { ok: false, error: buildGatewayError("UPSTREAM_ERROR", { upstreamDetail: "无法连接到服务商" }) };
  }

  const bodyText = await response.text();
  if (!response.ok) {
    const mapped = toPlainGatewayError(response.status, bodyText);
    safeLog("warn", `上游返回 ${response.status} → ${mapped.errorCode}（${new URL(url).host}）`);
    return { ok: false, error: mapped };
  }

  try {
    return { ok: true, data: JSON.parse(bodyText) as T };
  } catch (error) {
    safeLog("warn", `上游响应不是 JSON（${error instanceof Error ? error.name : "unknown"}）`);
    return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  }
}

export function bearerHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
}

interface OpenAiChatCompletion {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
}

export interface OpenAiChatOptions {
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json";
  timeoutMs?: number;
}

/** OpenAI 兼容 /chat/completions 调用，供 chat 路由与连通性探针共用。 */
export async function callOpenAiChat(
  credentials: ByokEndpointCredentials,
  messages: ChatMessage[],
  options: OpenAiChatOptions = {}
): Promise<UpstreamResult<{ text: string; model: string }>> {
  const body: Record<string, unknown> = {
    model: credentials.model,
    messages,
    stream: false
  };
  if (options.temperature !== undefined) body.temperature = options.temperature;
  if (options.maxTokens !== undefined) body.max_tokens = options.maxTokens;
  if (options.responseFormat === "json") body.response_format = { type: "json_object" };

  const result = await fetchUpstreamJson<OpenAiChatCompletion>(
    `${credentials.baseUrl}/chat/completions`,
    { method: "POST", headers: bearerHeaders(credentials.apiKey), body: JSON.stringify(body) },
    options.timeoutMs
  );
  if (!result.ok) return result;

  const text = result.data.choices?.[0]?.message?.content;
  if (typeof text !== "string") {
    return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  }
  return { ok: true, data: { text, model: result.data.model ?? credentials.model } };
}

/* ---------------- 阿里云百炼（DashScope）异步任务 ---------------- */

export type DashScopeTaskStatus = "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELED" | "UNKNOWN";

export interface DashScopeTaskOutput {
  task_id?: string;
  task_status?: DashScopeTaskStatus;
  results?: Array<{ url?: string; code?: string; message?: string }>;
  video_url?: string;
  code?: string;
  message?: string;
}

interface DashScopeEnvelope {
  output?: DashScopeTaskOutput;
  code?: string;
  message?: string;
}

/** 提交 DashScope 异步任务（X-DashScope-Async: enable），返回 task_id。 */
export async function dashscopeSubmit(
  credentials: ByokEndpointCredentials,
  servicePath: string,
  payload: Record<string, unknown>
): Promise<UpstreamResult<string>> {
  const result = await fetchUpstreamJson<DashScopeEnvelope>(`${credentials.baseUrl}${servicePath}`, {
    method: "POST",
    headers: { ...bearerHeaders(credentials.apiKey), "X-DashScope-Async": "enable" },
    body: JSON.stringify({ model: credentials.model, ...payload })
  });
  if (!result.ok) return result;
  const taskId = result.data.output?.task_id;
  if (!taskId) return { ok: false, error: toPlainGatewayError(502, JSON.stringify(result.data)) };
  return { ok: true, data: taskId };
}

/** 查询 DashScope 任务状态。FAILED 状态按返回的 code / message 映射为大白话错误。 */
export async function dashscopeGetTask(
  credentials: ByokEndpointCredentials,
  taskId: string
): Promise<UpstreamResult<DashScopeTaskOutput>> {
  const result = await fetchUpstreamJson<DashScopeEnvelope>(
    `${credentials.baseUrl}/tasks/${encodeURIComponent(taskId)}`,
    { method: "GET", headers: bearerHeaders(credentials.apiKey) },
    15_000
  );
  if (!result.ok) return result;
  const output = result.data.output ?? {};
  if (output.task_status === "FAILED" || output.task_status === "CANCELED") {
    return { ok: false, error: toPlainGatewayError(500, JSON.stringify({ code: output.code, message: output.message })) };
  }
  return { ok: true, data: output };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
