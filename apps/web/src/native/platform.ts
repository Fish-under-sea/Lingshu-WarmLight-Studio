import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/** 是否运行在安卓 App（Capacitor 原生壳）中。 */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("读取文件失败"));
    reader.readAsDataURL(blob);
  });
}

export type ShareOutcome = "shared" | "cancelled";

/**
 * App 内交付文件：写入 App 缓存目录后打开系统分享面板（可保存到相册、发微信等）。
 * 用户关闭分享面板视为取消，不算失败。
 */
export async function shareFileNative(file: { filename: string; data: string | Blob; title: string }): Promise<ShareOutcome> {
  const base64 = typeof file.data === "string" ? file.data.slice(file.data.indexOf(",") + 1) : await blobToBase64(file.data);
  const written = await Filesystem.writeFile({ path: `exports/${file.filename}`, data: base64, directory: Directory.Cache, recursive: true });
  try {
    await Share.share({ title: file.title, files: [written.uri], dialogTitle: file.title });
    return "shared";
  } catch (error) {
    if (error instanceof Error && /cancel/i.test(error.message)) return "cancelled";
    throw error;
  }
}
