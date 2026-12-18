import { Hono } from "hono";
import {
  PROXY_SERVICE_NAME,
  PROXY_VERSION,
  buildGatewayError,
  type HealthResponse,
  type ProbeResponse
} from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { bearerHeaders, callOpenAiChat, fetchUpstreamJson, respondError } from "../upstream.js";

export const healthRouter = new Hono();

healthRouter.get("/", (c) => {
  const body: HealthResponse = {
    ok: true,
    service: PROXY_SERVICE_NAME,
    version: PROXY_VERSION,
    statelessByok: true
  };
  return c.json(body);
});

/** BYOK 钥匙可用性探针：文本服务用 max_tokens: 4 的极小请求验证。 */
healthRouter.post("/probe", async (c) => {
  const extracted = extractByokHeaders(c);
  if (!extracted.ok) return respondError(c, extracted.error);
  const { credentials } = extracted;
  const started = performance.now();

  let checkLevel: ProbeResponse["checkLevel"] = "credentials_format";
  if (credentials.protocol === "openai_chat") {
    const result = await callOpenAiChat(credentials, [{ role: "user", content: "ping" }], {
      maxTokens: 4,
      timeoutMs: 15_000
    });
    if (!result.ok) return respondError(c, result.error);
    checkLevel = "live_request";
  } else if (credentials.protocol === "siliconflow_images") {
    const result = await fetchUpstreamJson<unknown>(
      `${credentials.baseUrl}/models`,
      { method: "GET", headers: bearerHeaders(credentials.apiKey) },
      15_000
    );
    if (!result.ok) return respondError(c, result.error);
    checkLevel = "live_request";
  } else if (credentials.apiKey.length < 8) {
    return respondError(c, buildGatewayError("AUTH_INVALID_KEY"));
  }

  const body: ProbeResponse = {
    ok: true,
    providerId: credentials.presetId,
    model: credentials.model,
    latencyMs: Math.round(performance.now() - started),
    checkLevel
  };
  return c.json(body);
});
