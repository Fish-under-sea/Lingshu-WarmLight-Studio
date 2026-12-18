import type { StoreProfileRecord } from "@lingshu/shared";

/**
 * Prompt 与离线演示适配器之间的约定：
 * - systemPrompt 首行带任务标记 [lingshu-task:<task>]；
 * - userPrompt 中用固定的分节标题携带店铺信息、需求、原稿与改稿要求。
 * 演示适配器据此在本地生成与任务匹配的示例结果。
 */

export type PromptTask = "copywriting" | "slides_json" | "jingle_json" | "sop_json" | "image_prompt";

export function taskMarker(task: PromptTask): string {
  return `[lingshu-task:${task}]`;
}

export function readTaskMarker(systemPrompt: string): PromptTask | null {
  const match = systemPrompt.match(/\[lingshu-task:([a-z_]+)\]/);
  const task = match?.[1];
  return task === "copywriting" || task === "slides_json" || task === "jingle_json" || task === "sop_json" || task === "image_prompt"
    ? task
    : null;
}

export const SECTION = {
  store: "【店铺信息】",
  idea: "【需求】",
  draft: "【原稿】",
  revise: "【改稿要求】",
  options: "【参数】"
} as const;

type StoreFields = Pick<StoreProfileRecord, "storeName" | "businessCategory" | "sellingPoints" | "promoOfferText" | "addressAndContact">;

export function formatStoreBlock(store: StoreFields): string {
  return [
    SECTION.store,
    `店名：${store.storeName}`,
    `主营：${store.businessCategory}`,
    `卖点：${store.sellingPoints.join("；")}`,
    `优惠：${store.promoOfferText}`,
    `地址与联系方式：${store.addressAndContact}`
  ].join("\n");
}

/** 读取某个分节的正文（到下一个【】分节为止）。 */
export function readSection(text: string, title: string): string {
  const start = text.indexOf(title);
  if (start < 0) return "";
  const rest = text.slice(start + title.length);
  const next = rest.search(/\n【[^】]+】/);
  return (next >= 0 ? rest.slice(0, next) : rest).trim();
}

export function readStoreField(text: string, label: string): string {
  const block = readSection(text, SECTION.store);
  const line = block.split("\n").find((item) => item.startsWith(`${label}：`));
  return line ? line.slice(label.length + 1).trim() : "";
}
