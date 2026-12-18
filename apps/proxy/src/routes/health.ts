import { Hono } from "hono";
import { PROXY_SERVICE_NAME, PROXY_VERSION, probeProvider, type HealthResponse, type ProbeResponse } from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { PROXY_UPSTREAM, respondError } from "../upstream.js";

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
  const result = await probeProvider(PROXY_UPSTREAM, extracted.credentials);
  if (!result.ok) return respondError(c, result.error);
  const body: ProbeResponse = { ok: true, ...result.data };
  return c.json(body);
});
