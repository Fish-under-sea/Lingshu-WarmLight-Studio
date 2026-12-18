import { ClipboardCopy, PencilLine, RefreshCw, Sparkles, Volume2, VolumeX, WandSparkles } from "lucide-react";
import type { CopyToneId, CopywritingPayload } from "@lingshu/shared";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlainErrorCard } from "../components/assist/PlainErrorCard";
import { StoreLinkChip } from "../components/assist/StoreLinkChip";
import { UndoRollbackBar } from "../components/assist/UndoRollbackBar";
import { VoiceInputCard } from "../components/assist/VoiceInputCard";
import { copyText } from "../components/assist/clipboard";
import { useSpeech } from "../components/assist/speech";
import { cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { Chip } from "../components/ui/Chip";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { createProjectWithDraft, useDraftRollback } from "../db/useDraftRollback";
import { useStoreProfile } from "../db/useStoreProfile";
import { setDemoMode } from "../gateway/credentials";
import { useGatewayContext } from "../gateway/client";
import { useGatewayTask } from "../gateway/useGatewayTask";
import { buildCopywritingPrompt } from "../prompts/cleanRoomPrompts";
import { useAppearance } from "../theme/AppearanceContext";

const TONE_ORDER: CopyToneId[] = ["douyin_live", "shop_shout", "wechat_group", "craft_story"];

/** 发给模型的改稿指令（两种模式相同，只是按钮文案不同）。 */
const REVISE_INSTRUCTIONS = {
  festive: "改得更喜庆热闹，多用吆喝和感叹，节奏更欢快。",
  shorter: "改短一点，控制在 60 字以内，每句更短更好念。",
  promo: "把优惠信息放到开头，并在结尾再强调一次。"
} as const;

/** 口播文案页（/create/copywriting）。 */
export function CopywritingPage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { gateway, contextFor } = useGatewayContext();
  const { injectable } = useStoreProfile();
  const speech = useSpeech();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  const drafts = useDraftRollback<CopywritingPayload>(projectId);

  const [idea, setIdea] = useState(searchParams.get("idea") ?? "");
  const [toneId, setToneId] = useState<CopyToneId>("douyin_live");
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");

  // 打开已有作品时回填需求与文风
  useEffect(() => {
    if (drafts.project && !idea) setIdea(drafts.project.rawUserIdea);
    if (drafts.active) setToneId(drafts.active.payload.toneId);
  }, [drafts.project?.projectId, drafts.active?.draftVersionId]);

  const currentText = drafts.active?.payload.textZh ?? "";

  const generate = useGatewayTask(async (signal, mode: { revise?: keyof typeof REVISE_INSTRUCTIONS }) => {
    const request = buildCopywritingPrompt({
      idea,
      toneId,
      store: injectable,
      ...(mode.revise ? { draft: currentText, revise: REVISE_INSTRUCTIONS[mode.revise] } : {})
    });
    const result = await gateway.text.generateText(contextFor("text", signal), request);
    const payload: CopywritingPayload = { toneId, textZh: result.text.trim() };
    const reason = mode.revise
      ? { festive: copy.copywriting.reviseFestive, shorter: copy.copywriting.reviseShorter, promo: copy.copywriting.revisePromo }[mode.revise]
      : copy.copywriting.reasonGenerated;
    if (projectId && drafts.project) {
      await drafts.pushVersion(payload, reason, result.isDemoSample);
    } else {
      const newProjectId = await createProjectWithDraft({
        moduleKind: "copywriting",
        titleZh: idea.trim().slice(0, 24),
        rawUserIdea: idea.trim(),
        payload,
        isDemoSample: result.isDemoSample,
        changeReasonZh: reason,
        ...(injectable ? { storeProfileId: injectable.storeProfileId } : {})
      });
      setSearchParams({ project: newProjectId }, { replace: true });
    }
    setEditing(false);
  });

  const onGenerate = () => {
    if (!idea.trim()) {
      toast(copy.copywriting.needIdea, "warning");
      return;
    }
    void generate.run({});
  };

  const onCopy = async () => {
    const ok = await copyText(currentText);
    toast(ok ? copy.common.copied : copy.common.copyFailed, ok ? "success" : "warning");
  };

  const onRead = () => {
    if (speech.speaking) speech.stop();
    else if (!speech.speak(currentText, elderMode ? 0.9 : 1)) toast(copy.common.ttsUnsupported, "warning");
  };

  const onSaveEdit = async () => {
    if (!drafts.active || !editText.trim()) return;
    await drafts.pushVersion({ toneId, textZh: editText.trim() }, copy.copywriting.reasonEdited, drafts.active.isDemoSample);
    setEditing(false);
    toast(copy.copywriting.editSaved, "success");
  };

  const toneButtons = useMemo(
    () =>
      TONE_ORDER.map((tone) => (
        <Chip
          key={tone}
          selected={tone === toneId}
          onClick={() => setToneId(tone)}
          className={elderMode ? "min-h-btn justify-center text-body" : undefined}
        >
          {copy.copywriting.tones[tone]}
        </Chip>
      )),
    [toneId, elderMode, copy]
  );

  return (
    <>
      <PageHeader title={copy.copywriting.title} subtitle={copy.copywriting.subtitle} backTo="/create" actions={<StoreLinkChip />} />

      <div className={cx("grid gap-4", !elderMode && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
        <div className="flex flex-col gap-4">
          <VoiceInputCard label={copy.copywriting.ideaLabel} placeholder={copy.copywriting.ideaPlaceholder} value={idea} onChange={setIdea} rows={3} />
          <GlassCard title={copy.copywriting.toneLabel} className="ls-anim-rise">
            <div role="group" aria-label={copy.copywriting.toneLabel} className={elderMode ? "grid grid-cols-2 gap-2" : "flex flex-wrap gap-2"}>
              {toneButtons}
            </div>
          </GlassCard>
          <GlassButton
            variant="primary"
            size="lg"
            block
            loading={generate.loading}
            onClick={onGenerate}
            icon={drafts.active ? <RefreshCw aria-hidden="true" size={20} /> : <WandSparkles aria-hidden="true" size={20} />}
          >
            {generate.loading ? copy.common.generating : drafts.active ? copy.copywriting.regenerate : copy.copywriting.generate}
          </GlassButton>
        </div>

        <div className="flex flex-col gap-3">
          {drafts.active ? (
            <UndoRollbackBar versionNumber={drafts.versionNumber} onRollback={() => void drafts.rollbackToPrevious()} busy={drafts.busy} />
          ) : null}

          {generate.error ? (
            <PlainErrorCard
              error={generate.error}
              onRetry={onGenerate}
              onEditInput={() => generate.clearError()}
              onUseDemo={() => {
                setDemoMode(true);
                generate.clearError();
              }}
            />
          ) : null}

          <GlassCard
            material="thick"
            title={copy.copywriting.resultTitle}
            className="ls-anim-rise"
            badge={
              drafts.active ? (
                <span
                  className={cx(
                    "shrink-0 rounded-pill px-2.5 py-0.5 text-caption font-bold",
                    drafts.active.isDemoSample ? "bg-[var(--status-warning-soft)] text-warn" : "bg-[var(--status-success-soft)] text-ok"
                  )}
                >
                  {drafts.active.isDemoSample ? copy.common.demoSampleTag : copy.common.aiTag}
                </span>
              ) : undefined
            }
          >
            {drafts.active ? (
              editing ? (
                <div className="flex flex-col gap-3">
                  <label className="text-label font-semibold text-ink-2" htmlFor="copy-edit">
                    {copy.copywriting.editLabel}
                  </label>
                  <textarea
                    id="copy-edit"
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                    rows={8}
                    className="lg lg-thin lg-flat w-full resize-y rounded-btn px-3.5 py-3 text-body leading-relaxed text-ink focus:outline-none"
                    style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <GlassButton variant="primary" onClick={() => void onSaveEdit()}>
                      {copy.copywriting.saveEdit}
                    </GlassButton>
                    <GlassButton onClick={() => setEditing(false)}>{copy.common.cancel}</GlassButton>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-[calc(var(--fs-body)*1.08)] leading-[1.8] text-ink" aria-live="polite">
                  {currentText}
                </p>
              )
            ) : (
              <p className="text-body text-ink-3">{copy.copywriting.emptyHint}</p>
            )}
          </GlassCard>

          {drafts.active && !editing ? (
            <>
              <GlassCard material="regular" title={copy.copywriting.revisionsLabel} className="ls-anim-rise">
                <div className={elderMode ? "grid gap-2" : "flex flex-wrap gap-2"}>
                  {(Object.keys(REVISE_INSTRUCTIONS) as Array<keyof typeof REVISE_INSTRUCTIONS>).map((key) => (
                    <Chip
                      key={key}
                      icon={<Sparkles aria-hidden="true" size={16} />}
                      disabled={generate.loading}
                      onClick={() => void generate.run({ revise: key })}
                      className={elderMode ? "min-h-btn justify-center text-body" : undefined}
                    >
                      {{ festive: copy.copywriting.reviseFestive, shorter: copy.copywriting.reviseShorter, promo: copy.copywriting.revisePromo }[key]}
                    </Chip>
                  ))}
                  <Chip
                    icon={<PencilLine aria-hidden="true" size={16} />}
                    onClick={() => {
                      setEditText(currentText);
                      setEditing(true);
                    }}
                    className={elderMode ? "min-h-btn justify-center text-body" : undefined}
                  >
                    {copy.copywriting.editLabel}
                  </Chip>
                </div>
              </GlassCard>
              <div className="grid grid-cols-2 gap-2">
                <GlassButton
                  size={elderMode ? "lg" : "md"}
                  onClick={onRead}
                  icon={speech.speaking ? <VolumeX aria-hidden="true" size={20} /> : <Volume2 aria-hidden="true" size={20} />}
                >
                  {speech.speaking ? copy.common.stopReading : copy.common.readAloud}
                </GlassButton>
                <GlassButton
                  variant="primary"
                  size={elderMode ? "lg" : "md"}
                  onClick={() => void onCopy()}
                  icon={<ClipboardCopy aria-hidden="true" size={20} />}
                >
                  {copy.common.copy}
                </GlassButton>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
