/**
 * 3 套 100% 净室原创的开箱示例模板。全部为本项目团队 2026 年原创，
 * 店名、人物与优惠均为虚构示例，可直接商用。
 */

import type {
  CopyToneId,
  DouyinStoryboardFrame,
  JingleStyleId,
  SlidePageItem,
  SlideThemeId,
  StoreProfileRecord
} from "../schema/index.js";
import type { TemplateProvenanceMeta } from "./provenance.js";

export type StoreSample = Pick<
  StoreProfileRecord,
  "storeName" | "businessCategory" | "sellingPoints" | "promoOfferText" | "addressAndContact"
>;

export interface StarterSeedBundle {
  provenance: TemplateProvenanceMeta;
  titleZh: string;
  /** 一键试玩气泡上显示的短标签 */
  chipLabelZh: string;
  rawUserIdea: string;
  storeSample: StoreSample;
  copyToneId: CopyToneId;
  spokenScriptZh: string;
  slideThemeId: SlideThemeId;
  slides: SlidePageItem[];
  jingleStyleId: JingleStyleId;
  jingleLyricsZh: string;
  jingleMusicPromptZh: string;
  douyin15sSop: DouyinStoryboardFrame[];
}

const ATTRIBUTION = "Lingshu WarmLight Studio (lingshu) Clean-Room Original (2026)";
const CREATED_AT = "2026-12-17T00:00:00.000Z";

