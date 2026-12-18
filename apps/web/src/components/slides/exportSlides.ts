import JSZip from "jszip";
import { domToPng } from "modern-screenshot";

/** 导出倍率：360×640 → 1080×1920，640×360 → 1920×1080。 */
export const EXPORT_SCALE = 3;

/** 把单页海报节点渲染为 PNG Data URL（节点本身是未缩放的逻辑尺寸）。 */
export async function renderSlidePng(node: HTMLElement): Promise<string> {
  return domToPng(node, {
    scale: EXPORT_SCALE,
    width: node.offsetWidth,
    height: node.offsetHeight,
    style: { transform: "none" }
  });
}

function dataUrlToBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

/** 触发浏览器下载；Blob URL 在下一轮事件循环后释放。 */
export function triggerDownload(href: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  if (href.startsWith("blob:")) {
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
}

/** 文件名只保留中英文、数字与连字符，避免各系统非法字符。 */
export function safeFileStem(title: string): string {
  const stem = title.replace(/[^\p{Script=Han}\w-]+/gu, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  return stem.slice(0, 24) || "lingshu-poster";
}

/** 逐页渲染并打包为 ZIP（顺序渲染，避免手机端内存峰值）。 */
export async function exportSlidesZip(nodes: HTMLElement[], stem: string): Promise<Blob> {
  const zip = new JSZip();
  for (const [index, node] of nodes.entries()) {
    const png = await renderSlidePng(node);
    zip.file(`${stem}-${String(index + 1).padStart(2, "0")}.png`, dataUrlToBase64(png), { base64: true });
  }
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}
