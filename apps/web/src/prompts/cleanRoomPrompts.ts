import type { CopyToneId, JingleStyleId, StoreProfileRecord, TextGenerateRequest } from "@lingshu/shared";
import { SECTION, formatStoreBlock, taskMarker } from "./taskTag";

/**
 * 100% 净室编写的中文商业口语 Prompt 模板库。
 * 共同约束：短句口语、真实可信、遵守《广告法》（禁用极限词）、自动融合店铺资料。
 */

type StoreInput = Pick<StoreProfileRecord, "storeName" | "businessCategory" | "sellingPoints" | "promoOfferText" | "addressAndContact">;

const AD_LAW_RULES =
  "严格遵守《中华人民共和国广告法》：不得使用「最」「第一」「顶级」「极品」「国家级」「100%」「绝对」「万能」等极限或绝对化用语，不得虚构功效、价格与销量，不得贬低同行。";

const STYLE_RULES = "使用地道的中文口语短句，每句不超过 20 个字，读起来顺口，像店主本人在说话。不要使用表情符号和 Markdown 标记。";

export const COPY_TONES: Record<CopyToneId, { labelZh: string; guide: string }> = {
  shop_shout: { labelZh: "门店促销吆喝", guide: "像在店门口招呼街坊，热情、节奏快、重复关键优惠。" },
  douyin_live: { labelZh: "抖音真人口播", guide: "适合 30 秒内对着手机说完：开头 3 秒抓人，中间讲清好在哪，结尾喊人到店或下单。" },
  wechat_group: { labelZh: "微信群接龙团购", guide: "像在熟人群里发通知：亲切、信息清楚，结尾说明怎么接龙下单。" },
  craft_story: { labelZh: "良心手艺故事", guide: "用一个小故事讲手艺和用心，语气温暖真诚，最后自然带出优惠。" }
};

export const JINGLE_STYLES: Record<JingleStyleId, { labelZh: string; guide: string }> = {
  festive_gong: { labelZh: "喜庆锣鼓热闹风", guide: "快板节奏，七字句为主，铿锵有力，适合门口循环播放。" },
  folk_story: { labelZh: "亲切民谣故事风", guide: "像唱给老朋友听，句子舒缓，带一点画面感。" },
  catchy_short: { labelZh: "轻快洗脑抖音风", guide: "短句、重复、好记，适合作为 15 秒背景音乐。" }
};

function storeSection(store: StoreInput | null | undefined): string {
  return store && store.storeName.trim() ? formatStoreBlock(store) : `${SECTION.store}\n（未填写，按需求内容撰写，不要编造店名和地址）`;
}

export interface CopywritingPromptInput {
  idea: string;
  toneId: CopyToneId;
  store?: StoreInput | null;
  /** 改稿时传入原稿与改稿要求 */
  draft?: string;
  revise?: string;
}

export function buildCopywritingPrompt(input: CopywritingPromptInput): TextGenerateRequest {
  const tone = COPY_TONES[input.toneId];
  const isRevision = Boolean(input.draft && input.revise);
  const systemPrompt = [
    taskMarker("copywriting"),
    "你是一名擅长小生意宣传的中文文案编辑，帮店主写可以直接念出来、发出去的宣传词。",
    `文风：${tone.labelZh}。${tone.guide}`,
    STYLE_RULES,
    AD_LAW_RULES,
    "如果提供了店铺信息，要自然地带上店名、卖点、优惠与地址；没有提供的信息不要编造。",
    "只输出宣传词正文，不要标题、不要解释。字数控制在 80–180 字。"
  ].join("\n");
  const userPrompt = [
    storeSection(input.store),
    SECTION.idea,
    input.idea.trim(),
    ...(isRevision ? [SECTION.draft, input.draft?.trim() ?? "", SECTION.revise, input.revise?.trim() ?? ""] : [])
  ].join("\n");
  return { systemPrompt, userPrompt, temperature: isRevision ? 0.7 : 0.85, maxTokens: 600, responseFormat: "text" };
}

export interface SlidesPromptInput {
  idea: string;
  store?: StoreInput | null;
  pageCount?: number;
}

