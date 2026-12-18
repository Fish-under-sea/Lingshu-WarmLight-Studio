import { ClipboardCopy, Download, Music2, RefreshCw, Settings2, Square, Volume2, VolumeX } from "lucide-react";
import { JingleFromModelSchema, type JinglePayload, type JingleStyleId } from "@lingshu/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PlainErrorCard } from "../components/assist/PlainErrorCard";
import { StoreLinkChip } from "../components/assist/StoreLinkChip";
import { UndoRollbackBar } from "../components/assist/UndoRollbackBar";
import { VoiceInputCard } from "../components/assist/VoiceInputCard";
import { copyText } from "../components/assist/clipboard";
import { useSpeech } from "../components/assist/speech";
import { cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { newId, nowIso, scopedQuery } from "../db/dexie";
import { createProjectWithDraft, useDraftRollback } from "../db/useDraftRollback";
import { useStoreProfile } from "../db/useStoreProfile";
import { setDemoMode } from "../gateway/credentials";
import { useGatewayContext } from "../gateway/client";
import { pollAsyncJob } from "../gateway/pollJob";
import { useGatewayTask } from "../gateway/useGatewayTask";
import { buildJinglePrompt } from "../prompts/cleanRoomPrompts";
import { parseModelJson } from "../prompts/parseJson";
import { useAppearance } from "../theme/AppearanceContext";

const STYLE_ORDER: JingleStyleId[] = ["festive_gong", "folk_story", "catchy_short"];

/** 顺口溜与配乐页（/create/songwriting）：有音乐 Key 时一键配乐，否则零报错降级为朗读 + 复制。 */
export function SongwritingPage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { gateway, contextFor, hasCapability } = useGatewayContext();
  const { injectable } = useStoreProfile();
  const speech = useSpeech();
  const query = useMemo(() => scopedQuery(), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  const drafts = useDraftRollback<JinglePayload>(projectId);
  const jingle = drafts.active?.payload;

  const [idea, setIdea] = useState(searchParams.get("idea") ?? "");
  const [styleId, setStyleId] = useState<JingleStyleId>("festive_gong");
  const [musicStatus, setMusicStatus] = useState<{ phase: "queued" | "running"; seconds: number } | null>(null);

  useEffect(() => {
    if (drafts.project && !idea) setIdea(drafts.project.rawUserIdea);
    if (jingle) setStyleId(jingle.styleId);
  }, [drafts.project?.projectId, drafts.active?.draftVersionId]);

  const musicAsset = useLiveQuery(
    async () => (jingle?.musicAssetId ? (await query.asset(jingle.musicAssetId)) ?? null : null),
    [jingle?.musicAssetId, query]
  );
  const musicReady = hasCapability("music");

  const generate = useGatewayTask(async (signal) => {
    const result = await gateway.text.generateText(contextFor("text", signal), buildJinglePrompt({ idea, styleId, store: injectable }));
    const parsed = parseModelJson(result.text, JingleFromModelSchema);
    const payload: JinglePayload = { styleId, lyricsZh: parsed.lyricsZh.trim(), musicStylePromptZh: parsed.musicStylePromptZh.trim() };
    if (projectId && drafts.project) {
      await drafts.pushVersion(payload, copy.song.reasonGenerated, result.isDemoSample);
    } else {
      const id = await createProjectWithDraft({
        moduleKind: "songwriting",
        titleZh: idea.trim().slice(0, 24),
        rawUserIdea: idea.trim(),
        payload,
        isDemoSample: result.isDemoSample,
        changeReasonZh: copy.song.reasonGenerated,
        ...(injectable ? { storeProfileId: injectable.storeProfileId } : {})
      });
      setSearchParams({ project: id }, { replace: true });
    }
  });

  const music = useGatewayTask(async (signal) => {
    if (!jingle || !projectId || !drafts.active) return;
    const ctx = contextFor("music", signal);
    const job = await pollAsyncJob({
      signal,
      submit: () => gateway.music.submitMusic(ctx, { lyricsZh: jingle.lyricsZh, stylePromptZh: jingle.musicStylePromptZh }),
      poll: (jobId) => gateway.music.pollMusic(ctx, jobId),
      onProgress: (progress, seconds) => setMusicStatus({ phase: progress.status === "queued" ? "queued" : "running", seconds })
    });
    const assetId = newId("asset");
    const version = await drafts.pushVersion({ ...jingle, musicAssetId: assetId }, copy.song.reasonMusic, drafts.active.isDemoSample);
    if (!version) return;
    await query.putAsset({
      ...query.scope,
      assetId,
      projectId,
      draftVersionId: version.draftVersionId,
      assetKind: "music_audio",
      mimeType: "audio/mpeg",
      dataUrlOrRemoteUrl: job.resultUrl,
      isDemoSample: job.isDemoSample,
      providerId: job.providerId,
      createdAt: nowIso(),
      schemaVersion: 1,
      ...(job.durationSec !== undefined ? { durationSec: job.durationSec } : {})
    });
    toast(copy.song.musicReady, "success");
  });

  useEffect(() => {
    if (!music.loading) setMusicStatus(null);
  }, [music.loading]);

  const onGenerate = () => {
    if (!idea.trim()) {
      toast(copy.song.needIdea, "warning");
      return;
    }
    void generate.run();
  };

  const onRead = () => {
    if (!jingle) return;
    if (speech.speaking) speech.stop();
    else if (!speech.speak(jingle.lyricsZh, elderMode ? 0.85 : 0.95)) toast(copy.common.ttsUnsupported, "warning");
  };

  const onCopyLyrics = async () => {
    if (!jingle) return;
    const ok = await copyText(jingle.lyricsZh);
    toast(ok ? copy.common.copied : copy.common.copyFailed, ok ? "success" : "warning");
  };

  const btnSize = elderMode ? "lg" : "md";

  return (
    <>
      <PageHeader title={copy.song.title} subtitle={copy.song.subtitle} backTo="/create" actions={<StoreLinkChip />} />

      <div className={cx("grid gap-4", !elderMode && "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]")}>
        <div className="flex flex-col gap-4">
          <VoiceInputCard label={copy.song.ideaLabel} placeholder={copy.song.ideaPlaceholder} value={idea} onChange={setIdea} rows={3} />
          <GlassCard title={copy.song.styleLabel} className="ls-anim-rise">
            <div role="radiogroup" aria-label={copy.song.styleLabel} className="grid gap-2 sm:grid-cols-3">
              {STYLE_ORDER.map((id) => {
                const selected = id === styleId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setStyleId(id)}
                    className={cx(
                      "ls-press flex min-h-btn flex-col items-start justify-center gap-0.5 rounded-btn px-3.5 py-2.5 text-left",
                      selected
                        ? "bg-accent-soft shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--accent)_55%,transparent)]"
                        : "lg lg-thin lg-flat"
                    )}
                    style={selected ? undefined : { ["--lg-radius" as string]: "var(--radius-btn)" }}
                  >
                    <span className={cx("text-body font-bold", selected ? "text-accent" : "text-ink")}>{copy.song.styles[id].title}</span>
                    <span className="text-caption text-ink-3">{copy.song.styles[id].desc}</span>
                  </button>
                );
              })}
            </div>
          </GlassCard>
          <GlassButton
            variant="primary"
            size="lg"
            block
            loading={generate.loading}
            onClick={onGenerate}
            icon={jingle ? <RefreshCw aria-hidden="true" size={20} /> : <Music2 aria-hidden="true" size={20} />}
          >
            {generate.loading ? copy.common.generating : jingle ? copy.song.regenerate : copy.song.generate}
          </GlassButton>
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
            title={copy.song.lyricsTitle}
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
            {jingle ? (
              <div className="flex flex-col gap-4">
                <p className="whitespace-pre-wrap text-center text-[calc(var(--fs-body)*1.18)] font-semibold leading-[1.9] text-ink" aria-live="polite">
                  {jingle.lyricsZh}
                </p>
                {elderMode ? null : (
                  <p className="rounded-btn bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] px-3 py-2 text-label text-ink-2">
                    <span className="font-semibold text-ink">{copy.song.stylePromptLabel}：</span>
                    {jingle.musicStylePromptZh}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <GlassButton
                    size={btnSize}
                    onClick={onRead}
                    icon={speech.speaking ? <VolumeX aria-hidden="true" size={20} /> : <Volume2 aria-hidden="true" size={20} />}
                  >
                    {speech.speaking ? copy.common.stopReading : copy.song.readLyrics}
                  </GlassButton>
                  <GlassButton size={btnSize} onClick={() => void onCopyLyrics()} icon={<ClipboardCopy aria-hidden="true" size={20} />}>
                    {copy.song.copyLyrics}
                  </GlassButton>
                </div>
              </div>
            ) : (
              <p className="text-body text-ink-3">{copy.song.emptyHint}</p>
            )}
          </GlassCard>

          {jingle ? (
            musicReady ? (
              <GlassCard title={copy.song.musicTitle} className="ls-anim-rise">
                <div className="flex flex-col gap-3">
                  {music.error ? <PlainErrorCard error={music.error} onRetry={() => void music.run()} onEditInput={music.clearError} /> : null}
                  {musicAsset ? (
                    <>
                      <audio controls preload="none" src={musicAsset.dataUrlOrRemoteUrl} className="w-full" />
                      <a
                        href={musicAsset.dataUrlOrRemoteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="ls-press inline-flex min-h-tap items-center justify-center gap-2 rounded-btn text-label font-semibold text-accent"
                      >
                        <Download aria-hidden="true" size={18} />
                        {copy.song.musicDownload}
                      </a>
                    </>
                  ) : null}
                  {music.loading ? (
                    <div className="flex flex-wrap items-center justify-between gap-3" role="status" aria-live="polite">
                      <span className="inline-flex items-center gap-2 text-body text-ink-2">
                        <span className="ls-spinner" aria-hidden="true" />
                        {musicStatus?.phase === "running" ? copy.song.musicRunning(musicStatus.seconds) : copy.song.musicQueued}
                      </span>
                      <GlassButton variant="ghost" size={btnSize} onClick={music.cancel} icon={<Square aria-hidden="true" size={16} />}>
                        {copy.song.musicCancel}
                      </GlassButton>
                    </div>
                  ) : (
                    <GlassButton variant={musicAsset ? "glass" : "primary"} size={btnSize} block onClick={() => void music.run()} icon={<Music2 aria-hidden="true" size={20} />}>
                      {copy.song.musicGenerate}
                    </GlassButton>
                  )}
                </div>
              </GlassCard>
            ) : (
              <GlassCard title={copy.song.fallbackTitle} className="ls-anim-rise">
                <p className="text-body leading-relaxed text-ink-2">{copy.song.fallbackBody}</p>
                <Link
                  to="/settings"
                  className="ls-press mt-3 inline-flex min-h-tap items-center gap-2 rounded-btn text-label font-semibold text-accent"
                >
                  <Settings2 aria-hidden="true" size={18} />
                  {copy.song.fallbackSettings}
                </Link>
              </GlassCard>
            )
          ) : null}
        </div>
      </div>
    </>
  );
}
