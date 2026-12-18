import Dexie, { type EntityTable } from "dexie";
import {
  DEFAULT_TENANT_SCOPE,
  type DraftVersionRecord,
  type GeneratedAssetRecord,
  type ProjectRecord,
  type StoreProfileRecord,
  type TenantScope
} from "@lingshu/shared";

/**
 * 本地多租户数据库 lingshu_db。
 * 所有表都建立 [tenantId+workspaceId] 复合索引；业务代码只能通过 scopedQuery 读写，禁止裸表全量查询。
 */
export class LingshuDatabase extends Dexie {
  storeProfiles!: EntityTable<StoreProfileRecord, "storeProfileId">;
  projects!: EntityTable<ProjectRecord, "projectId">;
  draftVersions!: EntityTable<DraftVersionRecord, "draftVersionId">;
  assets!: EntityTable<GeneratedAssetRecord, "assetId">;

  constructor() {
    super("lingshu_db");
    this.version(1).stores({
      storeProfiles: "storeProfileId, [tenantId+workspaceId]",
      projects: "projectId, [tenantId+workspaceId], [tenantId+workspaceId+updatedAt], moduleKind",
      draftVersions: "draftVersionId, [tenantId+workspaceId], projectId, [projectId+versionNumber]",
      assets: "assetId, [tenantId+workspaceId], projectId"
    });
  }
}

export const db = new LingshuDatabase();

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** 带租户作用域的查询入口：所有读写都必须经过这里。 */
export function scopedQuery(scope: TenantScope = DEFAULT_TENANT_SCOPE) {
  const key: [string, string] = [scope.tenantId, scope.workspaceId];
  const inScope = <T extends TenantScope>(record: T | undefined): T | undefined =>
    record && record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId ? record : undefined;

  return {
    scope,

    /** 当前工作区的作品，按更新时间倒序 */
    projectsNewestFirst(): Promise<ProjectRecord[]> {
      return db.projects
        .where("[tenantId+workspaceId+updatedAt]")
        .between([...key, Dexie.minKey], [...key, Dexie.maxKey])
        .reverse()
        .toArray();
    },

    projects() {
      return db.projects.where("[tenantId+workspaceId]").equals(key);
    },

    async project(projectId: string): Promise<ProjectRecord | undefined> {
      return inScope(await db.projects.get(projectId));
    },

    async putProject(record: ProjectRecord): Promise<void> {
      await db.projects.put({ ...record, ...scope });
    },

    /** 删除作品及其全部草稿与素材 */
    async deleteProject(projectId: string): Promise<void> {
      const project = inScope(await db.projects.get(projectId));
      if (!project) return;
      await db.transaction("rw", db.projects, db.draftVersions, db.assets, async () => {
        await db.draftVersions.where("projectId").equals(projectId).delete();
        await db.assets.where("projectId").equals(projectId).delete();
        await db.projects.delete(projectId);
      });
    },

    async storeProfile(): Promise<StoreProfileRecord | undefined> {
      return db.storeProfiles.where("[tenantId+workspaceId]").equals(key).first();
    },

    async putStoreProfile(record: StoreProfileRecord): Promise<void> {
      await db.storeProfiles.put({ ...record, ...scope });
    },

    async draftsOf(projectId: string): Promise<DraftVersionRecord[]> {
      const drafts = await db.draftVersions.where("projectId").equals(projectId).sortBy("versionNumber");
      return drafts.filter((draft) => draft.tenantId === scope.tenantId && draft.workspaceId === scope.workspaceId);
    },

    async draft(draftVersionId: string): Promise<DraftVersionRecord | undefined> {
      return inScope(await db.draftVersions.get(draftVersionId));
    },

    async putDraft(record: DraftVersionRecord): Promise<void> {
      await db.draftVersions.put({ ...record, ...scope });
    },

    async asset(assetId: string): Promise<GeneratedAssetRecord | undefined> {
      return inScope(await db.assets.get(assetId));
    },

    async putAsset(record: GeneratedAssetRecord): Promise<void> {
      await db.assets.put({ ...record, ...scope });
    }
  };
}

export type ScopedQuery = ReturnType<typeof scopedQuery>;
