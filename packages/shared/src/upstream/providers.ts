import {
  UPSTREAM_TIMEOUT_MS,
  type ByokEndpointCredentials,
  type ChatMessage,
  type ImageAspectRatio,
  type ImageProxyRequestBody,
  type ProbeResponse,
  type VideoProxyRequestBody
} from "../gateway/index.js";
import { buildGatewayError, type GatewayErrorCode } from "../gateway/errors.js";
import {
  bearerHeaders,
  fetchUpstreamJson,
  hexToBase64,
  toPlainGatewayError,
  upstreamWait,
  type UpstreamContext,
  type UpstreamResult
} from "./transport.js";

/* ---------------- 文本：OpenAI 兼容 /chat/completions ---------------- */

interface OpenAiChatCompletion {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
}

export interface ChatCompletionOptions {
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json";
  timeoutMs?: number;
}

export async function chatCompletion(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<UpstreamResult<{ text: string; model: string }>> {
  if (credentials.protocol !== "openai_chat") {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "文本接口只支持 OpenAI 兼容协议" }) };
  }
  const body: Record<string, unknown> = { model: credentials.model, messages, stream: false };
  if (options.temperature !== undefined) body.temperature = options.temperature;
  if (options.maxTokens !== undefined) body.max_tokens = options.maxTokens;
  if (options.responseFormat === "json") body.response_format = { type: "json_object" };

  const result = await fetchUpstreamJson<OpenAiChatCompletion>(
    ctx,
    `${credentials.baseUrl}/chat/completions`,
    { method: "POST", headers: bearerHeaders(credentials.apiKey), body: JSON.stringify(body) },
    options.timeoutMs
  );
  if (!result.ok) return result;
  const text = result.data.choices?.[0]?.message?.content;
  if (typeof text !== "string") return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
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
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  servicePath: string,
  payload: Record<string, unknown>
): Promise<UpstreamResult<string>> {
  const result = await fetchUpstreamJson<DashScopeEnvelope>(ctx, `${credentials.baseUrl}${servicePath}`, {
    method: "POST",
    headers: { ...bearerHeaders(credentials.apiKey), "X-DashScope-Async": "enable" },
    body: JSON.stringify({ model: credentials.model, ...payload })
  });
  if (!result.ok) return result;
  const taskId = result.data.output?.task_id;
  if (!taskId) return { ok: false, error: toPlainGatewayError(502, JSON.stringify(result.data)) };
  return { ok: true, data: taskId };
}

