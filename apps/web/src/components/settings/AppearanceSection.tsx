import { Check, Gauge, Sparkles } from "lucide-react";
import { useCopy } from "../../copy/useCopy";
import { useAppearance, type ElderFont, type GlassMode, type ThemePref } from "../../theme/AppearanceContext";
import { GlassCard } from "../glass/GlassCard";
import { Segmented } from "../ui/Segmented";
import { Switch } from "../ui/Switch";
import { useToast } from "../ui/Toast";

const GLASS_ORDER: GlassMode[] = ["liquid", "frost", "solid"];

/** 设置页「外观」与「长辈模式」两张卡片。 */
export function AppearanceSection() {
  const copy = useCopy();
  const toast = useToast();
  const { themePref, setThemePref, glassMode, setGlassMode, glassEngine, elderMode, setElderMode, elderFont, setElderFont } = useAppearance();

  const toggleElder = (on: boolean) => {
    setElderMode(on);
    toast(on ? copy.settings.elderOnToast : copy.settings.elderOffToast, "success");
  };

  return (
    <>
      <GlassCard title={copy.settings.elderTitle} className="ls-anim-rise">
        <div className="flex flex-col gap-3">
          <Switch checked={elderMode} onChange={toggleElder} label={copy.settings.elderSwitch} description={copy.settings.elderSwitchDesc} />
          {elderMode ? (
            <div className="flex flex-col gap-2">
              <span className="text-label font-semibold text-ink-2">{copy.settings.elderFontLabel}</span>
              <Segmented<ElderFont>
                ariaLabel={copy.settings.elderFontLabel}
                value={elderFont}
                onChange={setElderFont}
                options={[
                  { value: "large", label: copy.settings.elderFonts.large },
                  { value: "xl", label: copy.settings.elderFonts.xl }
                ]}
                block
              />
            </div>
          ) : null}
          <div className="rounded-btn bg-[color-mix(in_srgb,var(--accent)_7%,transparent)] p-3">
            <p className="mb-1.5 text-label font-semibold text-ink-2">{copy.settings.elderIncludesTitle}</p>
            <ul className="flex flex-col gap-1.5">
              {copy.settings.elderIncludes.map((line) => (
                <li key={line} className="flex items-start gap-2 text-label text-ink-2">
                  <Check aria-hidden="true" size={16} className="mt-[0.2em] shrink-0 text-accent" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </GlassCard>

      <GlassCard title={copy.settings.appearanceTitle} className="ls-anim-rise">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-label font-semibold text-ink-2">{copy.settings.themeLabel}</span>
            <Segmented<ThemePref>
              ariaLabel={copy.settings.themeLabel}
              value={themePref}
              onChange={setThemePref}
              options={[
                { value: "system", label: copy.settings.themes.system },
                { value: "light", label: copy.settings.themes.light },
                { value: "dark", label: copy.settings.themes.dark }
              ]}
              block
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-label font-semibold text-ink-2">{copy.settings.glassLabel}</span>
            <Segmented<GlassMode>
              ariaLabel={copy.settings.glassLabel}
              value={glassMode}
              onChange={setGlassMode}
              options={GLASS_ORDER.map((mode) => ({ value: mode, label: copy.settings.glassModes[mode] }))}
              block
            />
            <p className="text-caption text-ink-3">{copy.settings.glassDesc[glassMode]}</p>
            <p className="inline-flex items-center gap-1.5 text-caption text-ink-3">
              {glassEngine === "refract" ? <Sparkles aria-hidden="true" size={14} className="text-accent" /> : <Gauge aria-hidden="true" size={14} />}
              {elderMode ? copy.settings.glassElderNote : glassEngine === "refract" ? copy.settings.glassEngineRefract : copy.settings.glassEngineCss}
            </p>
          </div>
        </div>
      </GlassCard>
    </>
  );
}
