import { Hono } from "hono";
import {
  MUSIC_BODY_HINT,
  buildGatewayError,
  generateMusic,
  parseMusicBody,
  type AsyncJobProxyResponse,
  type ByokEndpointCredentials,
  type MusicProxyRequestBody
} from "@lingshu/shared";
import { createJobStore } from "../jobs/jobStore.js";
import { extractByokHeaders, safeLog } from "../middleware/redactLogger.js";
import { PROXY_UPSTREAM, respondError } from "../upstream.js";

const musicJobs = createJobStore<Record<string, never>>("music");

async function runMusicJob(jobId: string, credentials: ByokEndpointCredentials, body: MusicProxyRequestBody) {
  musicJobs.update(jobId, { status: "running" });
  const result = await generateMusic(PROXY_UPSTREAM, credentials, body);
  if (!result.ok) {
    musicJobs.update(jobId, { status: "failed", error: result.error });
    return;
  }
  musicJobs.update(jobId, {
    status: "succeeded",
    resultUrl: result.data.resultUrl,
    mimeType: "audio/mpeg",
    ...(result.data.durationSec !== undefined ? { durationSec: result.data.durationSec } : {})
  });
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
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: MUSIC_BODY_HINT }));

  const job = musicJobs.create(extracted.credentials.presetId, {});
  void runMusicJob(job.jobId, extracted.credentials, body).catch((error: unknown) => {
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
