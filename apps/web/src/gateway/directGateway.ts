import {
  GatewayError,
  MUSIC_BODY_HINT,
  buildGatewayError,
  chatCompletion,
  generateImage,
  generateMusic,
  parseChatBody,
  parseImageBody,
  parseMusicBody,
  parseVideoBody,
  pollVideo,
  probeProvider,
  resolveCredentials,
  submitVideo,
  type AsyncMediaJobResult,
  type ByokEndpointCredentials,
  type ImageGenerateResult,
  type MissingKeyCode,
  type ProbeResponse,
  type ProviderCallContext,
  type TextGenerateResult,
  type UnifiedProviderGateway,
  type UpstreamContext,
  type UpstreamResult
} from "@lingshu/shared";

/**
 * App 内直连网关（安卓 App 使用）：不经过本地代理，直接调用服务商。
 * 服务商调用逻辑与 Node 代理共用 @lingshu/shared 的 upstream 模块；在 Capacitor 原生环境中
 * 全局 fetch 由原生 HTTP 接管，不受浏览器跨域限制。Key 只在内存中参与请求，不写日志。
 */

function upstreamOf(ctx: ProviderCallContext): UpstreamContext {
  return ctx.signal ? { signal: ctx.signal } : {};
}

function credentialsOf(ctx: ProviderCallContext, missing: MissingKeyCode): ByokEndpointCredentials {
  const resolved = resolveCredentials(ctx.credentials ?? {}, missing);
  if (!resolved.ok) throw new GatewayError(resolved.error);
  return resolved.credentials;
}

function unwrap<T>(result: UpstreamResult<T>): T {
  if (!result.ok) throw new GatewayError(result.error);
  return result.data;
}

/** App 内异步任务表：只保存任务状态，不保存任何密钥；随 App 进程结束而清空。 */
interface LocalJob {
  job: AsyncMediaJobResult;
  upstreamTaskId?: string;
}

function newJobId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function createDirectGateway(demo: UnifiedProviderGateway): UnifiedProviderGateway {
  const isDemo = (ctx: ProviderCallContext) => ctx.authMode === "demo_offline_mock";
  const jobs = new Map<string, LocalJob>();

  const update = (jobId: string, patch: Partial<Omit<AsyncMediaJobResult, "jobId">>) => {
    const record = jobs.get(jobId);
    if (record) record.job = { ...record.job, ...patch };
  };

  const findJob = (jobId: string): LocalJob => {
    const record = jobs.get(jobId);
    if (!record) throw new GatewayError(buildGatewayError("BAD_REQUEST", { httpStatus: 404, upstreamDetail: "任务不存在或已过期" }));
    return record;
  };

  return {
    text: {
      async generateText(ctx, request): Promise<TextGenerateResult> {
        if (isDemo(ctx)) return demo.text.generateText(ctx, request);
        const credentials = credentialsOf(ctx, "AUTH_KEY_MISSING");
        const body = parseChatBody({
          messages: [
            { role: "system", content: request.systemPrompt },
            { role: "user", content: request.userPrompt }
          ],
          temperature: request.temperature,
          maxTokens: request.maxTokens,
          responseFormat: request.responseFormat
        });
        if (!body) throw new GatewayError(buildGatewayError("BAD_REQUEST"));
        const data = unwrap(
          await chatCompletion(upstreamOf(ctx), credentials, body.messages, {
            ...(body.temperature !== undefined ? { temperature: body.temperature } : {}),
            ...(body.maxTokens !== undefined ? { maxTokens: body.maxTokens } : {}),
            ...(body.responseFormat !== undefined ? { responseFormat: body.responseFormat } : {})
          })
        );
        return { text: data.text, model: data.model, providerId: credentials.presetId, isDemoSample: false };
      }
    },
    image: {
      async generateImage(ctx, request): Promise<ImageGenerateResult> {
        if (isDemo(ctx)) return demo.image.generateImage(ctx, request);
        const credentials = credentialsOf(ctx, "IMAGE_KEY_NOT_SET");
        const body = parseImageBody(request);
        if (!body) throw new GatewayError(buildGatewayError("BAD_REQUEST"));
        const data = unwrap(await generateImage(upstreamOf(ctx), credentials, body));
        return { ...data, providerId: credentials.presetId, isDemoSample: false };
      }
    },
    music: {
      async submitMusic(ctx, request): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.music.submitMusic(ctx, request);
        const credentials = credentialsOf(ctx, "MUSIC_KEY_NOT_SET");
        if (credentials.protocol !== "minimax_music") {
          throw new GatewayError(buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持音乐生成" }));
        }
        const body = parseMusicBody(request);
        if (!body) throw new GatewayError(buildGatewayError("BAD_REQUEST", { upstreamDetail: MUSIC_BODY_HINT }));

        const job: AsyncMediaJobResult = { jobId: newJobId("music"), status: "running", providerId: credentials.presetId, isDemoSample: false };
        jobs.set(job.jobId, { job });
        // 整首生成耗时较长：后台执行，界面按 3 秒间隔轮询本地任务表
        void generateMusic({}, credentials, body).then(
          (result) =>
            update(
              job.jobId,
              result.ok
                ? {
                    status: "succeeded",
                    resultUrl: result.data.resultUrl,
                    mimeType: "audio/mpeg",
                    ...(result.data.durationSec !== undefined ? { durationSec: result.data.durationSec } : {})
                  }
                : { status: "failed", error: result.error }
            ),
          (error: unknown) => {
            console.warn("[lingshu] 配乐任务异常：", error instanceof Error ? error.name : "unknown");
            update(job.jobId, { status: "failed", error: buildGatewayError("UPSTREAM_ERROR") });
          }
        );
        return job;
      },
      async pollMusic(ctx, jobId): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.music.pollMusic(ctx, jobId);
        return findJob(jobId).job;
      }
    },
    video: {
      async submitVideo(ctx, request): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.video.submitVideo(ctx, request);
        const credentials = credentialsOf(ctx, "VIDEO_KEY_NOT_SET");
        const body = parseVideoBody(request);
        if (!body) throw new GatewayError(buildGatewayError("BAD_REQUEST"));
        const taskId = unwrap(await submitVideo(upstreamOf(ctx), credentials, body));
        const job: AsyncMediaJobResult = { jobId: newJobId("video"), status: "running", providerId: credentials.presetId, isDemoSample: false };
        jobs.set(job.jobId, { job, upstreamTaskId: taskId });
        return job;
      },
      async pollVideo(ctx, jobId): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.video.pollVideo(ctx, jobId);
        const record = findJob(jobId);
        if (record.job.status === "succeeded" || record.job.status === "failed" || !record.upstreamTaskId) return record.job;
        const credentials = credentialsOf(ctx, "VIDEO_KEY_NOT_SET");
        const polled = await pollVideo(upstreamOf(ctx), credentials, record.upstreamTaskId);
        if (!polled.ok) update(jobId, { status: "failed", error: polled.error });
        else if (polled.data.status === "succeeded") update(jobId, { status: "succeeded", resultUrl: polled.data.videoUrl, mimeType: "video/mp4" });
        return findJob(jobId).job;
      }
    }
  };
}

/** 设置页「测试连接」的直连版本。 */
export async function probeDirect(ctx: ProviderCallContext): Promise<ProbeResponse> {
  const credentials = credentialsOf(ctx, "AUTH_KEY_MISSING");
  return { ok: true, ...unwrap(await probeProvider(upstreamOf(ctx), credentials)) };
}
