import {
  STARTER_SEED_TEMPLATES,
  assertCommercialSafeProvenance,
  type DraftVersionRecord,
  type ProjectRecord,
  type StarterSeedBundle,
  type WorkbenchBundlePayload
} from "@lingshu/shared";
import { db, scopedQuery } from "./dexie";

/** 种子作品使用固定的时间戳，排在用户新作品之后。 */
const SEED_TIMESTAMP = "2026-12-17T00:00:00.000Z";

export function seedProjectId(templateId: string): string {
  return `seed_${templateId}`;
}

export function bundlePayloadFromSeed(seed: StarterSeedBundle): WorkbenchBundlePayload {
  return {
    copy: { toneId: seed.copyToneId, textZh: seed.spokenScriptZh },
    deck: { aspectRatio: "9:16", themeId: seed.slideThemeId, slides: seed.slides },
    sop: { frames: seed.douyin15sSop },
    jingle: { styleId: seed.jingleStyleId, lyricsZh: seed.jingleLyricsZh, musicStylePromptZh: seed.jingleMusicPromptZh }
  };
}

let seeding: Promise<number> | null = null;

/**
 * 首次启动时幂等写入 3 套示例作品（isDemoSample: true）。
 * 以确定性的 projectId 判断是否已存在，并发调用（如 React StrictMode 二次执行）共享同一个 Promise。
 * 返回本次新写入的数量。
 */
export function ensureSeedTemplatesLoaded(): Promise<number> {
  if (seeding) return seeding;
  const query = scopedQuery();
  seeding = db
    .transaction("rw", db.projects, db.draftVersions, async () => {
      let inserted = 0;
      for (const seed of STARTER_SEED_TEMPLATES) {
        assertCommercialSafeProvenance(seed.provenance);
        const projectId = seedProjectId(seed.provenance.templateId);
        if (await db.projects.get(projectId)) continue;

        const draftVersionId = `${projectId}_v1`;
        const draft: DraftVersionRecord<WorkbenchBundlePayload> = {
          ...query.scope,
          draftVersionId,
          projectId,
          versionNumber: 1,
          changeReasonZh: "内置示例",
          isDemoSample: true,
          payload: bundlePayloadFromSeed(seed),
          createdAt: SEED_TIMESTAMP,
          schemaVersion: 1
        };
        const project: ProjectRecord = {
          ...query.scope,
          projectId,
          moduleKind: "workbench_bundle",
          titleZh: seed.titleZh,
          rawUserIdea: seed.rawUserIdea,
          activeDraftVersionId: draftVersionId,
          isDemoSample: true,
          createdAt: SEED_TIMESTAMP,
          updatedAt: SEED_TIMESTAMP,
          schemaVersion: 1
        };
        await query.putDraft(draft);
        await query.putProject(project);
        inserted += 1;
      }
      return inserted;
    })
    .catch((error: unknown) => {
      seeding = null;
      throw error;
    });
  return seeding;
}
