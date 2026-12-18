import { AppearanceSection } from "../components/settings/AppearanceSection";
import { ByokSection } from "../components/settings/ByokSection";
import { ComplianceSection } from "../components/settings/ComplianceSection";
import { cx } from "../components/glass/Glass";
import { PageHeader } from "../components/ui/PageHeader";
import { useCopy } from "../copy/useCopy";
import { useAppearance } from "../theme/AppearanceContext";

/** 设置页（/settings）：外观、长辈模式、AI 服务（BYOK）与合规声明。 */
export function SettingsPage() {
  const copy = useCopy();
  const { elderMode } = useAppearance();
  return (
    <>
      <PageHeader title={copy.settings.title} subtitle={copy.settings.subtitle} />
      <div className={cx("grid items-start gap-4", !elderMode && "lg:grid-cols-2")}>
        <div className="flex flex-col gap-4">
          <AppearanceSection />
        </div>
        <div className="flex flex-col gap-4">
          <ByokSection />
          <ComplianceSection />
        </div>
      </div>
    </>
  );
}
