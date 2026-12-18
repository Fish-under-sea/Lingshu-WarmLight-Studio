import { Hono } from "hono";
import { buildGatewayError, chatCompletion, parseChatBody, type ChatCompletionOptions, type ChatProxyResponse } from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { PROXY_UPSTREAM, respondError } from "../upstream.js";

export const chatRouter = new Hono();

/** OpenAI 兼容文本生成的无状态转发：凭据来自请求头，45 秒超时。 */
chatRouter.post("/", async (c) => {
  const extracted = extractByokHeaders(c);
  if (!extracted.ok) return respondError(c, extracted.error);
  if (extracted.credentials.protocol !== "openai_chat") {
    return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "文本接口只支持 OpenAI 兼容协议" }));
  }

  const body = parseChatBody(await c.req.json().catch(() => null));
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST"));

  const options: ChatCompletionOptions = {};
  if (body.temperature !== undefined) options.temperature = body.temperature;
  if (body.maxTokens !== undefined) options.maxTokens = body.maxTokens;
  if (body.responseFormat !== undefined) options.responseFormat = body.responseFormat;

  const result = await chatCompletion(PROXY_UPSTREAM, extracted.credentials, body.messages, options);
  if (!result.ok) return respondError(c, result.error);

  const response: ChatProxyResponse = {
    ok: true,
    text: result.data.text,
    model: result.data.model,
    providerId: extracted.credentials.presetId
  };
  return c.json(response);
});
