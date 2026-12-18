import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useMemo, useState } from "react";
import type { DraftVersionRecord, ProjectRecord, WorkbenchModuleKind } from "@lingshu/shared";
import { db, newId, nowIso, scopedQuery } from "./dexie";

export interface CreateProjectInput<TPayload> {
  moduleKind: WorkbenchModuleKind;
  titleZh: string;
  rawUserIdea: string;
  payload: TPayload;
  isDemoSample: boolean;
  changeReasonZh: string;
  storeProfileId?: string;
}

/** 新建作品并写入第 1 版草稿，返回 projectId。 */
export async function createProjectWithDraft<TPayload>(input: CreateProjectInput<TPayload>): Promise<string> {
  const query = scopedQuery();
  const projectId = newId("proj");
  const draftVersionId = newId("draft");
  const createdAt = nowIso();
  await db.transaction("rw", db.projects, db.draftVersions, async () => {
    await query.putDraft({
      ...query.scope,
      draftVersionId,
      projectId,
      versionNumber: 1,
      changeReasonZh: input.changeReasonZh,
      isDemoSample: input.isDemoSample,
      payload: input.payload,
      createdAt,
      schemaVersion: 1
    });
    const project: ProjectRecord = {
      ...query.scope,
      projectId,
      moduleKind: input.moduleKind,
      titleZh: input.titleZh,
      rawUserIdea: input.rawUserIdea,
      activeDraftVersionId: draftVersionId,
      isDemoSample: input.isDemoSample,
      createdAt,
      updatedAt: createdAt,
      schemaVersion: 1,
      ...(input.storeProfileId ? { storeProfileId: input.storeProfileId } : {})
    };
    await query.putProject(project);
  });
  return projectId;
}

export interface DraftRollbackApi<TPayload> {
  loading: boolean;
  project: ProjectRecord | undefined;
  drafts: DraftVersionRecord<TPayload>[];
  active: DraftVersionRecord<TPayload> | undefined;
  /** 当前激活版本号（无草稿时为 0） */
  versionNumber: number;
  canRollback: boolean;
  busy: boolean;
  /** 每次 AI 生成或用户改稿时调用：版本号递增并设为当前版本 */
  pushVersion: (payload: TPayload, changeReasonZh: string, isDemoSample: boolean) => Promise<DraftVersionRecord<TPayload> | undefined>;
  /** 立即切回上一版（版本号 - 1），无确认弹窗 */
  rollbackToPrevious: () => Promise<void>;
}

/**
 * 通用多版本草稿栈。版本历史完整保留：回退只移动 activeDraftVersionId，
 * 回退后再次改稿会以「当前最大版本号 + 1」继续追加。
 */
export function useDraftRollback<TPayload>(projectId: string | null | undefined): DraftRollbackApi<TPayload> {
  const query = useMemo(() => scopedQuery(), []);
  const [busy, setBusy] = useState(false);

  const project = useLiveQuery(() => (projectId ? query.project(projectId) : undefined), [projectId, query]);
  const drafts = useLiveQuery(
    async () => (projectId ? ((await query.draftsOf(projectId)) as DraftVersionRecord<TPayload>[]) : []),
    [projectId, query]
  );

  const loading = Boolean(projectId) && (project === undefined || drafts === undefined);
  const list = drafts ?? [];
  const active = project ? list.find((draft) => draft.draftVersionId === project.activeDraftVersionId) : undefined;
  const versionNumber = active?.versionNumber ?? 0;
  const canRollback = versionNumber >= 2 && list.some((draft) => draft.versionNumber === versionNumber - 1);

  const pushVersion = useCallback<DraftRollbackApi<TPayload>["pushVersion"]>(
    async (payload, changeReasonZh, isDemoSample) => {
      if (!projectId) return undefined;
      setBusy(true);
      try {
        return await db.transaction("rw", db.projects, db.draftVersions, async () => {
          const current = await query.project(projectId);
          if (!current) return undefined;
          const existing = await query.draftsOf(projectId);
          const nextNumber = existing.reduce((max, draft) => Math.max(max, draft.versionNumber), 0) + 1;
          const record: DraftVersionRecord<TPayload> = {
            ...query.scope,
            draftVersionId: newId("draft"),
            projectId,
            versionNumber: nextNumber,
            changeReasonZh,
            isDemoSample,
            payload,
            createdAt: nowIso(),
            schemaVersion: 1
          };
          await query.putDraft(record);
          await query.putProject({
            ...current,
            activeDraftVersionId: record.draftVersionId,
            // 只要出现过真实 AI 产出，作品就不再算作纯示例
            isDemoSample: current.isDemoSample && isDemoSample,
            updatedAt: record.createdAt
          });
          return record;
        });
      } finally {
        setBusy(false);
      }
    },
    [projectId, query]
  );

  const rollbackToPrevious = useCallback(async () => {
    if (!projectId) return;
    setBusy(true);
    try {
      await db.transaction("rw", db.projects, db.draftVersions, async () => {
        const current = await query.project(projectId);
        if (!current) return;
        const all = await query.draftsOf(projectId);
        const activeDraft = all.find((draft) => draft.draftVersionId === current.activeDraftVersionId);
        if (!activeDraft) return;
        const previous = all.find((draft) => draft.versionNumber === activeDraft.versionNumber - 1);
        if (!previous) return;
        await query.putProject({ ...current, activeDraftVersionId: previous.draftVersionId, updatedAt: nowIso() });
      });
    } finally {
      setBusy(false);
    }
  }, [projectId, query]);

  return {
    loading,
    project,
    drafts: list,
    active,
    versionNumber,
    canRollback,
    busy,
    pushVersion,
    rollbackToPrevious
  };
}
