import { Hono } from "hono";
import {
  buildGatewayError,
  type AsyncJobProxyResponse,
  type ByokEndpointCredentials,
  type GatewayErrorCode,
  type MusicProxyRequestBody
} from "@lingshu/shared";
import { createJobStore } from "../jobs/jobStore.js";
import { extractByokHeaders, safeLog } from "../middleware/redactLogger.js";
import { bearerHeaders, fetchUpstreamJson, respondError } from "../upstream.js";

/** 音乐生成通常需要 30–90 秒，单独放宽超时。 */
const MUSIC_TIMEOUT_MS = 180_000;

interface MiniMaxMusicResponse {
  data?: { audio?: string; status?: number };
  extra_info?: { music_duration?: number };
  base_resp?: { status_code?: number; status_msg?: string };
}

/** MiniMax base_resp.status_code 到统一错误码的映射。 */
function mapMiniMaxStatus(code: number): GatewayErrorCode {
  if (code === 1004 || code === 2049) return "AUTH_INVALID_KEY";
  if (code === 1008) return "QUOTA_EXHAUSTED";
  if (code === 1002 || code === 1039) return "RATE_LIMITED";
  if (code === 1026 || code === 1027) return "CONTENT_FILTERED";
  if (code === 2013) return "BAD_REQUEST";
  return "UPSTREAM_ERROR";
}

const musicJobs = createJobStore<Record<string, never>>("music");

async function runMiniMaxMusic(jobId: string, credentials: ByokEndpointCredentials, body: MusicProxyRequestBody) {
  musicJobs.update(jobId, { status: "running" });
  const result = await fetchUpstreamJson<MiniMaxMusicResponse>(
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
  if (!result.ok) {
    musicJobs.update(jobId, { status: "failed", error: result.error });
    return;
  }

  const statusCode = result.data.base_resp?.status_code ?? 0;
  if (statusCode !== 0) {
    safeLog("warn", `MiniMax 返回业务错误码 ${statusCode}`);
    musicJobs.update(jobId, {
      status: "failed",
      error: buildGatewayError(mapMiniMaxStatus(statusCode), {
        upstreamDetail: String(result.data.base_resp?.status_msg ?? "").slice(0, 200)
      })
    });
    return;
  }

  const audio = result.data.data?.audio;
  if (!audio) {
    musicJobs.update(jobId, { status: "failed", error: buildGatewayError("UPSTREAM_BAD_RESPONSE") });
    return;
  }
  // output_format 为 url 时返回链接；部分账户仍返回十六进制音频，这里兼容转换为 data URL。
  const resultUrl = /^https?:\/\//.test(audio)
    ? audio
    : `data:audio/mpeg;base64,${Buffer.from(audio, "hex").toString("base64")}`;
  const durationMs = result.data.extra_info?.music_duration;
  musicJobs.update(jobId, {
    status: "succeeded",
    resultUrl,
    mimeType: "audio/mpeg",
    ...(typeof durationMs === "number" ? { durationSec: Math.round(durationMs / 1000) } : {})
  });
}

function parseMusicBody(raw: unknown): MusicProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { lyricsZh, stylePromptZh } = raw as Record<string, unknown>;
  if (typeof lyricsZh !== "string" || lyricsZh.trim().length < 10 || lyricsZh.length > 600) return null;
  if (typeof stylePromptZh !== "string" || stylePromptZh.trim().length < 4 || stylePromptZh.length > 300) return null;
  return { lyricsZh: lyricsZh.trim(), stylePromptZh: stylePromptZh.trim() };
}

export const musicRouter = new Hono();

/** 提交音乐生成任务：立即返回 jobId，前端每 3 秒轮询一次。 */
musicRouter.post("/", async (c) => {
  const extracted = extractByokHeaders(c, "MUSIC_KEY_NOT_SET");
  if (!extracted.ok) return respondError(c, extracted.error);
  if (extracted.credentials.protocol !== "minimax_music") {
    return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持音乐生成" }));
  }
  const body = parseMusicBody(await c.req.json().catch(() => null));
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "歌词需 10–600 字，曲风需 4–300 字" }));

  const job = musicJobs.create(extracted.credentials.presetId, {});
  void runMiniMaxMusic(job.jobId, extracted.credentials, body).catch((error: unknown) => {
    safeLog("error", `音乐任务异常：${error instanceof Error ? error.name : "unknown"}`);
    musicJobs.update(job.jobId, { status: "failed", error: buildGatewayError("UPSTREAM_ERROR") });
  });
  const response: AsyncJobProxyResponse = { ok: true, job };
  return c.json(response, 202);
});

musicRouter.get("/:jobId", (c) => {
  const record = musicJobs.get(c.req.param("jobId"));
  if (!record) {
    return respondError(c, buildGatewayError("BAD_REQUEST", { httpStatus: 404, upstreamDetail: "任务不存在或已过期" }));
  }
  const response: AsyncJobProxyResponse = { ok: true, job: record.job };
  return c.json(response);
});
