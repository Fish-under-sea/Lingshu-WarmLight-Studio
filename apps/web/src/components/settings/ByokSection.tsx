import {
  DEFAULT_TENANT_SCOPE,
  findProviderPreset,
  presetsForCapability,
  type GatewayErrorPayload,
  type ProbeResponse,
  type ProviderCapability
} from "@lingshu/shared";
import { CheckCircle2, ChevronDown, ClipboardCopy, ClipboardPaste, Eye, EyeOff, KeyRound, PlugZap, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { useCopy } from "../../copy/useCopy";
import {
  defaultEndpointFor,
  encodePresetPayload,
  importPresetSettings,
  maskApiKey,
  parsePresetPayload,
  setDemoMode,
  toCredentials,
  updateEndpoint,
  type EndpointSetting
} from "../../gateway/credentials";
import { probeCredentials, toGatewayError, useGatewayContext } from "../../gateway/client";
import { useAppearance } from "../../theme/AppearanceContext";
import { copyText } from "../assist/clipboard";
import { PlainErrorCard } from "../assist/PlainErrorCard";
import { cx } from "../glass/Glass";
import { GlassButton } from "../glass/GlassButton";
import { GlassCard } from "../glass/GlassCard";
import { SelectField, TextAreaField, TextField } from "../ui/Field";
import { Switch } from "../ui/Switch";
import { useToast } from "../ui/Toast";

const CAPABILITIES: ProviderCapability[] = ["text", "image", "music", "video"];

type ProbeState = { kind: "idle" } | { kind: "running" } | { kind: "ok"; result: ProbeResponse } | { kind: "error"; error: GatewayErrorPayload };

/** 单个能力的服务商配置行：可折叠，含服务商、地址、模型、Key、测试与清除。 */
function EndpointEditor({ capability, defaultOpen }: { capability: ProviderCapability; defaultOpen: boolean }) {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { settings } = useGatewayContext();
  const saved = settings.endpoints[capability];
  const [open, setOpen] = useState(defaultOpen);
  const [form, setForm] = useState<EndpointSetting>(() => saved ?? defaultEndpointFor(capability));
  const [showKey, setShowKey] = useState(false);
  const [probe, setProbe] = useState<ProbeState>({ kind: "idle" });
  const panelId = useId();
  const preset = findProviderPreset(form.presetId);
  const btnSize = elderMode ? "lg" : "md";

  const patch = (next: Partial<EndpointSetting>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setProbe({ kind: "idle" });
  };

  const onPresetChange = (presetId: string) => {
    const nextPreset = findProviderPreset(presetId);
    patch({ presetId, baseUrl: nextPreset?.baseUrl ?? "", model: nextPreset?.defaultModel ?? "" });
  };

  const trimmed = (): EndpointSetting => ({
    presetId: form.presetId,
    baseUrl: form.baseUrl.trim(),
    model: form.model.trim(),
    apiKey: form.apiKey.trim()
  });

  const onSave = () => {
    const next = trimmed();
    if (!next.apiKey) {
      toast(copy.byok.needKey, "warning");
      return;
    }
    updateEndpoint(capability, next);
    toast(copy.byok.saved, "success");
  };

  const onClear = () => {
    updateEndpoint(capability, null);
    setForm(defaultEndpointFor(capability));
    setProbe({ kind: "idle" });
    toast(copy.byok.cleared, "success");
  };

  const onProbe = async () => {
    const next = trimmed();
    const credentials = toCredentials(capability, { demoMode: false, endpoints: { [capability]: next } });
    if (!credentials) {
      toast(copy.byok.needKey, "warning");
      return;
    }
    setProbe({ kind: "running" });
    try {
      const result = await probeCredentials({ authMode: "byok_local", tenant: DEFAULT_TENANT_SCOPE, credentials });
      setProbe({ kind: "ok", result });
    } catch (error) {
      setProbe({ kind: "error", error: toGatewayError(error).payload });
    }
  };

  return (
    <div className="lg lg-thin lg-flat rounded-btn" style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="ls-press flex min-h-btn w-full flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-2.5 text-left"
      >
        <span className="min-w-0 grow basis-[11em]">
          <span className="block text-body font-semibold text-ink">{copy.byok.capabilities[capability].title}</span>
          <span className="block text-caption text-ink-3">{copy.byok.capabilities[capability].desc}</span>
        </span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-2">
        <span
          className={cx(
            "rounded-pill px-2.5 py-0.5 text-caption font-bold",
            saved?.apiKey ? "bg-[var(--status-success-soft)] text-ok" : "bg-[color-mix(in_srgb,var(--ink-3)_14%,transparent)] text-ink-3"
          )}
        >
          {saved?.apiKey ? copy.byok.configured(maskApiKey(saved.apiKey)) : copy.byok.notConfigured}
        </span>
        <ChevronDown aria-hidden="true" size={18} className={cx("shrink-0 text-ink-3 transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open ? (
        <div id={panelId} className="flex flex-col gap-3 border-t border-[color-mix(in_srgb,var(--ink-3)_18%,transparent)] px-3.5 pb-3.5 pt-3">
          <SelectField
            label={copy.byok.providerLabel}
            value={form.presetId}
            onChange={(event) => onPresetChange(event.target.value)}
            options={presetsForCapability(capability).map((item) => ({ value: item.presetId, label: item.providerLabelZh }))}
            hint={preset?.hintZh}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={copy.byok.baseUrlLabel}
              value={form.baseUrl}
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder={preset?.baseUrl || "https://"}
              onChange={(event) => patch({ baseUrl: event.target.value })}
            />
            <TextField
              label={copy.byok.modelLabel}
              value={form.model}
              autoComplete="off"
              spellCheck={false}
              placeholder={preset?.defaultModel}
              onChange={(event) => patch({ model: event.target.value })}
            />
          </div>
          <div className="flex items-end gap-2">
            <TextField
              containerClassName="min-w-0 flex-1"
              label={copy.byok.apiKeyLabel}
              type={showKey ? "text" : "password"}
              value={form.apiKey}
              autoComplete="off"
              spellCheck={false}
              placeholder={copy.byok.apiKeyPlaceholder}
              hint={copy.byok.keyStorageNote}
              onChange={(event) => patch({ apiKey: event.target.value })}
            />
            <GlassButton
              variant="ghost"
              size={btnSize}
              className="mb-[calc(var(--fs-caption)*1.5+0.375rem)]"
              aria-label={showKey ? copy.byok.hideKey : copy.byok.showKey}
              onClick={() => setShowKey((value) => !value)}
              icon={showKey ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
            >
              {null}
            </GlassButton>
          </div>

          {probe.kind === "ok" ? (
            <p className="flex items-start gap-2 rounded-btn bg-[var(--status-success-soft)] px-3 py-2 text-label text-ok" role="status">
              <CheckCircle2 aria-hidden="true" size={18} className="mt-[0.1em] shrink-0" />
              {probe.result.checkLevel === "live_request" ? copy.byok.probeLive(probe.result.latencyMs) : copy.byok.probeFormat}
            </p>
          ) : null}
          {probe.kind === "error" ? <PlainErrorCard error={probe.error} onRetry={() => void onProbe()} /> : null}

          <div className="flex flex-wrap gap-2">
            <GlassButton variant="primary" size={btnSize} onClick={onSave} icon={<KeyRound aria-hidden="true" size={18} />}>
              {copy.byok.save}
            </GlassButton>
            <GlassButton
              size={btnSize}
              loading={probe.kind === "running"}
              onClick={() => void onProbe()}
              icon={<PlugZap aria-hidden="true" size={18} />}
            >
              {probe.kind === "running" ? copy.byok.probing : copy.byok.probe}
            </GlassButton>
            {saved ? (
              <GlassButton variant="ghost" size={btnSize} onClick={onClear} icon={<Trash2 aria-hidden="true" size={18} />}>
                {copy.byok.clear}
              </GlassButton>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** 粘贴配置口令卡（长辈模式下是开通 AI 的主入口）。 */
function PastePresetCard() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const [text, setText] = useState("");

  const onImport = () => {
    const parsed = parsePresetPayload(text);
    if (!parsed) {
      toast(copy.byok.pasteInvalid, "warning");
      return;
    }
    importPresetSettings(parsed);
    setText("");
    toast(copy.byok.pasteImported, "success");
  };

  return (
    <div className="flex flex-col gap-2">
      <TextAreaField
        label={copy.byok.pasteTitle}
        hint={copy.byok.pasteDesc}
        value={text}
        rows={elderMode ? 3 : 2}
        spellCheck={false}
        autoComplete="off"
        placeholder={copy.byok.pastePlaceholder}
        onChange={(event) => setText(event.target.value)}
        className="font-mono text-label"
      />
      <GlassButton
        variant={elderMode ? "primary" : "glass"}
        size={elderMode ? "lg" : "md"}
        block={elderMode}
        className={elderMode ? undefined : "self-start"}
        disabled={!text.trim()}
        onClick={onImport}
        icon={<ClipboardPaste aria-hidden="true" size={18} />}
      >
        {copy.byok.pasteImport}
      </GlassButton>
    </div>
  );
}

/** 设置页「AI 服务」卡片：运行状态、演示开关、各能力配置、口令导入导出。 */
export function ByokSection() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { settings, runtimeMode } = useGatewayContext();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const hasAnyKey = Object.values(settings.endpoints).some((endpoint) => endpoint?.apiKey);

  const onExport = async () => {
    const ok = await copyText(encodePresetPayload(settings));
    toast(ok ? copy.common.copied : copy.common.copyFailed, ok ? "success" : "warning");
  };

  const editors = (
    <div className="flex flex-col gap-2">
      {CAPABILITIES.map((capability) => (
        <EndpointEditor key={capability} capability={capability} defaultOpen={!elderMode && capability === "text" && !settings.endpoints.text?.apiKey} />
      ))}
    </div>
  );

  return (
    <GlassCard title={copy.byok.title} className="ls-anim-rise">
      <div className="flex flex-col gap-4">
        <p className="text-label leading-relaxed text-ink-2">{copy.byok.intro}</p>
        <p
          className={cx(
            "rounded-btn px-3 py-2 text-label font-semibold",
            runtimeMode === "live" ? "bg-[var(--status-success-soft)] text-ok" : "bg-[var(--status-warning-soft)] text-warn"
          )}
          role="status"
        >
          {runtimeMode === "live" ? copy.byok.statusLive : copy.byok.statusDemo}
        </p>

        {elderMode ? <PastePresetCard /> : null}

        <Switch checked={settings.demoMode} onChange={setDemoMode} label={copy.byok.demoSwitch} description={copy.byok.demoSwitchDesc} />

        {elderMode ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((value) => !value)}
              className="ls-press inline-flex min-h-btn items-center gap-2 self-start rounded-btn px-1 text-body font-semibold text-accent"
            >
              <ChevronDown aria-hidden="true" size={20} className={cx("transition-transform", advancedOpen && "rotate-180")} />
              {copy.byok.advancedToggle}
            </button>
            {advancedOpen ? editors : null}
          </div>
        ) : (
          <>
            {editors}
            <PastePresetCard />
            {hasAnyKey ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-label font-semibold text-ink-2">{copy.byok.exportTitle}</span>
                <p className="text-caption text-ink-3">{copy.byok.exportDesc}</p>
                <GlassButton className="self-start" onClick={() => void onExport()} icon={<ClipboardCopy aria-hidden="true" size={18} />}>
                  {copy.byok.exportCopy}
                </GlassButton>
              </div>
            ) : null}
          </>
        )}
      </div>
    </GlassCard>
  );
}
