import { randomUUID } from "node:crypto";
import type { AsyncMediaJobResult } from "@lingshu/shared";

export interface JobRecord<TMeta> {
  job: AsyncMediaJobResult;
  /** 只允许保存不含密钥的上游任务信息，例如上游 task_id */
  meta: TMeta;
  expiresAt: number;
}

export interface JobStore<TMeta> {
  create(providerId: string, meta: TMeta): AsyncMediaJobResult;
  get(jobId: string): JobRecord<TMeta> | undefined;
  update(jobId: string, patch: Partial<Omit<AsyncMediaJobResult, "jobId">>): AsyncMediaJobResult | undefined;
  size(): number;
  dispose(): void;
}

const DEFAULT_TTL_MS = 30 * 60 * 1000;

/**
 * 内存任务表：只缓存不含密钥的任务状态，TTL 默认 30 分钟，到期自动清理。
 * 进程重启即丢失，符合「无状态代理」的定位。
 */
export function createJobStore<TMeta>(prefix: string, ttlMs: number = DEFAULT_TTL_MS): JobStore<TMeta> {
  const records = new Map<string, JobRecord<TMeta>>();

  const sweep = () => {
    const now = Date.now();
    for (const [jobId, record] of records) {
      if (record.expiresAt <= now) records.delete(jobId);
    }
  };
  const timer = setInterval(sweep, Math.min(ttlMs, 60_000));
  timer.unref();

  return {
    create(providerId, meta) {
      const job: AsyncMediaJobResult = {
        jobId: `${prefix}_${randomUUID()}`,
        status: "queued",
        providerId,
        isDemoSample: false
      };
      records.set(job.jobId, { job, meta, expiresAt: Date.now() + ttlMs });
      return job;
    },
    get(jobId) {
      const record = records.get(jobId);
      if (!record) return undefined;
      if (record.expiresAt <= Date.now()) {
        records.delete(jobId);
        return undefined;
      }
      return record;
    },
    update(jobId, patch) {
      const record = records.get(jobId);
      if (!record) return undefined;
      record.job = { ...record.job, ...patch };
      return record.job;
    },
    size() {
      sweep();
      return records.size;
    },
    dispose() {
      clearInterval(timer);
      records.clear();
    }
  };
}
