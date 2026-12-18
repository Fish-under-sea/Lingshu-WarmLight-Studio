import { Camera, ClipboardCopy, Clapperboard, Lightbulb, MessageSquareQuote, PencilLine, RefreshCw, ScrollText } from "lucide-react";
import { DouyinStoryboardSchema, type DouyinSopPayload } from "@lingshu/shared";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlainErrorCard } from "../components/assist/PlainErrorCard";
import { StoreLinkChip } from "../components/assist/StoreLinkChip";
import { TeleprompterModal } from "../components/assist/TeleprompterModal";
import { UndoRollbackBar } from "../components/assist/UndoRollbackBar";
import { VoiceInputCard } from "../components/assist/VoiceInputCard";
import { copyText } from "../components/assist/clipboard";
import { cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { TextAreaField } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { Segmented } from "../components/ui/Segmented";
import { Sheet } from "../components/ui/Sheet";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { createProjectWithDraft, useDraftRollback } from "../db/useDraftRollback";
import { useStoreProfile } from "../db/useStoreProfile";
import { setDemoMode } from "../gateway/credentials";
import { useGatewayContext } from "../gateway/client";
import { useGatewayTask } from "../gateway/useGatewayTask";
import { buildDouyin15sPrompt } from "../prompts/cleanRoomPrompts";
import { parseModelJson } from "../prompts/parseJson";
import { useAppearance } from "../theme/AppearanceContext";

/** 15 秒拍摄脚本页（/create/douyin-sop）：分段行动卡 + 提词器联动。 */
export function DouyinSopPage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { gateway, contextFor } = useGatewayContext();
  const { injectable } = useStoreProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  const drafts = useDraftRollback<DouyinSopPayload>(projectId);
  const frames = drafts.active?.payload.frames ?? [];

  const [idea, setIdea] = useState(searchParams.get("idea") ?? "");
  const [frameCount, setFrameCount] = useState<"3" | "6">("3");
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [editing, setEditing] = useState<{ index: number; text: string } | null>(null);

  useEffect(() => {
    if (drafts.project && !idea) setIdea(drafts.project.rawUserIdea);
    if (drafts.active) setFrameCount(drafts.active.payload.frames.length > 3 ? "6" : "3");
  }, [drafts.project?.projectId, drafts.active?.draftVersionId]);

  const effectiveFrames: 3 | 6 = elderMode || frameCount === "3" ? 3 : 6;

  const generate = useGatewayTask(async (signal) => {
    const result = await gateway.text.generateText(
      contextFor("text", signal),
      buildDouyin15sPrompt({ idea, store: injectable, frames: effectiveFrames })
    );
    const parsed = parseModelJson(result.text, DouyinStoryboardSchema);
    const payload: DouyinSopPayload = { frames: parsed.frames.map((frame, index) => ({ ...frame, frameIndex: index })) };
    if (projectId && drafts.project) {
      await drafts.pushVersion(payload, copy.sop.reasonGenerated, result.isDemoSample);
    } else {
      const id = await createProjectWithDraft({
        moduleKind: "douyin_15s_sop",
        titleZh: idea.trim().slice(0, 24),
        rawUserIdea: idea.trim(),
        payload,
        isDemoSample: result.isDemoSample,
        changeReasonZh: copy.sop.reasonGenerated,
        ...(injectable ? { storeProfileId: injectable.storeProfileId } : {})
      });
      setSearchParams({ project: id }, { replace: true });
    }
  });

  const onGenerate = () => {
    if (!idea.trim()) {
      toast(copy.sop.needIdea, "warning");
      return;
    }
    void generate.run();
  };

  const scriptText = frames
    .map((frame, index) => `${copy.sop.stepLabel(index + 1)}（${frame.timeRangeLabel}）\n${copy.sop.shootLabel}：${frame.whatToShootZh}\n${copy.sop.sayLabel}：${frame.whatToSayZh}`)
    .join("\n\n");

  const onCopyScript = async () => {
    const ok = await copyText(scriptText);
    toast(ok ? copy.common.copied : copy.common.copyFailed, ok ? "success" : "warning");
  };

  const saveEdit = async () => {
    if (!editing || !drafts.active) return;
    const text = editing.text.trim();
    if (!text) return;
    const next = frames.map((frame, index) => (index === editing.index ? { ...frame, whatToSayZh: text.slice(0, 120) } : frame));
    await drafts.pushVersion({ frames: next }, copy.sop.reasonEdited, drafts.active.isDemoSample);
    setEditing(null);
  };

  const btnSize = elderMode ? "lg" : "md";

  return (
    <>
      <PageHeader title={copy.sop.title} subtitle={copy.sop.subtitle} backTo="/create" actions={<StoreLinkChip />} />

      <div className={cx("grid gap-4", !elderMode && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        <div className="flex flex-col gap-4">
          <VoiceInputCard label={copy.sop.ideaLabel} placeholder={copy.sop.ideaPlaceholder} value={idea} onChange={setIdea} rows={3} />
          {elderMode ? null : (
            <GlassCard className="ls-anim-rise">
              <div className="flex flex-col gap-2">
                <span className="text-label font-semibold text-ink-2">{copy.sop.framesLabel}</span>
                <Segmented
                  ariaLabel={copy.sop.framesLabel}
                  value={frameCount}
                  onChange={setFrameCount}
                  options={[
                    { value: "3", label: copy.sop.frames3 },
                    { value: "6", label: copy.sop.frames6 }
                  ]}
                  block
                />
              </div>
            </GlassCard>
          )}
          <GlassButton
            variant="primary"
            size="lg"
            block
            loading={generate.loading}
            onClick={onGenerate}
            icon={frames.length ? <RefreshCw aria-hidden="true" size={20} /> : <Clapperboard aria-hidden="true" size={20} />}
          >
            {generate.loading ? copy.common.generating : frames.length ? copy.sop.regenerate : copy.sop.generate}
          </GlassButton>
          <GlassCard material="thin" title={copy.sop.tipsTitle} className="ls-anim-rise">
            <ul className="flex flex-col gap-2">
              {copy.sop.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-body text-ink-2">
                  <Lightbulb aria-hidden="true" size={18} className="mt-[0.2em] shrink-0 text-accent" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {drafts.active ? (
            <UndoRollbackBar versionNumber={drafts.versionNumber} onRollback={() => void drafts.rollbackToPrevious()} busy={drafts.busy} />
          ) : null}
          {generate.error ? (
            <PlainErrorCard
              error={generate.error}
              onRetry={onGenerate}
              onEditInput={generate.clearError}
              onUseDemo={() => {
                setDemoMode(true);
                generate.clearError();
              }}
            />
          ) : null}

          <GlassCard
            material="thick"
            title={copy.sop.resultTitle}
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
            {frames.length ? (
              <ol className={cx("grid gap-3", !elderMode && frames.length > 3 && "sm:grid-cols-2")}>
                {frames.map((frame, index) => (
                  <li
                    key={`${frame.frameIndex}-${index}`}
                    className="lg lg-thin lg-flat flex flex-col gap-2.5 rounded-btn p-3.5"
                    style={{ ["--lg-radius" as string]: "var(--radius-btn)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-label font-bold text-white">{index + 1}</span>
                        <span className="text-body font-bold text-ink">{copy.sop.stepLabel(index + 1)}</span>
                      </span>
                      <span className="rounded-pill bg-accent-soft px-2.5 py-0.5 text-caption font-bold text-accent">{frame.timeRangeLabel}</span>
                    </div>
                    <p className="flex items-start gap-2 text-body text-ink-2">
                      <Camera aria-hidden="true" size={18} className="mt-[0.2em] shrink-0 text-ink-3" />
                      <span>
                        <span className="font-semibold text-ink">{copy.sop.shootLabel}：</span>
                        {frame.whatToShootZh}
                      </span>
                    </p>
                    <p className="flex items-start gap-2 text-body text-ink">
                      <MessageSquareQuote aria-hidden="true" size={18} className="mt-[0.2em] shrink-0 text-accent" />
                      <span>
                        <span className="font-semibold">{copy.sop.sayLabel}：</span>「{frame.whatToSayZh}」
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditing({ index, text: frame.whatToSayZh })}
                      className="ls-press inline-flex min-h-tap items-center gap-1.5 self-start rounded-pill px-2 text-label font-semibold text-accent"
                    >
                      <PencilLine aria-hidden="true" size={16} />
                      {copy.sop.editSay}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-body text-ink-3">{copy.sop.emptyHint}</p>
            )}
          </GlassCard>

          {frames.length ? (
            <div className="grid grid-cols-2 gap-2">
              <GlassButton variant="primary" size={btnSize} onClick={() => setTeleprompterOpen(true)} icon={<ScrollText aria-hidden="true" size={20} />}>
                {copy.sop.openTeleprompter}
              </GlassButton>
              <GlassButton size={btnSize} onClick={() => void onCopyScript()} icon={<ClipboardCopy aria-hidden="true" size={20} />}>
                {copy.sop.copyScript}
              </GlassButton>
            </div>
          ) : null}
        </div>
      </div>

      <TeleprompterModal open={teleprompterOpen} onClose={() => setTeleprompterOpen(false)} segments={frames.map((frame) => frame.whatToSayZh)} />

      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={copy.sop.editSayTitle}
        closeLabel={copy.common.close}
        footer={
          <>
            <GlassButton variant="primary" size={btnSize} onClick={() => void saveEdit()}>
              {copy.sop.saveEdit}
            </GlassButton>
            <GlassButton size={btnSize} onClick={() => setEditing(null)}>
              {copy.common.cancel}
            </GlassButton>
          </>
        }
      >
        {editing ? (
          <TextAreaField
            label={copy.sop.sayLabel}
            value={editing.text}
            rows={3}
            maxLength={120}
            onChange={(event) => setEditing({ ...editing, text: event.target.value })}
          />
        ) : null}
      </Sheet>
    </>
  );
}
