import {
  GatewayError,
  STARTER_SEED_TEMPLATES,
  buildGatewayError,
  type DouyinStoryboardFrame,
  type ImageGenerateResult,
  type SlidePageItem,
  type StarterSeedBundle,
  type TextGenerateResult,
  type UnifiedProviderGateway
} from "@lingshu/shared";
import { SECTION, readSection, readStoreField, readTaskMarker } from "../prompts/taskTag";

/**
 * 诚实的离线演示适配器（demo_offline_mock）。
 * 根据用户输入的关键词匹配最接近的内置示例，并把店铺资料中的店名、优惠、地址替换进去。
 * 所有结果恒为 isDemoSample: true，界面据此显示「内置示例」角标与琥珀色徽标。
 */

const DEMO_PROVIDER = "demo_offline_mock";
const KEYWORDS: Record<string, RegExp> = {
  tpl_fresh_meat_promo_01: /(肉|排骨|五花|卤|熟食|猪|牛|羊|鸡|鸭)/,
  tpl_agri_cherry_direct_02: /(樱桃|水果|果园|苹果|草莓|橙|梨|桃|葡萄|直发|产地|农)/,
  tpl_tea_wellness_03: /(茶|饮|红枣|桂圆|养生|咖啡|奶|暖身|汤)/
};

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function pickSeed(text: string): StarterSeedBundle {
  const fallback = STARTER_SEED_TEMPLATES[0] as StarterSeedBundle;
  return (
    STARTER_SEED_TEMPLATES.find((seed) => KEYWORDS[seed.provenance.templateId]?.test(text)) ?? fallback
  );
}

interface StoreOverride {
  name: string;
  promo: string;
  address: string;
}

function storeOverride(userPrompt: string): StoreOverride {
  return {
    name: readStoreField(userPrompt, "店名"),
    promo: readStoreField(userPrompt, "优惠"),
    address: readStoreField(userPrompt, "地址与联系方式")
  };
}

/** 把示例中的店名、优惠、地址替换为用户自己的店铺资料。 */
function personalize(text: string, seed: StarterSeedBundle, store: StoreOverride): string {
  let result = text;
  if (store.name) result = result.split(seed.storeSample.storeName).join(store.name);
  if (store.promo) result = result.split(seed.storeSample.promoOfferText).join(store.promo);
  if (store.address) result = result.split(seed.storeSample.addressAndContact).join(store.address);
  return result;
}

function reviseDemo(draft: string, instruction: string, store: StoreOverride, seed: StarterSeedBundle): string {
  const sentences = draft.split(/(?<=[。！？!?])/).filter((item) => item.trim());
  if (/喜庆|热闹/.test(instruction)) {
    return `热热闹闹好消息！${draft.replace(/。/g, "！")}走过路过别错过！`;
  }
  if (/短/.test(instruction)) {
    return sentences.slice(0, Math.max(2, Math.ceil(sentences.length / 2))).join("");
  }
  if (/优惠|突出/.test(instruction)) {
    const promo = store.promo || seed.storeSample.promoOfferText;
    return `重点来了：${promo}！${draft}再说一遍：${promo}，先到先得！`;
  }
  return draft;
}

function demoText(text: string): TextGenerateResult {
  return { text, model: "demo-sample", providerId: DEMO_PROVIDER, isDemoSample: true };
}

function sixFramesFrom(frames: DouyinStoryboardFrame[]): DouyinStoryboardFrame[] {
  const labels = ["0–2 秒", "2–4 秒", "4–8 秒", "8–11 秒", "11–13 秒", "13–15 秒"];
  return frames.flatMap((frame, index) => [
    { ...frame, frameIndex: index * 2, timeRangeLabel: labels[index * 2] ?? frame.timeRangeLabel },
    {
      frameIndex: index * 2 + 1,
      timeRangeLabel: labels[index * 2 + 1] ?? frame.timeRangeLabel,
      whatToShootZh: `换一个角度补拍：${frame.whatToShootZh}`,
      whatToSayZh: frame.whatToSayZh
    }
  ]);
}