/** 查询 DashScope 任务状态。FAILED / CANCELED 按返回的 code / message 映射为大白话错误。 */
export async function dashscopeGetTask(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  taskId: string
): Promise<UpstreamResult<DashScopeTaskOutput>> {
  const result = await fetchUpstreamJson<DashScopeEnvelope>(
    ctx,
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

/* ---------------- 连通性探针 ---------------- */

/** 文本服务用 max_tokens: 4 的极小请求验证；硅基流动查询模型列表；其余服务商只做格式校验。 */
export async function probeProvider(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials
): Promise<UpstreamResult<Omit<ProbeResponse, "ok">>> {
  const started = performance.now();
  let checkLevel: ProbeResponse["checkLevel"] = "credentials_format";
  if (credentials.protocol === "openai_chat") {
    const result = await chatCompletion(ctx, credentials, [{ role: "user", content: "ping" }], { maxTokens: 4, timeoutMs: 15_000 });
    if (!result.ok) return result;
    checkLevel = "live_request";
  } else if (credentials.protocol === "siliconflow_images") {
    const result = await fetchUpstreamJson<unknown>(
      ctx,
      `${credentials.baseUrl}/models`,
      { method: "GET", headers: bearerHeaders(credentials.apiKey) },
      15_000
    );
    if (!result.ok) return result;
    checkLevel = "live_request";
  } else if (credentials.apiKey.length < 8) {
    return { ok: false, error: buildGatewayError("AUTH_INVALID_KEY") };
  }
  return {
    ok: true,
    data: {
      providerId: credentials.presetId,
      model: credentials.model,
      latencyMs: Math.round(performance.now() - started),
      checkLevel
    }
  };
}

/* ---------------- 图片 ---------------- */

/** 硅基流动 Kolors 支持的尺寸里，按比例取最接近的一档（Kolors 不提供 16:9 横版，取正方形）。 */
const SILICONFLOW_SIZE: Record<ImageAspectRatio, { size: string; width: number; height: number }> = {
  "9:16": { size: "720x1280", width: 720, height: 1280 },
  "16:9": { size: "1024x1024", width: 1024, height: 1024 },
  "1:1": { size: "1024x1024", width: 1024, height: 1024 }
};

/** 通义万相文生图的尺寸写法为「宽*高」。 */
const WANX_SIZE: Record<ImageAspectRatio, { size: string; width: number; height: number }> = {
  "9:16": { size: "720*1280", width: 720, height: 1280 },
  "16:9": { size: "1280*720", width: 1280, height: 720 },
  "1:1": { size: "1024*1024", width: 1024, height: 1024 }
};

export interface ImageOutcome {
  imageUrl: string;
  mimeType: "image/png" | "image/jpeg";
  width?: number;
  height?: number;
}

/** 生图：兼容硅基流动 /images/generations 与通义万相 text2image 异步协议（45 秒内每 2 秒轮询，对外呈现为同步）。 */
export async function generateImage(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  body: ImageProxyRequestBody
): Promise<UpstreamResult<ImageOutcome>> {
  if (credentials.protocol === "siliconflow_images") {
    const size = SILICONFLOW_SIZE[body.aspectRatio];
    const result = await fetchUpstreamJson<{ images?: Array<{ url?: string }> }>(ctx, `${credentials.baseUrl}/images/generations`, {
      method: "POST",
      headers: bearerHeaders(credentials.apiKey),
      body: JSON.stringify({ model: credentials.model, prompt: body.prompt, image_size: size.size, batch_size: 1 })
    });
    if (!result.ok) return result;
    const url = result.data.images?.[0]?.url;
    if (!url) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
    return { ok: true, data: { imageUrl: url, mimeType: "image/png", width: size.width, height: size.height } };
  }

  if (credentials.protocol === "dashscope_wanx_image") {
    const size = WANX_SIZE[body.aspectRatio];
    const submitted = await dashscopeSubmit(ctx, credentials, "/services/aigc/text2image/image-synthesis", {
      input: { prompt: body.prompt },
      parameters: { size: size.size, n: 1 }
    });
    if (!submitted.ok) return submitted;
    const deadline = Date.now() + UPSTREAM_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await upstreamWait(2_000, ctx.signal);
      const task = await dashscopeGetTask(ctx, credentials, submitted.data);
      if (!task.ok) return task;
      if (task.data.task_status === "SUCCEEDED") {
        const url = task.data.results?.find((item) => typeof item.url === "string")?.url;
        if (!url) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
        return { ok: true, data: { imageUrl: url, mimeType: "image/png", width: size.width, height: size.height } };
      }
    }
    return { ok: false, error: buildGatewayError("UPSTREAM_TIMEOUT") };
  }

  return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持生图" }) };
}

/* ---------------- 音乐：MiniMax ---------------- */

/** 音乐生成通常需要 30–90 秒，单独放宽超时。 */
export const MUSIC_TIMEOUT_MS = 180_000;

interface MiniMaxMusicResponse {
  data?: { audio?: string; status?: number };
  extra_info?: { music_duration?: number };
  base_resp?: { status_code?: number; status_msg?: string };
}

/** MiniMax base_resp.status_code 到统一错误码的映射。 */
export function mapMiniMaxStatus(code: number): GatewayErrorCode {
  if (code === 1004 || code === 2049) return "AUTH_INVALID_KEY";
  if (code === 1008) return "QUOTA_EXHAUSTED";
  if (code === 1002 || code === 1039) return "RATE_LIMITED";
  if (code === 1026 || code === 1027) return "CONTENT_FILTERED";
  if (code === 2013) return "BAD_REQUEST";
  return "UPSTREAM_ERROR";
}

export interface MusicOutcome {
  resultUrl: string;
  durationSec?: number;
}

/** 一次性生成整首配乐（长耗时调用，由调用方包装为异步任务）。 */
export async function generateMusic(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  body: { lyricsZh: string; stylePromptZh: string }
): Promise<UpstreamResult<MusicOutcome>> {
  if (credentials.protocol !== "minimax_music") {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持音乐生成" }) };
  }
  const result = await fetchUpstreamJson<MiniMaxMusicResponse>(
    ctx,
    `${credentials.baseUrl}/music_generation`,
    {
      method: "POST",
      headers: bearerHeaders(credentials.apiKey),
      body: JSON.stringify({
        model: credentials.model,
        prompt: body.stylePromptZh,
        lyrics: body.lyricsZh,
        audio_setting: { sample_rate: 44100, bitrate: 256000, format: "mp3" },
        output_format: "url"
      })
    },
    MUSIC_TIMEOUT_MS
  );
  if (!result.ok) return result;

  const statusCode = result.data.base_resp?.status_code ?? 0;
  if (statusCode !== 0) {
    ctx.log?.("warn", `MiniMax 返回业务错误码 ${statusCode}`);
    return {
      ok: false,
      error: buildGatewayError(mapMiniMaxStatus(statusCode), { upstreamDetail: String(result.data.base_resp?.status_msg ?? "").slice(0, 200) })
    };
  }
  const audio = result.data.data?.audio;
  if (!audio) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  // output_format 为 url 时返回链接；部分账户仍返回十六进制音频，这里兼容转换为 data URL。
  const resultUrl = /^https?:\/\//.test(audio) ? audio : `data:audio/mpeg;base64,${hexToBase64(audio)}`;
  const durationMs = result.data.extra_info?.music_duration;
  return { ok: true, data: { resultUrl, ...(typeof durationMs === "number" ? { durationSec: Math.round(durationMs / 1000) } : {}) } };
}

/* ---------------- 视频：通义万相 ---------------- */

const WANX_VIDEO_SIZE: Record<VideoProxyRequestBody["aspectRatio"], string> = {
  "9:16": "720*1280",
  "16:9": "1280*720"
};

/** 提交文生视频任务，返回上游 task_id。 */
export async function submitVideo(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  body: VideoProxyRequestBody
): Promise<UpstreamResult<string>> {
  if (credentials.protocol !== "dashscope_wanx_video") {
    return { ok: false, error: buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持视频生成" }) };
  }
  return dashscopeSubmit(ctx, credentials, "/services/aigc/video-generation/video-synthesis", {
    input: { prompt: body.prompt },
    parameters: { size: WANX_VIDEO_SIZE[body.aspectRatio] }
  });
}

export type VideoPollOutcome = { status: "running" } | { status: "succeeded"; videoUrl: string };

/** 查询一次视频任务；失败时返回映射后的错误。 */
export async function pollVideo(
  ctx: UpstreamContext,
  credentials: ByokEndpointCredentials,
  taskId: string
): Promise<UpstreamResult<VideoPollOutcome>> {
  const task = await dashscopeGetTask(ctx, credentials, taskId);
  if (!task.ok) return task;
  if (task.data.task_status !== "SUCCEEDED") return { ok: true, data: { status: "running" } };
  if (!task.data.video_url) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  return { ok: true, data: { status: "succeeded", videoUrl: task.data.video_url } };
}