export function buildSlidesJsonPrompt(input: SlidesPromptInput): TextGenerateRequest {
  const pages = Math.min(Math.max(input.pageCount ?? 4, 3), 6);
  const systemPrompt = [
    taskMarker("slides_json"),
    "你是手机竖屏海报的排版文案编辑，为店铺生成一组可以左右滑动的宣传海报页。",
    STYLE_RULES,
    AD_LAW_RULES,
    `输出 ${pages} 页。第 1 页 layoutKind 必须为 "cover"，最后一页必须为 "contact_cta"，中间可用 "bullets" / "story_quote" / "promo_price"。`,
    "每页 headline 不超过 14 个字，bodyLines 1–3 行、每行不超过 16 个字，highlightBadge 可选、不超过 6 个字。",
    '只输出 JSON，不要任何解释，格式：{"slides":[{"pageIndex":0,"layoutKind":"cover","headline":"…","bodyLines":["…"],"highlightBadge":"…"}]}'
  ].join("\n");
  const userPrompt = [storeSection(input.store), SECTION.idea, input.idea.trim(), SECTION.options, `页数：${pages}`].join("\n");
  return { systemPrompt, userPrompt, temperature: 0.7, maxTokens: 900, responseFormat: "json" };
}

export interface JinglePromptInput {
  idea: string;
  styleId: JingleStyleId;
  store?: StoreInput | null;
  draft?: string;
  revise?: string;
}

export function buildJinglePrompt(input: JinglePromptInput): TextGenerateRequest {
  const style = JINGLE_STYLES[input.styleId];
  const isRevision = Boolean(input.draft && input.revise);
  const systemPrompt = [
    taskMarker("jingle_json"),
    "你是一名会写押韵顺口溜的民间歌词作者，为小店写宣传顺口溜，并给出配乐用的曲风描述。",
    `曲风：${style.labelZh}。${style.guide}`,
    "顺口溜写 4 句或 6 句，每句 7–9 个字，句尾押韵，用换行分隔；要带上店名或主打商品与优惠。",
    AD_LAW_RULES,
    "musicStylePromptZh 用一句话描述曲风、配器、人声与节奏，不超过 60 字。",
    '只输出 JSON，不要任何解释，格式：{"lyricsZh":"第一句\\n第二句…","musicStylePromptZh":"…"}'
  ].join("\n");
  const userPrompt = [
    storeSection(input.store),
    SECTION.idea,
    input.idea.trim(),
    ...(isRevision ? [SECTION.draft, input.draft?.trim() ?? "", SECTION.revise, input.revise?.trim() ?? ""] : [])
  ].join("\n");
  return { systemPrompt, userPrompt, temperature: 0.9, maxTokens: 600, responseFormat: "json" };
}

export interface Douyin15sPromptInput {
  idea: string;
  store?: StoreInput | null;
  /** 3 = 三段式行动卡（黄金前 3 秒 / 中间 4–11 秒 / 结尾 12–15 秒）；6 = 六格分镜 */
  frames: 3 | 6;
}

export function buildDouyin15sPrompt(input: Douyin15sPromptInput): TextGenerateRequest {
  const structure =
    input.frames === 3
      ? '3 段，timeRangeLabel 依次为 "0–3 秒"、"4–11 秒"、"12–15 秒"：第 1 段留住人，第 2 段秀真本事，第 3 段喊大家到店。'
      : "6 格，时间均匀覆盖 0–15 秒，timeRangeLabel 写成「x–y 秒」。";
  const systemPrompt = [
    taskMarker("sop_json"),
    "你是短视频拍摄指导，帮完全不会拍视频的店主用一部手机拍出 15 秒商业广告。",
    `结构：${structure}`,
    "whatToShootZh 用一句话说清镜头怎么拍（景别、动作、拍什么），不超过 40 字；whatToSayZh 是这一段嘴里念的台词，不超过 30 字。",
    STYLE_RULES,
    AD_LAW_RULES,
    '只输出 JSON，不要任何解释，格式：{"frames":[{"frameIndex":0,"timeRangeLabel":"0–3 秒","whatToShootZh":"…","whatToSayZh":"…","visualPrompt":"…"}]}'
  ].join("\n");
  const userPrompt = [
    storeSection(input.store),
    SECTION.idea,
    input.idea.trim(),
    SECTION.options,
    input.frames === 6 ? "6 格分镜" : "3 段行动卡"
  ].join("\n");
  return { systemPrompt, userPrompt, temperature: 0.75, maxTokens: 900, responseFormat: "json" };
}

/** 生图提示词：让文本模型把需求改写成适合生图模型的中文画面描述。 */
export function buildImagePromptRequest(idea: string, store?: StoreInput | null): TextGenerateRequest {
  const systemPrompt = [
    taskMarker("image_prompt"),
    "把用户的宣传需求改写成一句给 AI 生图模型的中文画面描述：主体商品、场景、光线、构图、风格。",
    "不要出现文字、Logo、人物肖像和品牌名；不超过 60 字；只输出这一句描述。"
  ].join("\n");
  const userPrompt = [storeSection(store), SECTION.idea, idea.trim()].join("\n");
  return { systemPrompt, userPrompt, temperature: 0.6, maxTokens: 200, responseFormat: "text" };
}