/** 示例配图：纯本地 SVG 渐变插画，带「示例」水印。 */
function demoImageDataUrl(title: string, ratio: "9:16" | "16:9" | "1:1"): ImageGenerateResult {
  const [width, height] = ratio === "9:16" ? [720, 1280] : ratio === "16:9" ? [1280, 720] : [1024, 1024];
  const safeTitle = title.replace(/[<>&"']/g, "").slice(0, 14);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>
<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#FB923C'/><stop offset='0.55' stop-color='#EC4899'/><stop offset='1' stop-color='#6366F1'/></linearGradient>
<radialGradient id='s' cx='0.3' cy='0.25' r='0.6'><stop offset='0' stop-color='#FFF7ED' stop-opacity='0.75'/><stop offset='1' stop-color='#FFF7ED' stop-opacity='0'/></radialGradient></defs>
<rect width='100%' height='100%' fill='url(#g)'/><rect width='100%' height='100%' fill='url(#s)'/>
<circle cx='${width * 0.78}' cy='${height * 0.72}' r='${Math.min(width, height) * 0.22}' fill='#FFFFFF' fill-opacity='0.16'/>
<text x='50%' y='50%' text-anchor='middle' font-family='PingFang SC, Microsoft YaHei, sans-serif' font-size='${Math.round(width / 11)}' font-weight='800' fill='#FFFFFF'>${safeTitle}</text>
<text x='50%' y='${height - 48}' text-anchor='middle' font-family='PingFang SC, Microsoft YaHei, sans-serif' font-size='28' fill='#FFFFFF' fill-opacity='0.85'>内置示例配图 · 配置生图 Key 后生成实拍风格</text>
</svg>`;
  return {
    imageUrl: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    mimeType: "image/png",
    width,
    height,
    providerId: DEMO_PROVIDER,
    isDemoSample: true
  };
}

export function createDemoGateway(): UnifiedProviderGateway {
  return {
    text: {
      async generateText(ctx, request) {
        await wait(650 + Math.random() * 450, ctx.signal);
        const task = readTaskMarker(request.systemPrompt);
        const idea = readSection(request.userPrompt, SECTION.idea);
        const seed = pickSeed(`${idea}${readStoreField(request.userPrompt, "主营")}`);
        const store = storeOverride(request.userPrompt);

        switch (task) {
          case "slides_json": {
            const slides: SlidePageItem[] = seed.slides.map((slide) => ({
              ...slide,
              headline: personalize(slide.headline, seed, store),
              bodyLines: slide.bodyLines.map((line) => personalize(line, seed, store))
            }));
            return demoText(JSON.stringify({ slides }));
          }
          case "jingle_json":
            return demoText(
              JSON.stringify({
                lyricsZh: personalize(seed.jingleLyricsZh, seed, store),
                musicStylePromptZh: seed.jingleMusicPromptZh
              })
            );
          case "sop_json": {
            const frames = seed.douyin15sSop.map((frame) => ({
              ...frame,
              whatToSayZh: personalize(frame.whatToSayZh, seed, store)
            }));
            const wantSix = /6\s*格|六格|frames:\s*6/.test(readSection(request.userPrompt, SECTION.options));
            return demoText(JSON.stringify({ frames: wantSix ? sixFramesFrom(frames) : frames }));
          }
          case "image_prompt":
            return demoText(`${store.name || seed.storeSample.storeName}，${seed.storeSample.sellingPoints[0] ?? ""}，暖色自然光，商品特写，竖构图`);
          case "copywriting":
          default: {
            const draft = readSection(request.userPrompt, SECTION.draft);
            const instruction = readSection(request.userPrompt, SECTION.revise);
            if (draft && instruction) return demoText(reviseDemo(draft, instruction, store, seed));
            return demoText(personalize(seed.spokenScriptZh, seed, store));
          }
        }
      }
    },
    image: {
      async generateImage(ctx, request) {
        await wait(500, ctx.signal);
        return demoImageDataUrl(request.prompt.split(/[，,。]/)[0] ?? "示例", request.aspectRatio);
      }
    },
    music: {
      async submitMusic() {
        throw new GatewayError(buildGatewayError("MUSIC_KEY_NOT_SET"));
      },
      async pollMusic() {
        throw new GatewayError(buildGatewayError("MUSIC_KEY_NOT_SET"));
      }
    },
    video: {
      async submitVideo() {
        throw new GatewayError(buildGatewayError("VIDEO_KEY_NOT_SET"));
      },
      async pollVideo() {
        throw new GatewayError(buildGatewayError("VIDEO_KEY_NOT_SET"));
      }
    }
  };
}
