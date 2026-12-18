/** 复制文本：优先使用 Clipboard API，失败时回退为选区复制（兼容部分内置 WebView）。 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    console.warn("[lingshu] Clipboard API 不可用，改用选区复制：", error);
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (error) {
    console.warn("[lingshu] 选区复制失败：", error);
  } finally {
    textarea.remove();
  }
  return ok;
}
