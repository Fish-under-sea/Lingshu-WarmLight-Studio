import type {
  ChatMessage,
  ChatProxyRequestBody,
  ImageProxyRequestBody,
  MusicProxyRequestBody,
  VideoProxyRequestBody
} from "../gateway/index.js";

/** 请求体校验：代理与 App 内直连共用同一套长度与取值限制。不合法返回 null。 */

const ROLES = new Set<ChatMessage["role"]>(["system", "user", "assistant"]);
const MAX_TOTAL_CHARS = 24_000;

export function parseChatBody(raw: unknown): ChatProxyRequestBody | null {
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
  if (typeof body.temperature === "number" && body.temperature >= 0 && body.temperature <= 2) parsed.temperature = body.temperature;
  if (typeof body.maxTokens === "number" && body.maxTokens > 0 && body.maxTokens <= 4096) parsed.maxTokens = Math.floor(body.maxTokens);
  if (body.responseFormat === "json" || body.responseFormat === "text") parsed.responseFormat = body.responseFormat;
  return parsed;
}

export function parseImageBody(raw: unknown): ImageProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { prompt, aspectRatio } = raw as Record<string, unknown>;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 1500) return null;
  if (aspectRatio !== "9:16" && aspectRatio !== "16:9" && aspectRatio !== "1:1") return null;
  return { prompt: prompt.trim(), aspectRatio };
}

export function parseMusicBody(raw: unknown): MusicProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { lyricsZh, stylePromptZh } = raw as Record<string, unknown>;
  if (typeof lyricsZh !== "string" || lyricsZh.trim().length < 10 || lyricsZh.length > 600) return null;
  if (typeof stylePromptZh !== "string" || stylePromptZh.trim().length < 4 || stylePromptZh.length > 300) return null;
  return { lyricsZh: lyricsZh.trim(), stylePromptZh: stylePromptZh.trim() };
}

/** 音乐请求体不合法时给用户看的说明。 */
export const MUSIC_BODY_HINT = "歌词需 10–600 字，曲风需 4–300 字";

export function parseVideoBody(raw: unknown): VideoProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { prompt, aspectRatio } = raw as Record<string, unknown>;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 800) return null;
  if (aspectRatio !== "9:16" && aspectRatio !== "16:9") return null;
  return { prompt: prompt.trim(), aspectRatio };
}
