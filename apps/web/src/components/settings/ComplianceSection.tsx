import { PROXY_VERSION } from "@lingshu/shared";
import { FileText, ShieldCheck } from "lucide-react";
import { useState } from "react";
import noticesSource from "../../../../../THIRD_PARTY_NOTICES.md?raw";
import { useCopy } from "../../copy/useCopy";
import { useAppearance } from "../../theme/AppearanceContext";
import { GlassButton } from "../glass/GlassButton";
import { GlassCard } from "../glass/GlassCard";
import { Sheet } from "../ui/Sheet";
import { NoticeMarkdown } from "./NoticeMarkdown";

/** 设置页「隐私与开源合规」卡片 + 第三方声明弹窗（直接渲染仓库根目录的 THIRD_PARTY_NOTICES.md）。 */
export function ComplianceSection() {
  const copy = useCopy();
  const { elderMode } = useAppearance();
  const [open, setOpen] = useState(false);

  return (
    <GlassCard title={copy.compliance.title} subtitle={copy.compliance.version(PROXY_VERSION)} className="ls-anim-rise">
      <ul className="flex flex-col gap-2">
        {copy.compliance.points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-label text-ink-2">
            <ShieldCheck aria-hidden="true" size={16} className="mt-[0.2em] shrink-0 text-ok" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <GlassButton
        className="mt-4"
        size={elderMode ? "lg" : "md"}
        block={elderMode}
        onClick={() => setOpen(true)}
        icon={<FileText aria-hidden="true" size={18} />}
      >
        {copy.compliance.open}
      </GlassButton>

      <Sheet open={open} onClose={() => setOpen(false)} title={copy.compliance.modalTitle} closeLabel={copy.common.close} size="lg">
        <NoticeMarkdown source={noticesSource} />
      </Sheet>
    </GlassCard>
  );
}
