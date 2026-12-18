import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { GatewayErrorPayload, UpstreamContext } from "@lingshu/shared";
import { safeLog } from "./middleware/redactLogger.js";

/**
 * 代理侧的上游调用上下文：使用 Node 全局 fetch，日志统一走脱敏出口。
 * 具体的服务商调用逻辑在 @lingshu/shared 的 upstream 模块中，与 App 内直连共用。
 */
export const PROXY_UPSTREAM: UpstreamContext = { log: safeLog };

/** 把错误载荷写成 HTTP 响应。网络层失败（httpStatus 0）对外统一为 502。 */
export function respondError(c: Context, error: GatewayErrorPayload) {
  const status = (error.httpStatus >= 400 && error.httpStatus <= 599 ? error.httpStatus : 502) as ContentfulStatusCode;
  return c.json(error, status);
}
