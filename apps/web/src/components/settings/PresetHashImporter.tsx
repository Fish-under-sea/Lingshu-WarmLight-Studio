import type { ProviderCapability } from "@lingshu/shared";
import { useEffect, useState } from "react";
import { useCopy } from "../../copy/useCopy";
import { consumePresetFromLocationHash, importPresetSettings, type ByokSettings } from "../../gateway/credentials";
import { useAppearance } from "../../theme/AppearanceContext";
import { GlassButton } from "../glass/GlassButton";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";

/**
 * 处理分享链接里的 #preset=…：启动时读取并立即从地址栏抹掉，
 * 经用户确认后才写入本机配置，避免陌生链接静默覆盖已有 Key。
 */
export function PresetHashImporter() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const [pending, setPending] = useState<ByokSettings | null>(null);

  useEffect(() => {
    const result = consumePresetFromLocationHash();
    if (result === "absent") return;
    if (result === null) toast(copy.byok.hashInvalid, "warning");
    else setPending(result);
  }, []);

  const capabilities = pending
    ? (Object.keys(pending.endpoints) as ProviderCapability[]).map((capability) => copy.byok.capabilities[capability].title).join("、")
    : "";

  const confirm = () => {
    if (!pending) return;
    importPresetSettings(pending);
    setPending(null);
    toast(copy.byok.pasteImported, "success");
  };

  const btnSize = elderMode ? "lg" : "md";

  return (
    <Sheet
      open={pending !== null}
      onClose={() => setPending(null)}
      title={copy.byok.hashTitle}
      closeLabel={copy.common.close}
      footer={
        <>
          <GlassButton variant="primary" size={btnSize} onClick={confirm}>
            {copy.byok.hashConfirm}
          </GlassButton>
          <GlassButton size={btnSize} onClick={() => setPending(null)}>
            {copy.common.cancel}
          </GlassButton>
        </>
      }
    >
      <p className="pb-2 text-body text-ink-2">{copy.byok.hashBody(capabilities)}</p>
    </Sheet>
  );
}
