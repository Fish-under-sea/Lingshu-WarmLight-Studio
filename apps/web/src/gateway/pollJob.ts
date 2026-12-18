import { GatewayError, buildGatewayError, type AsyncMediaJobResult } from "@lingshu/shared";

/** 可被 AbortSignal 打断的等待。 */
export function abortableWait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("已取消", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("已取消", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export interface PollJobOptions {
  submit: () => Promise<AsyncMediaJobResult>;
  poll: (jobId: string) => Promise<AsyncMediaJobResult>;
  signal: AbortSignal;
  /** 轮询间隔，默认 3 秒 */
  intervalMs?: number;
  /** 总等待上限，默认 5 分钟；超时抛 UPSTREAM_TIMEOUT */
  timeoutMs?: number;
  onProgress?: (job: AsyncMediaJobResult, elapsedSec: number) => void;
}

/**
 * 异步媒体任务（音乐 / 视频）的统一提交 + 轮询流程。
 * 成功返回带 resultUrl 的任务；失败时抛出服务端给出的 GatewayError，超时抛 UPSTREAM_TIMEOUT。
 */
export async function pollAsyncJob({
  submit,
  poll,
  signal,
  intervalMs = 3000,
  timeoutMs = 300_000,
  onProgress
}: PollJobOptions): Promise<AsyncMediaJobResult & { resultUrl: string }> {
  const startedAt = Date.now();
  const elapsed = () => Math.round((Date.now() - startedAt) / 1000);
  let job = await submit();
  onProgress?.(job, elapsed());
  while (job.status === "queued" || job.status === "running") {
    if (Date.now() - startedAt > timeoutMs) {
      throw new GatewayError(buildGatewayError("UPSTREAM_TIMEOUT"));
    }
    await abortableWait(intervalMs, signal);
    job = await poll(job.jobId);
    onProgress?.(job, elapsed());
  }
  if (job.status === "failed") {
    throw new GatewayError(job.error ?? buildGatewayError("UPSTREAM_ERROR"));
  }
  if (!job.resultUrl) {
    throw new GatewayError(buildGatewayError("UPSTREAM_BAD_RESPONSE"));
  }
  return { ...job, resultUrl: job.resultUrl };
}
