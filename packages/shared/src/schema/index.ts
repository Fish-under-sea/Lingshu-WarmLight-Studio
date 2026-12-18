/**
 * 多租户实体接口。所有持久化记录都强制携带 tenantId、workspaceId 与 schemaVersion。
 * isDemoSample 是反幻觉字段：显式区分离线示例与真实 AI 产出。
 */

import { z } from "zod";

export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

export const DEFAULT_TENANT_SCOPE: TenantScope = {
  tenantId: "tenant_lingshu_local",
  workspaceId: "ws_shopkeeper_default"
};

export interface StoreProfileRecord extends TenantScope {
  storeProfileId: string;
  storeName: string;
  businessCategory: string;
  sellingPoints: string[];
  promoOfferText: string;
  addressAndContact: string;
  autoInjectToPrompts: boolean;
  updatedAt: string;
  schemaVersion: 1;
}

export type WorkbenchModuleKind =
  | "workbench_bundle"
  | "copywriting"
  | "mobile_slides"
  | "songwriting"
  | "douyin_15s_sop";

export const WORKBENCH_MODULE_KINDS: readonly WorkbenchModuleKind[] = [
  "workbench_bundle",
  "copywriting",
  "mobile_slides",
  "songwriting",
  "douyin_15s_sop"
];

export interface ProjectRecord extends TenantScope {
  projectId: string;
  storeProfileId?: string;
  moduleKind: WorkbenchModuleKind;
  titleZh: string;
  rawUserIdea: string;
  activeDraftVersionId: string;
  isDemoSample: boolean;
  createdAt: string;
  updatedAt: string;
  schemaVersion: 1;
}

export type SlideLayoutKind = "cover" | "bullets" | "story_quote" | "promo_price" | "contact_cta";

export interface SlidePageItem {
  pageIndex: number;
  layoutKind: SlideLayoutKind;
  headline: string;
  bodyLines: string[];
  highlightBadge?: string;
}

export type SlideAspectRatio = "9:16" | "16:9";
export type SlideThemeId = "festive_red" | "gold_trust" | "fresh_green" | "warm_orange";

export interface SlideDeckPayload {
  aspectRatio: SlideAspectRatio;
  themeId: SlideThemeId;
  slides: SlidePageItem[];
}

export interface DouyinStoryboardFrame {
  frameIndex: number;
  timeRangeLabel: string;
  whatToShootZh: string;
  whatToSayZh: string;
  visualPrompt?: string;
  previewAssetId?: string;
}

export interface DraftVersionRecord<TPayload = unknown> extends TenantScope {
  draftVersionId: string;
  projectId: string;
  versionNumber: number;
  changeReasonZh: string;
  isDemoSample: boolean;
  payload: TPayload;
  createdAt: string;
  schemaVersion: 1;
}

export type GeneratedAssetKind =
  | "cover_image"
  | "scene_image"
  | "slide_png_card"
  | "music_audio"
  | "video_clip";

export type GeneratedAssetMime = "image/png" | "image/jpeg" | "audio/mpeg" | "video/mp4";

export interface GeneratedAssetRecord extends TenantScope {
  assetId: string;
  projectId: string;
  draftVersionId: string;
  assetKind: GeneratedAssetKind;
  mimeType: GeneratedAssetMime;
  dataUrlOrRemoteUrl: string;
  isDemoSample: boolean;
  width?: number;
  height?: number;
  durationSec?: number;
  providerId: string;
  createdAt: string;
  schemaVersion: 1;
}

/** 顺口溜（配乐）草稿载荷。 */
export type JingleStyleId = "festive_gong" | "folk_story" | "catchy_short";

export interface JinglePayload {
  styleId: JingleStyleId;
  lyricsZh: string;
  musicStylePromptZh: string;
  musicAssetId?: string;
}

/** 口播文案草稿载荷。 */
export type CopyToneId = "shop_shout" | "douyin_live" | "wechat_group" | "craft_story";

export interface CopywritingPayload {
  toneId: CopyToneId;
  textZh: string;
}

/** 15 秒拍摄脚本草稿载荷。 */
export interface DouyinSopPayload {
  frames: DouyinStoryboardFrame[];
}

/** 创作工作台一键生成的组合载荷。 */
export interface WorkbenchBundlePayload {
  copy?: CopywritingPayload;
  deck?: SlideDeckPayload;
  sop?: DouyinSopPayload;
  jingle?: JinglePayload;
  coverImageAssetId?: string;
  sceneImageAssetId?: string;
}

/* ------------------------------------------------------------------ */
/* Zod 运行时校验器：用于校验 AI 返回的 JSON、导入的数据以及本地表单 */
/* ------------------------------------------------------------------ */


const nonEmpty = z.string().trim().min(1);

export const TenantScopeSchema = z.object({
  tenantId: nonEmpty,
  workspaceId: nonEmpty
});

export const StoreProfileSchema = TenantScopeSchema.extend({
  storeProfileId: nonEmpty,
  storeName: z.string().trim().max(40),
  businessCategory: z.string().trim().max(60),
  sellingPoints: z.array(z.string().trim().max(80)).max(8),
  promoOfferText: z.string().trim().max(120),
  addressAndContact: z.string().trim().max(120),
  autoInjectToPrompts: z.boolean(),
  updatedAt: nonEmpty,
  schemaVersion: z.literal(1)
});

export const SlidePageItemSchema = z.object({
  pageIndex: z.number().int().min(0),
  layoutKind: z.enum(["cover", "bullets", "story_quote", "promo_price", "contact_cta"]),
  headline: nonEmpty.max(40),
  bodyLines: z.array(z.string().trim().max(60)).max(6),
  highlightBadge: z.string().trim().max(16).optional()
});

export const SlideDeckPayloadSchema = z.object({
  aspectRatio: z.enum(["9:16", "16:9"]),
  themeId: z.enum(["festive_red", "gold_trust", "fresh_green", "warm_orange"]),
  slides: z.array(SlidePageItemSchema).min(1).max(8)
});

/** AI 只负责产出页面内容；比例与主题由界面决定。 */
export const SlideListFromModelSchema = z.object({
  slides: z.array(SlidePageItemSchema).min(1).max(8)
});

export const DouyinStoryboardFrameSchema = z.object({
  frameIndex: z.number().int().min(0),
  timeRangeLabel: nonEmpty.max(20),
  whatToShootZh: nonEmpty.max(120),
  whatToSayZh: nonEmpty.max(120),
  visualPrompt: z.string().trim().max(200).optional(),
  previewAssetId: z.string().optional()
});

export const DouyinStoryboardSchema = z.object({
  frames: z.array(DouyinStoryboardFrameSchema).min(3).max(6)
});

export const JingleFromModelSchema = z.object({
  lyricsZh: nonEmpty.max(400),
  musicStylePromptZh: nonEmpty.max(200)
});

export const ProjectRecordSchema = TenantScopeSchema.extend({
  projectId: nonEmpty,
  storeProfileId: z.string().optional(),
  moduleKind: z.enum(["workbench_bundle", "copywriting", "mobile_slides", "songwriting", "douyin_15s_sop"]),
  titleZh: nonEmpty,
  rawUserIdea: z.string(),
  activeDraftVersionId: z.string(),
  isDemoSample: z.boolean(),
  createdAt: nonEmpty,
  updatedAt: nonEmpty,
  schemaVersion: z.literal(1)
});
