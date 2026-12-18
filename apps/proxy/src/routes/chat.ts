import { Hono } from "hono";
import {
  buildGatewayError,
  type ChatMessage,
  type ChatProxyRequestBody,
  type ChatProxyResponse
} from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { callOpenAiChat, respondError } from "../upstream.js";

const ROLES = new Set<ChatMessage["role"]>(["system", "user", "assistant"]);
const MAX_TOTAL_CHARS = 24_000;

function parseChatBody(raw: unknown): ChatProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const body = raw as Record<string, unknown>;
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 20) return null;

  let total = 0;
  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (typeof item !== "object" || item === null) return null;
    const { role, content } = item as Record<string, unknown>;
    if (typeof role !== "string" || !ROLES.has(role as ChatMessage["role"])) return null;
    if (typeof content !== "string" || !content.trim()) return null;
    total += content.length;
    messages.push({ role: role as ChatMessage["role"], content });
  }
  if (total > MAX_TOTAL_CHARS) return null;

  const parsed: ChatProxyRequestBody = { messages };
  if (typeof body.temperature === "number" && body.temperature >= 0 && body.temperature <= 2) {
    parsed.temperature = body.temperature;
  }
  if (typeof body.maxTokens === "number" && body.maxTokens > 0 && body.maxTokens <= 4096) {
    parsed.maxTokens = Math.floor(body.maxTokens);
  }
  if (body.responseFormat === "json" || body.responseFormat === "text") {
    parsed.responseFormat = body.responseFormat;
  }
  return parsed;
}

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

  const options: Parameters<typeof callOpenAiChat>[2] = {};
  if (body.temperature !== undefined) options.temperature = body.temperature;
  if (body.maxTokens !== undefined) options.maxTokens = body.maxTokens;
  if (body.responseFormat !== undefined) options.responseFormat = body.responseFormat;

  const result = await callOpenAiChat(extracted.credentials, body.messages, options);
  if (!result.ok) return respondError(c, result.error);

  const response: ChatProxyResponse = {
    ok: true,
    text: result.data.text,
    model: result.data.model,
    providerId: extracted.credentials.presetId
  };
  return c.json(response);
});