export const STARTER_SEED_TEMPLATES: readonly StarterSeedBundle[] = [
  {
    provenance: {
      templateId: "tpl_fresh_meat_promo_01",
      commercialSafe: true,
      licenseId: "CleanRoom-Original",
      authorOrAttribution: ATTRIBUTION,
      createdAt: CREATED_AT,
      derivedFrom: []
    },
    titleZh: "老张社区鲜肉铺 · 周末特惠",
    chipLabelZh: "鲜肉熟食店周末特价",
    rawUserIdea: "周末土猪肉特惠，五花肉前腿肉都有，买满 50 元送一把香葱，帮我做一套发抖音的宣传。",
    storeSample: {
      storeName: "老张社区鲜肉铺",
      businessCategory: "鲜肉与家常熟食",
      sellingPoints: ["每天清晨到货的本地土猪肉", "现场分切，肥瘦随您挑", "自家卤味每天下午出锅"],
      promoOfferText: "周六周日，买满 50 元送一把香葱",
      addressAndContact: "幸福里社区东门第 3 间 · 早 6 点到晚 7 点"
    },
    copyToneId: "douyin_live",
    spokenScriptZh:
      "街坊们早上好！我是幸福里东门的老张。今天清晨刚到的本地土猪肉，五花、前腿、排骨都在案板上，肥瘦您自己挑，我现场给您切。周六周日买满五十块，送您一把香葱，回家炒个回锅肉正合适。下午三点自家卤味出锅，想吃的早点来！",
    slideThemeId: "festive_red",
    slides: [
      { pageIndex: 0, layoutKind: "cover", headline: "老张鲜肉铺 周末特惠", bodyLines: ["清晨到货 本地土猪肉"], highlightBadge: "周末两天" },
      { pageIndex: 1, layoutKind: "bullets", headline: "为什么街坊都来老张家", bodyLines: ["每天清晨新鲜到货", "现场分切 肥瘦随您挑", "自家卤味下午出锅"] },
      { pageIndex: 2, layoutKind: "promo_price", headline: "买满 50 元", bodyLines: ["送一把香葱", "仅限周六周日"], highlightBadge: "满额有礼" },
      { pageIndex: 3, layoutKind: "contact_cta", headline: "幸福里社区东门第 3 间", bodyLines: ["早 6 点到晚 7 点", "来晚了五花就没啦"] }
    ],
    jingleStyleId: "festive_gong",
    jingleLyricsZh:
      "老张肉铺开门早，土猪鲜肉品质好；\n肥瘦随您挑着切，回家炒菜味道妙；\n周末买满五十块，香葱一把送到手；\n幸福里东第三间，街坊邻居都来瞧！",
    jingleMusicPromptZh: "喜庆锣鼓快板风，节奏明快，男声吆喝，适合菜市场门口循环播放",
    douyin15sSop: [
      { frameIndex: 0, timeRangeLabel: "0–3 秒", whatToShootZh: "近景拍刀落在五花肉上，切开的瞬间", whatToSayZh: "清晨刚到的土猪肉，您看这层次！" },
      { frameIndex: 1, timeRangeLabel: "4–11 秒", whatToShootZh: "老板拿起前腿和排骨展示，再拍案板全景", whatToSayZh: "五花、前腿、排骨都有，肥瘦您挑，现场给您切。" },
      { frameIndex: 2, timeRangeLabel: "12–15 秒", whatToShootZh: "老板举起一把香葱对镜头，背后是店招", whatToSayZh: "周末满五十送香葱，幸福里东门老张家等您！" }
    ]
  },
  {
    provenance: {
      templateId: "tpl_agri_cherry_direct_02",
      commercialSafe: true,
      licenseId: "CleanRoom-Original",
      authorOrAttribution: ATTRIBUTION,
      createdAt: CREATED_AT,
      derivedFrom: []
    },
    titleZh: "烟台老王果园 · 树熟大樱桃现摘直发",
    chipLabelZh: "果园大樱桃现摘直发",
    rawUserIdea: "烟台自家果园的大樱桃熟了，现摘现发，买三斤送一斤，帮我写宣传词和海报。",
    storeSample: {
      storeName: "烟台老王果园",
      businessCategory: "自家果园直发",
      sellingPoints: ["树上自然熟透再摘", "当天采摘当天冷链发出", "个大肉厚，一颗一颗挑过"],
      promoOfferText: "买三斤送一斤，坏果包赔",
      addressAndContact: "山东烟台福山区 · 微信同号下单"
    },
    copyToneId: "wechat_group",
    spokenScriptZh:
      "各位群里的朋友，烟台老王家的樱桃熟啦！都是在树上自然熟透了才摘，今天摘今天走冷链，个头大、肉厚、甜里带点酸。这一波买三斤送一斤，路上压坏的照片发我，坏几颗赔几颗。要的朋友直接在群里接龙，写上斤数和地址就行。",
    slideThemeId: "fresh_green",
    slides: [
      { pageIndex: 0, layoutKind: "cover", headline: "烟台树熟大樱桃", bodyLines: ["今天摘 今天发"], highlightBadge: "产地直发" },
      { pageIndex: 1, layoutKind: "story_quote", headline: "等它在树上红透了才摘", bodyLines: ["老王种樱桃二十年", "不催熟 不早摘"] },
      { pageIndex: 2, layoutKind: "promo_price", headline: "买三斤送一斤", bodyLines: ["冷链到家", "坏果拍照包赔"], highlightBadge: "限时活动" },
      { pageIndex: 3, layoutKind: "contact_cta", headline: "群里接龙下单", bodyLines: ["写上斤数和地址", "微信同号"] }
    ],
    jingleStyleId: "folk_story",
    jingleLyricsZh:
      "福山坡上樱桃红，老王守了二十冬；\n不催不赶自然熟，一颗一颗甜心中；\n今早摘下今天走，冷链送到您家中；\n买三送一请接龙，坏了几颗包赔清！",
    jingleMusicPromptZh: "亲切民谣故事风，木吉他伴奏，温暖男声，节奏舒缓，像在果园里聊天",
    douyin15sSop: [
      { frameIndex: 0, timeRangeLabel: "0–3 秒", whatToShootZh: "仰拍挂满樱桃的枝头，手伸进画面摘下一串", whatToSayZh: "这就是树上红透了才摘的樱桃！" },
      { frameIndex: 1, timeRangeLabel: "4–11 秒", whatToShootZh: "掰开一颗给特写看果肉，再拍装箱打冷链", whatToSayZh: "个大肉厚，今天摘今天就冷链发出去。" },
      { frameIndex: 2, timeRangeLabel: "12–15 秒", whatToShootZh: "老王捧着一箱樱桃对镜头笑", whatToSayZh: "买三斤送一斤，评论区留言我来安排！" }
    ]
  },
  {
    provenance: {
      templateId: "tpl_tea_wellness_03",
      commercialSafe: true,
      licenseId: "CleanRoom-Original",
      authorOrAttribution: ATTRIBUTION,
      createdAt: CREATED_AT,
      derivedFrom: []
    },
    titleZh: "陈姐草本暖茶铺 · 秋冬红枣桂圆暖身饮",
    chipLabelZh: "社区养生茶铺新品宣传",
    rawUserIdea: "茶铺秋冬新品红枣桂圆暖身饮上市，第二杯半价，想发个抖音和朋友圈。",
    storeSample: {
      storeName: "陈姐草本暖茶铺",
      businessCategory: "社区草本茶饮",
      sellingPoints: ["红枣桂圆每天现煮", "少糖可选，老人小孩都能喝", "自带杯子减两元"],
      promoOfferText: "新品上市，第二杯半价",
      addressAndContact: "春晖路 18 号社区菜场旁 · 上午 9 点到晚上 9 点"
    },
    copyToneId: "craft_story",
    spokenScriptZh:
      "天一冷，我就想给街坊们煮一锅热乎的。新品红枣桂圆暖身饮，红枣和桂圆每天早上现煮，甜味可以选少糖，家里老人孩子都能喝。新品上市这几天，第二杯半价，自己带杯子再减两块钱。春晖路菜场旁边，陈姐等您来暖暖手。",
    slideThemeId: "warm_orange",
    slides: [
      { pageIndex: 0, layoutKind: "cover", headline: "红枣桂圆暖身饮", bodyLines: ["秋冬新品 每天现煮"], highlightBadge: "新品上市" },
      { pageIndex: 1, layoutKind: "bullets", headline: "陈姐的三个讲究", bodyLines: ["红枣桂圆每天现煮", "少糖可选 老少皆宜", "自带杯子减两元"] },
      { pageIndex: 2, layoutKind: "promo_price", headline: "第二杯半价", bodyLines: ["约上家人一起喝", "新品上市期间有效"], highlightBadge: "暖心价" },
      { pageIndex: 3, layoutKind: "contact_cta", headline: "春晖路 18 号 菜场旁", bodyLines: ["上午 9 点到晚上 9 点", "陈姐等您来暖暖手"] }
    ],
    jingleStyleId: "catchy_short",
    jingleLyricsZh:
      "天冷了，喝点暖，红枣桂圆一大碗；\n每天现煮少糖选，老人孩子都喜欢；\n第二杯，打半价，带上杯子再减钱；\n春晖路上菜场边，陈姐茶铺暖心田！",
    jingleMusicPromptZh: "轻快洗脑短视频风，女声，拍手节奏，旋律简单重复，适合 15 秒背景音乐",
    douyin15sSop: [
      { frameIndex: 0, timeRangeLabel: "0–3 秒", whatToShootZh: "热气腾腾的锅盖掀开，红枣桂圆在锅里翻滚", whatToSayZh: "天冷了，来一杯现煮的红枣桂圆！" },
      { frameIndex: 1, timeRangeLabel: "4–11 秒", whatToShootZh: "陈姐舀进杯子，递给一位顾客，顾客双手捧杯", whatToSayZh: "每天早上现煮，可以选少糖，老人孩子都能喝。" },
      { frameIndex: 2, timeRangeLabel: "12–15 秒", whatToShootZh: "两杯并排放在柜台，镜头拉远露出店招", whatToSayZh: "新品第二杯半价，春晖路菜场旁等您！" }
    ]
  }
];
