import { Hono } from "hono";
import { buildGatewayError, parseVideoBody, pollVideo, submitVideo, type AsyncJobProxyResponse } from "@lingshu/shared";
import { createJobStore } from "../jobs/jobStore.js";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import { PROXY_UPSTREAM, respondError } from "../upstream.js";

/** 只保存上游 task_id，不保存任何密钥；轮询时由前端重新携带请求头。 */
const videoJobs = createJobStore<{ upstreamTaskId: string }>("video");

export const videoRouter = new Hono();

/** 提交动态分镜视频任务（通义万相文生视频）。未配置 Key 时返回 VIDEO_KEY_NOT_SET，前端回退为静态分镜卡。 */
videoRouter.post("/", async (c) => {
  const extracted = extractByokHeaders(c, "VIDEO_KEY_NOT_SET");
  if (!extracted.ok) return respondError(c, extracted.error);
  const { credentials } = extracted;
  if (credentials.protocol !== "dashscope_wanx_video") {
    return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持视频生成" }));
  }
  const body = parseVideoBody(await c.req.json().catch(() => null));
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST"));

  const submitted = await submitVideo(PROXY_UPSTREAM, credentials, body);
  if (!submitted.ok) return respondError(c, submitted.error);

  const job = videoJobs.create(credentials.presetId, { upstreamTaskId: submitted.data });
  const response: AsyncJobProxyResponse = { ok: true, job: videoJobs.update(job.jobId, { status: "running" }) ?? job };
  return c.json(response, 202);
});

videoRouter.get("/:jobId", async (c) => {
  const record = videoJobs.get(c.req.param("jobId"));
  if (!record) {
    return respondError(c, buildGatewayError("BAD_REQUEST", { httpStatus: 404, upstreamDetail: "任务不存在或已过期" }));
  }
  if (record.job.status === "succeeded" || record.job.status === "failed") {
    const done: AsyncJobProxyResponse = { ok: true, job: record.job };
    return c.json(done);
  }

  const extracted = extractByokHeaders(c, "VIDEO_KEY_NOT_SET");
  if (!extracted.ok) return respondError(c, extracted.error);

  const polled = await pollVideo(PROXY_UPSTREAM, extracted.credentials, record.meta.upstreamTaskId);
  let job = record.job;
  if (!polled.ok) job = videoJobs.update(job.jobId, { status: "failed", error: polled.error }) ?? job;
  else if (polled.data.status === "succeeded") {
    job = videoJobs.update(job.jobId, { status: "succeeded", resultUrl: polled.data.videoUrl, mimeType: "video/mp4" }) ?? job;
  }
  const response: AsyncJobProxyResponse = { ok: true, job };
  return c.json(response);
});
