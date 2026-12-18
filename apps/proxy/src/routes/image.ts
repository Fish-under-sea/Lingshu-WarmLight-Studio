import { Hono } from "hono";
import { buildGatewayError, generateImage, parseImageBody, type ImageProxyResponse } from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { PROXY_UPSTREAM, respondError } from "../upstream.js";

export const imageRouter = new Hono();

/** 生图无状态转发：兼容硅基流动 /images/generations 与通义万相 text2image 异步协议。 */
imageRouter.post("/", async (c) => {
  const extracted = extractByokHeaders(c, "IMAGE_KEY_NOT_SET");
  if (!extracted.ok) return respondError(c, extracted.error);
  const body = parseImageBody(await c.req.json().catch(() => null));
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST"));

  const outcome = await generateImage(PROXY_UPSTREAM, extracted.credentials, body);
  if (!outcome.ok) return respondError(c, outcome.error);
  const response: ImageProxyResponse = { ok: true, providerId: extracted.credentials.presetId, ...outcome.data };
  return c.json(response);
});
