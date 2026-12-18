import {
  BookmarkPlus,
  CheckCircle2,
  Clapperboard,
  FileText,
  ImageIcon,
  LayoutTemplate,
  Music4,
  PencilLine,
  RotateCcw,
  WandSparkles
} from "lucide-react";
import {
  DouyinStoryboardSchema,
  STARTER_SEED_TEMPLATES,
  type CopywritingPayload,
  type DouyinSopPayload,
  type DouyinStoryboardFrame,
  type GatewayErrorPayload,
  type GeneratedAssetRecord,
  type ImageGenerateResult,
  type WorkbenchBundlePayload
} from "@lingshu/shared";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PlainErrorCard } from "../components/assist/PlainErrorCard";
import { StoreLinkChip } from "../components/assist/StoreLinkChip";
import { VoiceInputCard } from "../components/assist/VoiceInputCard";
import { Glass, cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { Chip } from "../components/ui/Chip";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { newId, nowIso, scopedQuery } from "../db/dexie";
import { createProjectWithDraft } from "../db/useDraftRollback";
import { useStoreProfile } from "../db/useStoreProfile";
import { setDemoMode } from "../gateway/credentials";
import { toGatewayError, useGatewayContext } from "../gateway/client";
import { buildCopywritingPrompt, buildDouyin15sPrompt, buildImagePromptRequest } from "../prompts/cleanRoomPrompts";
import { parseModelJson } from "../prompts/parseJson";
import { useAppearance } from "../theme/AppearanceContext";

type CardKey = "copy" | "cover" | "scene" | "storyboard";

interface CardState<T> {
  status: "idle" | "loading" | "done" | "skipped" | "error";
  data?: T;
  isDemoSample?: boolean;
  error?: GatewayErrorPayload;
  savedProjectId?: string;
}

type CoverData = { kind: "image"; image: ImageGenerateResult } | { kind: "fallback"; headline: string; subline: string };

interface Cards {
  copy: CardState<string>;
  cover: CardState<CoverData>;
  scene: CardState<ImageGenerateResult>;
  storyboard: CardState<DouyinStoryboardFrame[]>;
}

const IDLE: Cards = { copy: { status: "idle" }, cover: { status: "idle" }, scene: { status: "idle" }, storyboard: { status: "idle" } };

/** 从需求里提炼封面大标题：取第一个分句，最多 12 个字。 */
function headlineFrom(idea: string, storeName?: string): { headline: string; subline: string } {
  const first = idea.split(/[，,。！!？?\n]/).map((part) => part.trim()).find(Boolean) ?? idea.trim();
  return { headline: first.slice(0, 12), subline: storeName ?? idea.replace(first, "").replace(/^[，,。\s]+/, "").slice(0, 20) };
}

function CoverFallbackPoster({ headline, subline, badge }: { headline: string; subline: string; badge?: string }) {
  return (
    <div
      className="relative flex aspect-[9/16] w-full flex-col justify-end overflow-hidden rounded-[18px] p-5 text-white"
      style={{
        background:
          "radial-gradient(circle at 25% 18%, rgba(255,247,237,0.55), transparent 45%), linear-gradient(150deg, #EA580C 0%, #DB2777 58%, #6D28D9 100%)"
      }}
    >
      {badge ? (
        <span className="absolute left-4 top-4 rounded-pill bg-white/90 px-3 py-1 text-caption font-bold text-[#9A3412]">{badge}</span>
      ) : null}
      <p className="text-[clamp(22px,7cqw,34px)] font-extrabold leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.25)]">{headline}</p>
      {subline ? <p className="mt-2 text-body font-semibold text-white/90">{subline}</p> : null}
    </div>
  );
}

/** 创作工作台首页（/create）：一句话并行生成全套素材 + 专项工具入口。 */
export function CreateWorkbenchPage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { gateway, contextFor, hasCapability, authMode } = useGatewayContext();
  const { injectable } = useStoreProfile();
  const [searchParams] = useSearchParams();
  const query = useMemo(() => scopedQuery(), []);
  const [idea, setIdea] = useState("");
  const [cards, setCards] = useState<Cards>(IDLE);
  const [bundleSavedId, setBundleSavedId] = useState<string | null>(null);

  const patch = <K extends CardKey>(key: K, value: Cards[K]) => setCards((prev) => ({ ...prev, [key]: value }));

  // 从作品库打开一套已保存的素材
  const openProjectId = searchParams.get("project");
  useEffect(() => {
    if (!openProjectId) return;
    let cancelled = false;
    void (async () => {
      const project = await query.project(openProjectId);
      if (!project || project.moduleKind !== "workbench_bundle") return;
      const draft = await query.draft(project.activeDraftVersionId);
      if (!draft || cancelled) return;
      const payload = draft.payload as WorkbenchBundlePayload;
      const demo = draft.isDemoSample;
      const cover = payload.coverImageAssetId ? await query.asset(payload.coverImageAssetId) : undefined;
      const scene = payload.sceneImageAssetId ? await query.asset(payload.sceneImageAssetId) : undefined;
      if (cancelled) return;
      setIdea(project.rawUserIdea);
      const fallback = headlineFrom(project.rawUserIdea);
      const asImage = (asset: GeneratedAssetRecord): ImageGenerateResult => ({
        imageUrl: asset.dataUrlOrRemoteUrl,
        mimeType: asset.mimeType === "image/jpeg" ? "image/jpeg" : "image/png",
        providerId: asset.providerId,
        isDemoSample: asset.isDemoSample
      });
      setCards({
        copy: payload.copy ? { status: "done", data: payload.copy.textZh, isDemoSample: demo, savedProjectId: project.projectId } : { status: "idle" },
        cover: cover
          ? { status: "done", data: { kind: "image", image: asImage(cover) }, isDemoSample: cover.isDemoSample, savedProjectId: project.projectId }
          : {
              status: "done",
              data: { kind: "fallback", headline: payload.deck?.slides[0]?.headline ?? fallback.headline, subline: payload.deck?.slides[0]?.bodyLines[0] ?? fallback.subline },
              isDemoSample: demo,
              savedProjectId: project.projectId
            },
        scene: scene ? { status: "done", data: asImage(scene), isDemoSample: scene.isDemoSample, savedProjectId: project.projectId } : { status: "idle" },
        storyboard: payload.sop ? { status: "done", data: payload.sop.frames, isDemoSample: demo, savedProjectId: project.projectId } : { status: "idle" }
      });
      setBundleSavedId(project.projectId);
    })();
    return () => {
      cancelled = true;
    };
  }, [openProjectId, query]);

  const tasks: Record<CardKey, () => Promise<void>> = {
    async copy() {
      patch("copy", { status: "loading" });
      try {
        const result = await gateway.text.generateText(contextFor("text"), buildCopywritingPrompt({ idea, toneId: "douyin_live", store: injectable }));
        patch("copy", { status: "done", data: result.text.trim(), isDemoSample: result.isDemoSample });
      } catch (error) {
        patch("copy", { status: "error", error: toGatewayError(error).payload });
      }
    },
    async storyboard() {
      patch("storyboard", { status: "loading" });
      try {
        const result = await gateway.text.generateText(contextFor("text"), buildDouyin15sPrompt({ idea, store: injectable, frames: 6 }));
        const parsed = parseModelJson(result.text, DouyinStoryboardSchema);
        patch("storyboard", { status: "done", data: parsed.frames, isDemoSample: result.isDemoSample });
      } catch (error) {
        patch("storyboard", { status: "error", error: toGatewayError(error).payload });
      }
    },
    async cover() {
      patch("cover", { status: "loading" });
      const fallback = headlineFrom(idea, injectable?.storeName);
      if (!hasCapability("image")) {
        // 没有生图 Key：渲染纯 CSS 高对比排版海报，绝不因此让整页失败
        patch("cover", { status: "done", data: { kind: "fallback", ...fallback }, isDemoSample: authMode === "demo_offline_mock" });
        return;
      }
      try {
        const promptResult = await gateway.text.generateText(contextFor("text"), buildImagePromptRequest(idea, injectable));
        const image = await gateway.image.generateImage(contextFor("image"), { prompt: promptResult.text.trim(), aspectRatio: "9:16" });
        patch("cover", { status: "done", data: { kind: "image", image }, isDemoSample: image.isDemoSample });
      } catch (error) {
        const payload = toGatewayError(error).payload;
        patch("cover", { status: "done", data: { kind: "fallback", ...fallback }, isDemoSample: false, error: payload });
      }
    },
    async scene() {
      const demo = authMode === "demo_offline_mock";
      if (!demo && !hasCapability("image")) {
        patch("scene", { status: "skipped" });
        return;
      }
      patch("scene", { status: "loading" });
      try {
        const prompt = demo
          ? idea
          : (await gateway.text.generateText(contextFor("text"), buildImagePromptRequest(idea, injectable))).text.trim();
        const image = await gateway.image.generateImage(contextFor("image"), { prompt, aspectRatio: "1:1" });
        patch("scene", { status: "done", data: image, isDemoSample: image.isDemoSample });
      } catch (error) {
        patch("scene", { status: "error", error: toGatewayError(error).payload });
      }
    }
  };

  const generating = Object.values(cards).some((card) => card.status === "loading");

  const generateAll = async () => {
    if (!idea.trim()) {
      toast(copy.create.needIdea, "warning");
      return;
    }
    setBundleSavedId(null);
    const keys: CardKey[] = elderMode ? ["copy", "cover", "storyboard"] : ["copy", "cover", "scene", "storyboard"];
    // 并行生成，单项失败不影响其他卡片
    await Promise.allSettled(keys.map((key) => tasks[key]()));
  };

  const putImageAsset = async (projectId: string, draftVersionId: string, image: ImageGenerateResult, kind: "cover_image" | "scene_image") => {
    const assetId = newId("asset");
    await query.putAsset({
      ...query.scope,
      assetId,
      projectId,
      draftVersionId,
      assetKind: kind,
      mimeType: image.mimeType,
      dataUrlOrRemoteUrl: image.imageUrl,
      isDemoSample: image.isDemoSample,
      providerId: image.providerId,
      createdAt: nowIso(),
      schemaVersion: 1,
      ...(image.width !== undefined ? { width: image.width } : {}),
      ...(image.height !== undefined ? { height: image.height } : {})
    });
    return assetId;
  };

  const title = idea.trim().slice(0, 24);
  const storeId = injectable ? { storeProfileId: injectable.storeProfileId } : {};

  const saveCopy = async () => {
    if (!cards.copy.data) return;
    const projectId = await createProjectWithDraft<CopywritingPayload>({
      moduleKind: "copywriting",
      titleZh: title,
      rawUserIdea: idea.trim(),
      payload: { toneId: "douyin_live", textZh: cards.copy.data },
      isDemoSample: cards.copy.isDemoSample ?? true,
      changeReasonZh: copy.copywriting.reasonGenerated,
      ...storeId
    });
    patch("copy", { ...cards.copy, savedProjectId: projectId });
    toast(copy.create.savedCard);
  };

  const saveStoryboard = async () => {
    if (!cards.storyboard.data) return;
    const projectId = await createProjectWithDraft<DouyinSopPayload>({
      moduleKind: "douyin_15s_sop",
      titleZh: title,
      rawUserIdea: idea.trim(),
      payload: { frames: cards.storyboard.data },
      isDemoSample: cards.storyboard.isDemoSample ?? true,
      changeReasonZh: copy.copywriting.reasonGenerated,
      ...storeId
    });
    patch("storyboard", { ...cards.storyboard, savedProjectId: projectId });
    toast(copy.create.savedCard);
  };

  const saveAll = async () => {
    const parts = [cards.copy, cards.cover, cards.scene, cards.storyboard].filter((card) => card.status === "done");
    if (parts.length === 0) return;
    const isDemoSample = parts.some((card) => card.isDemoSample !== false);
    const payload: WorkbenchBundlePayload = {
      ...(cards.copy.data ? { copy: { toneId: "douyin_live", textZh: cards.copy.data } } : {}),
      ...(cards.storyboard.data ? { sop: { frames: cards.storyboard.data } } : {}),
      ...(cards.cover.data?.kind === "fallback"
        ? {
            deck: {
              aspectRatio: "9:16" as const,
              themeId: "warm_orange" as const,
              slides: [{ pageIndex: 0, layoutKind: "cover" as const, headline: cards.cover.data.headline, bodyLines: cards.cover.data.subline ? [cards.cover.data.subline] : [] }]
            }
          }
        : {})
    };
    const projectId = await createProjectWithDraft<WorkbenchBundlePayload>({
      moduleKind: "workbench_bundle",
      titleZh: title,
      rawUserIdea: idea.trim(),
      payload,
      isDemoSample,
      changeReasonZh: copy.copywriting.reasonGenerated,
      ...storeId
    });
    const project = await query.project(projectId);
    if (project) {
      const draftId = project.activeDraftVersionId;
      const coverId = cards.cover.data?.kind === "image" ? await putImageAsset(projectId, draftId, cards.cover.data.image, "cover_image") : undefined;
      const sceneId = cards.scene.data ? await putImageAsset(projectId, draftId, cards.scene.data, "scene_image") : undefined;
      if (coverId || sceneId) {
        const draft = await query.draft(draftId);
        if (draft) {
          await query.putDraft({
            ...draft,
            payload: { ...payload, ...(coverId ? { coverImageAssetId: coverId } : {}), ...(sceneId ? { sceneImageAssetId: sceneId } : {}) }
          });
        }
      }
    }
    setBundleSavedId(projectId);
    toast(copy.create.savedAll);
  };

  const hasResults = Object.values(cards).some((card) => card.status !== "idle");

  const sampleTag = (demo: boolean | undefined) =>
    demo === undefined ? undefined : (
      <span
        className={cx(
          "shrink-0 rounded-pill px-2.5 py-0.5 text-caption font-bold",
          demo ? "bg-[var(--status-warning-soft)] text-warn" : "bg-[var(--status-success-soft)] text-ok"
        )}
      >
        {demo ? copy.common.demoSampleTag : copy.common.aiTag}
      </span>
    );

  const cardFooter = (key: CardKey, onSave?: () => Promise<void>, editTo?: string): ReactNode => {
    const card = cards[key];
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        <GlassButton icon={<RotateCcw aria-hidden="true" size={16} />} disabled={card.status === "loading"} onClick={() => void tasks[key]()}>
          {copy.create.retryCard}
        </GlassButton>
        {onSave && card.status === "done" ? (
          card.savedProjectId ? (
            <Link
              to={editTo ? `${editTo}?project=${card.savedProjectId}` : "/works"}
              className="ls-press inline-flex min-h-btn items-center gap-2 rounded-btn px-4 text-body font-semibold text-ok"
            >
              <CheckCircle2 aria-hidden="true" size={18} />
              {editTo ? copy.create.openInTool : copy.create.savedCard}
            </Link>
          ) : (
            <GlassButton icon={<BookmarkPlus aria-hidden="true" size={16} />} onClick={() => void onSave()}>
              {copy.create.saveCard}
            </GlassButton>
          )
        ) : null}
      </div>
    );
  };

  const skeleton = <div className="h-28 animate-pulse rounded-btn bg-[rgb(var(--glass-tint)/0.5)]" aria-hidden="true" />;

  const tools = [
    { key: "copywriting" as const, to: "/create/copywriting", icon: FileText },
    { key: "slides" as const, to: "/create/slides", icon: LayoutTemplate },
    { key: "songwriting" as const, to: "/create/songwriting", icon: Music4 },
    { key: "sop" as const, to: "/create/douyin-sop", icon: Clapperboard }
  ];

  return (
    <div className="flex flex-col gap-5">
      <section className="ls-anim-rise flex flex-wrap items-end gap-3 pt-1">
        <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
          <h1 className="text-h1 font-bold leading-tight tracking-tight text-ink">{copy.create.title}</h1>
          <p className="mt-1 text-body text-ink-3">{copy.brand.subtitle}</p>
        </div>
        <StoreLinkChip />
      </section>

      <div className={cx("grid gap-4", !elderMode && "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]")}>
        <VoiceInputCard
          label={copy.create.ideaLabel}
          placeholder={copy.create.ideaPlaceholder}
          value={idea}
          onChange={setIdea}
          rows={elderMode ? 4 : 3}
          footer={
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-caption font-semibold text-ink-3">{copy.create.seedsLabel}</span>
                {STARTER_SEED_TEMPLATES.map((seed) => (
                  <Chip key={seed.provenance.templateId} onClick={() => setIdea(seed.rawUserIdea)}>
                    {seed.chipLabelZh}
                  </Chip>
                ))}
              </div>
              <GlassButton
                variant="primary"
                size="lg"
                block
                loading={generating}
                icon={<WandSparkles aria-hidden="true" size={20} />}
                onClick={() => void generateAll()}
              >
                {generating ? copy.create.generatingAll : copy.create.generateAll}
              </GlassButton>
            </div>
          }
        />

        <GlassCard title={copy.create.toolsTitle} className="ls-anim-rise">
          <div className="grid grid-cols-2 gap-2.5">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.key}
                  to={tool.to}
                  className="lg lg-thin lg-flat ls-press flex min-h-[96px] flex-col gap-1.5 rounded-btn p-3"
                  style={{ ["--lg-radius" as string]: "18px" }}
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-pill ls-btn-primary">
                    <Icon aria-hidden="true" size={18} />
                  </span>
                  <span className="text-body font-bold text-ink">{copy.create.tools[tool.key].title}</span>
                  <span className={cx("text-caption text-ink-3", elderMode && "hidden sm:block")}>{copy.create.tools[tool.key].desc}</span>
                </Link>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {hasResults ? (
        <section aria-label={copy.create.resultsTitle} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="flex-1 text-h2 font-bold text-ink">{copy.create.resultsTitle}</h2>
            {bundleSavedId ? (
              <Link to="/works" className="ls-press inline-flex min-h-btn items-center gap-2 rounded-btn px-3 text-body font-semibold text-ok">
                <CheckCircle2 aria-hidden="true" size={18} />
                {copy.create.savedAll}
              </Link>
            ) : (
              <GlassButton variant="primary" disabled={generating} icon={<BookmarkPlus aria-hidden="true" size={18} />} onClick={() => void saveAll()}>
                {copy.create.saveAll}
              </GlassButton>
            )}
          </div>

          <div className={cx("grid gap-4", !elderMode && "md:grid-cols-2 xl:grid-cols-3")}>
            <GlassCard title={copy.create.copyCardTitle} badge={sampleTag(cards.copy.isDemoSample)} className="ls-anim-rise xl:col-span-2">
              {cards.copy.status === "loading" ? skeleton : null}
              {cards.copy.status === "error" && cards.copy.error ? (
                <PlainErrorCard error={cards.copy.error} onRetry={() => void tasks.copy()} onUseDemo={() => setDemoMode(true)} />
              ) : null}
              {cards.copy.data ? <p className="whitespace-pre-wrap text-body leading-[1.8] text-ink">{cards.copy.data}</p> : null}
              {cards.copy.status !== "idle" ? cardFooter("copy", saveCopy, "/create/copywriting") : null}
            </GlassCard>

            <GlassCard title={copy.create.coverCardTitle} badge={sampleTag(cards.cover.isDemoSample)} className="ls-anim-rise xl:row-span-2">
              {cards.cover.status === "loading" ? <div className="aspect-[9/16] animate-pulse rounded-[18px] bg-[rgb(var(--glass-tint)/0.5)]" /> : null}
              {cards.cover.data?.kind === "image" ? (
                <img src={cards.cover.data.image.imageUrl} alt={copy.create.coverCardTitle} className="aspect-[9/16] w-full rounded-[18px] object-cover" />
              ) : null}
              {cards.cover.data?.kind === "fallback" ? (
                <div className="flex flex-col gap-2">
                  <CoverFallbackPoster headline={cards.cover.data.headline} subline={cards.cover.data.subline} {...(injectable?.promoOfferText ? { badge: injectable.promoOfferText.slice(0, 10) } : {})} />
                  <p className="flex items-center gap-1.5 text-caption text-ink-3">
                    <ImageIcon aria-hidden="true" size={14} />
                    {copy.create.coverFallbackNote}
                  </p>
                </div>
              ) : null}
              {cards.cover.status !== "idle" ? cardFooter("cover") : null}
            </GlassCard>

            {!elderMode ? (
              <GlassCard title={copy.create.sceneCardTitle} badge={sampleTag(cards.scene.isDemoSample)} className="ls-anim-rise">
                {cards.scene.status === "loading" ? <div className="aspect-square animate-pulse rounded-[18px] bg-[rgb(var(--glass-tint)/0.5)]" /> : null}
                {cards.scene.status === "skipped" ? <p className="text-body text-ink-3">{copy.create.sceneSkipped}</p> : null}
                {cards.scene.status === "error" && cards.scene.error ? <PlainErrorCard error={cards.scene.error} onRetry={() => void tasks.scene()} /> : null}
                {cards.scene.data ? <img src={cards.scene.data.imageUrl} alt={copy.create.sceneCardTitle} className="aspect-square w-full rounded-[18px] object-cover" /> : null}
                {cards.scene.status !== "idle" && cards.scene.status !== "skipped" ? cardFooter("scene") : null}
              </GlassCard>
            ) : null}

            <GlassCard
              title={copy.create.storyboardCardTitle}
              badge={sampleTag(cards.storyboard.isDemoSample)}
              className={cx("ls-anim-rise", !elderMode && "md:col-span-2 xl:col-span-2")}
            >
              {cards.storyboard.status === "loading" ? skeleton : null}
              {cards.storyboard.status === "error" && cards.storyboard.error ? (
                <PlainErrorCard error={cards.storyboard.error} onRetry={() => void tasks.storyboard()} />
              ) : null}
              {cards.storyboard.data ? (
                <ol className={cx("grid gap-2.5", elderMode ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3")}>
                  {cards.storyboard.data.map((frame) => (
                    <li key={frame.frameIndex}>
                      <Glass material="thin" flat className="flex h-full flex-col gap-1.5 p-3" style={{ ["--lg-radius" as string]: "16px" }}>
                        <span className="text-caption font-bold text-accent">
                          {frame.frameIndex + 1} · {frame.timeRangeLabel}
                        </span>
                        <p className="text-label text-ink-2">
                          <strong className="text-ink">{copy.create.shoot}：</strong>
                          {frame.whatToShootZh}
                        </p>
                        <p className="text-label text-ink-2">
                          <strong className="text-ink">{copy.create.say}：</strong>
                          {frame.whatToSayZh}
                        </p>
                      </Glass>
                    </li>
                  ))}
                </ol>
              ) : null}
              {cards.storyboard.status !== "idle" ? cardFooter("storyboard", saveStoryboard, "/create/douyin-sop") : null}
            </GlassCard>
          </div>
        </section>
      ) : null}

      {elderMode ? null : (
        <p className="flex items-center gap-1.5 text-caption text-ink-3">
          <PencilLine aria-hidden="true" size={14} />
          {copy.brand.slogan}
        </p>
      )}
    </div>
  );
}
