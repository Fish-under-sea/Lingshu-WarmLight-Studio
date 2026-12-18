import { Download, FileArchive, LayoutTemplate, RefreshCw } from "lucide-react";
import {
  SlideListFromModelSchema,
  type SlideAspectRatio,
  type SlideDeckPayload,
  type SlidePageItem,
  type SlideThemeId
} from "@lingshu/shared";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PlainErrorCard } from "../components/assist/PlainErrorCard";
import { StoreLinkChip } from "../components/assist/StoreLinkChip";
import { UndoRollbackBar } from "../components/assist/UndoRollbackBar";
import { VoiceInputCard } from "../components/assist/VoiceInputCard";
import { cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { SLIDE_SIZE, SlideCanvas } from "../components/slides/SlideCanvas";
import { exportSlidesZip, renderSlidePng, safeFileStem, triggerDownload } from "../components/slides/exportSlides";
import { TextAreaField, TextField } from "../components/ui/Field";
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
import { buildSlidesJsonPrompt } from "../prompts/cleanRoomPrompts";
import { parseModelJson } from "../prompts/parseJson";
import { isNativeApp, shareFileNative } from "../native/platform";
import { useAppearance } from "../theme/AppearanceContext";

const THEME_ORDER: SlideThemeId[] = ["festive_red", "gold_trust", "fresh_green", "warm_orange"];

interface EditState {
  index: number;
  headline: string;
  body: string;
  badge: string;
}

/** 把逻辑尺寸的海报按预览宽度等比缩放显示；导出时直接取未缩放的内层节点。 */
function ScaledSlide({
  slide,
  aspectRatio,
  themeId,
  previewWidth,
  onEdit,
  registerNode
}: {
  slide: SlidePageItem;
  aspectRatio: SlideAspectRatio;
  themeId: SlideThemeId;
  previewWidth: number;
  onEdit: () => void;
  registerNode: (node: HTMLDivElement | null) => void;
}) {
  const size = SLIDE_SIZE[aspectRatio];
  const scale = previewWidth / size.width;
  return (
    <div
      className="relative shrink-0 snap-center overflow-hidden rounded-[18px] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)]"
      style={{ width: previewWidth, height: size.height * scale }}
    >
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: size.width, height: size.height }}>
        <SlideCanvas ref={registerNode} slide={slide} aspectRatio={aspectRatio} themeId={themeId} onEdit={onEdit} />
      </div>
    </div>
  );
}

/** 竖屏海报页（/create/slides）：生成、比例与主题切换、Scroll-Snap 预览、点字编辑与回退。 */
export function MobileSlidesPage() {
  const copy = useCopy();
  const toast = useToast();
  const { elderMode } = useAppearance();
  const { gateway, contextFor } = useGatewayContext();
  const { injectable } = useStoreProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get("project");
  const drafts = useDraftRollback<SlideDeckPayload>(projectId);
  const deck = drafts.active?.payload;

  const [idea, setIdea] = useState("");
  const [aspectRatio, setAspectRatio] = useState<SlideAspectRatio>("9:16");
  const [themeId, setThemeId] = useState<SlideThemeId>("festive_red");
  const [edit, setEdit] = useState<EditState | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [scrollerWidth, setScrollerWidth] = useState(320);
  const slideNodes = useRef<Array<HTMLDivElement | null>>([]);
  const [exporting, setExporting] = useState<"page" | "all" | null>(null);
  const [savedImage, setSavedImage] = useState<string | null>(null);

  useEffect(() => {
    if (drafts.project && !idea) setIdea(drafts.project.rawUserIdea);
    if (deck) {
      setAspectRatio(elderMode ? "9:16" : deck.aspectRatio);
      setThemeId(deck.themeId);
    }
  }, [drafts.project?.projectId, drafts.active?.draftVersionId]);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const observer = new ResizeObserver(([entry]) => setScrollerWidth(entry?.contentRect.width ?? 320));
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [deck ? 1 : 0]);

  const effectiveRatio: SlideAspectRatio = elderMode ? "9:16" : aspectRatio;
  const previewWidth =
    effectiveRatio === "9:16" ? Math.min(Math.max(scrollerWidth * 0.78, 220), 300) : Math.min(scrollerWidth - 24, 560);

  const generate = useGatewayTask(async (signal) => {
    const result = await gateway.text.generateText(contextFor("text", signal), buildSlidesJsonPrompt({ idea, store: injectable }));
    const parsed = parseModelJson(result.text, SlideListFromModelSchema);
    const payload: SlideDeckPayload = {
      aspectRatio: effectiveRatio,
      themeId,
      slides: parsed.slides.map((slide, index) => ({ ...slide, pageIndex: index }))
    };
    if (projectId && drafts.project) {
      await drafts.pushVersion(payload, copy.copywriting.reasonGenerated, result.isDemoSample);
    } else {
      const id = await createProjectWithDraft({
        moduleKind: "mobile_slides",
        titleZh: idea.trim().slice(0, 24),
        rawUserIdea: idea.trim(),
        payload,
        isDemoSample: result.isDemoSample,
        changeReasonZh: copy.copywriting.reasonGenerated,
        ...(injectable ? { storeProfileId: injectable.storeProfileId } : {})
      });
      setSearchParams({ project: id }, { replace: true });
    }
    setCurrentPage(0);
    scrollerRef.current?.scrollTo({ left: 0 });
  });

  const onGenerate = () => {
    if (!idea.trim()) {
      toast(copy.slides.needIdea, "warning");
      return;
    }
    void generate.run();
  };

  const pushStyle = async (next: Partial<Pick<SlideDeckPayload, "aspectRatio" | "themeId">>) => {
    if (next.aspectRatio) setAspectRatio(next.aspectRatio);
    if (next.themeId) setThemeId(next.themeId);
    if (deck && drafts.active) {
      await drafts.pushVersion({ ...deck, ...next }, copy.slides.reasonTheme, drafts.active.isDemoSample);
    }
  };

  const openEdit = (index: number) => {
    const slide = deck?.slides[index];
    if (!slide) return;
    setEdit({ index, headline: slide.headline, body: slide.bodyLines.join("\n"), badge: slide.highlightBadge ?? "" });
  };

  const saveEdit = async () => {
    if (!edit || !deck || !drafts.active) return;
    const slides = deck.slides.map((slide, index) => {
      if (index !== edit.index) return slide;
      const updated: SlidePageItem = {
        ...slide,
        headline: edit.headline.trim().slice(0, 40) || slide.headline,
        bodyLines: edit.body
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 6)
      };
      if (edit.badge.trim()) updated.highlightBadge = edit.badge.trim().slice(0, 16);
      else delete updated.highlightBadge;
      return updated;
    });
    await drafts.pushVersion({ ...deck, slides }, copy.slides.reasonEdited, drafts.active.isDemoSample);
    setEdit(null);
  };

  const onScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || !deck) return;
    const step = scroller.scrollWidth / deck.slides.length;
    setCurrentPage(Math.min(deck.slides.length - 1, Math.max(0, Math.round(scroller.scrollLeft / step))));
  };

  const fileStem = safeFileStem(drafts.project?.titleZh ?? idea);

  const exportCurrent = async () => {
    const node = slideNodes.current[currentPage];
    if (!node || exporting) return;
    setExporting("page");
    try {
      const png = await renderSlidePng(node);
      const filename = `${fileStem}-${String(currentPage + 1).padStart(2, "0")}.png`;
      if (isNativeApp()) {
        // App 内：系统分享面板可直接保存到相册
        if ((await shareFileNative({ filename, data: png, title: copy.slides.shareTitle })) === "shared") toast(copy.slides.exportedNative, "success");
      } else {
        triggerDownload(png, filename);
        setSavedImage(png);
        toast(copy.slides.exported, "success");
      }
    } catch (error) {
      console.warn("[slides] 单页导出失败", error);
      toast(copy.slides.exportFailed, "warning");
    } finally {
      setExporting(null);
    }
  };

  const exportAll = async () => {
    if (!deck || exporting) return;
    const nodes = deck.slides.map((_, index) => slideNodes.current[index]).filter((node): node is HTMLDivElement => Boolean(node));
    if (nodes.length === 0) return;
    setExporting("all");
    try {
      const zip = await exportSlidesZip(nodes, fileStem);
      if (isNativeApp()) {
        if ((await shareFileNative({ filename: `${fileStem}.zip`, data: zip, title: copy.slides.shareTitle })) === "shared") toast(copy.slides.exportedNative, "success");
      } else {
        triggerDownload(URL.createObjectURL(zip), `${fileStem}.zip`);
        toast(copy.slides.exported, "success");
      }
    } catch (error) {
      console.warn("[slides] ZIP 导出失败", error);
      toast(copy.slides.exportFailed, "warning");
    } finally {
      setExporting(null);
    }
  };

  const themeOptions = (elderMode ? THEME_ORDER.slice(0, 2) : THEME_ORDER).map((id) => ({ value: id, label: copy.slides.themes[id] }));

  return (
    <>
      <PageHeader title={copy.slides.title} subtitle={copy.slides.subtitle} backTo="/create" actions={<StoreLinkChip />} />

      <div className={cx("grid gap-4", !elderMode && "lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
        <div className="flex flex-col gap-4">
          <VoiceInputCard label={copy.slides.ideaLabel} placeholder={copy.slides.ideaPlaceholder} value={idea} onChange={setIdea} rows={3} />
          <GlassCard className="ls-anim-rise flex flex-col gap-4">
            {elderMode ? null : (
              <div className="flex flex-col gap-2">
                <span className="text-label font-semibold text-ink-2">{copy.slides.ratioLabel}</span>
                <Segmented
                  ariaLabel={copy.slides.ratioLabel}
                  value={aspectRatio}
                  onChange={(value) => void pushStyle({ aspectRatio: value })}
                  options={[
                    { value: "9:16", label: copy.slides.ratioPortrait },
                    { value: "16:9", label: copy.slides.ratioLandscape }
                  ]}
                  block
                />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <span className="text-label font-semibold text-ink-2">{copy.slides.themeLabel}</span>
              <Segmented ariaLabel={copy.slides.themeLabel} value={themeId} onChange={(value) => void pushStyle({ themeId: value })} options={themeOptions} block />
            </div>
          </GlassCard>
          <GlassButton
            variant="primary"
            size="lg"
            block
            loading={generate.loading}
            onClick={onGenerate}
            icon={deck ? <RefreshCw aria-hidden="true" size={20} /> : <LayoutTemplate aria-hidden="true" size={20} />}
          >
            {generate.loading ? copy.common.generating : deck ? copy.slides.regenerate : copy.slides.generate}
          </GlassButton>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {drafts.active ? (
            <UndoRollbackBar versionNumber={drafts.versionNumber} onRollback={() => void drafts.rollbackToPrevious()} busy={drafts.busy} />
          ) : null}
          {generate.error ? (
            <PlainErrorCard error={generate.error} onRetry={onGenerate} onUseDemo={() => setDemoMode(true)} onEditInput={generate.clearError} />
          ) : null}

          <GlassCard
            material="thick"
            title={copy.slides.previewLabel}
            subtitle={deck ? copy.slides.editHint : undefined}
            className="ls-anim-rise min-w-0"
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
            {deck ? (
              <>
                <div
                  ref={scrollerRef}
                  onScroll={onScroll}
                  className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc((100%-var(--pw))/2)] pb-3 pt-1"
                  style={{ ["--pw" as string]: `${previewWidth}px`, scrollbarWidth: "thin" }}
                >
                  {deck.slides.map((slide, index) => (
                    <ScaledSlide
                      key={`${slide.pageIndex}-${index}`}
                      slide={slide}
                      aspectRatio={effectiveRatio}
                      themeId={themeId}
                      previewWidth={previewWidth}
                      onEdit={() => openEdit(index)}
                      registerNode={(node) => {
                        slideNodes.current[index] = node;
                      }}
                    />
                  ))}
                </div>
                <p className="text-center text-label font-semibold text-ink-3" aria-live="polite">
                  {copy.slides.pageOf(currentPage + 1, deck.slides.length)}
                </p>
                <div className={cx("mt-3 grid gap-3", !elderMode && "sm:grid-cols-2")}>
                  <GlassButton
                    variant={elderMode ? "primary" : "glass"}
                    size={elderMode ? "lg" : "md"}
                    block
                    loading={exporting === "page"}
                    disabled={exporting !== null}
                    onClick={() => void exportCurrent()}
                    icon={<Download aria-hidden="true" size={18} />}
                  >
                    {exporting === "page" ? copy.slides.exporting : copy.slides.exportCurrent}
                  </GlassButton>
                  <GlassButton
                    variant={elderMode ? "glass" : "primary"}
                    size={elderMode ? "lg" : "md"}
                    block
                    loading={exporting === "all"}
                    disabled={exporting !== null}
                    onClick={() => void exportAll()}
                    icon={<FileArchive aria-hidden="true" size={18} />}
                  >
                    {exporting === "all" ? copy.slides.exporting : copy.slides.exportAll}
                  </GlassButton>
                </div>
              </>
            ) : (
              <p className="text-body text-ink-3">{copy.slides.emptyHint}</p>
            )}
          </GlassCard>
        </div>
      </div>

      <Sheet
        open={edit !== null}
        onClose={() => setEdit(null)}
        title={copy.slides.editTitle}
        closeLabel={copy.common.close}
        footer={
          <>
            <GlassButton variant="primary" size={elderMode ? "lg" : "md"} onClick={() => void saveEdit()}>
              {copy.slides.saveEdit}
            </GlassButton>
            <GlassButton size={elderMode ? "lg" : "md"} onClick={() => setEdit(null)}>
              {copy.common.cancel}
            </GlassButton>
          </>
        }
      >
        {edit ? (
          <div className="flex flex-col gap-4 pb-2">
            <TextField
              label={copy.slides.headlineLabel}
              value={edit.headline}
              maxLength={40}
              onChange={(event) => setEdit({ ...edit, headline: event.target.value })}
              className="text-h3 font-bold"
            />
            <TextAreaField
              label={copy.slides.bodyLabel}
              hint={copy.slides.bodyHint}
              value={edit.body}
              rows={4}
              onChange={(event) => setEdit({ ...edit, body: event.target.value })}
            />
            <TextField label={copy.slides.badgeLabel} value={edit.badge} maxLength={16} onChange={(event) => setEdit({ ...edit, badge: event.target.value })} />
          </div>
        ) : null}
      </Sheet>

      <Sheet open={savedImage !== null} onClose={() => setSavedImage(null)} title={copy.slides.longPressTitle} closeLabel={copy.common.close}>
        {savedImage ? (
          <div className="flex flex-col items-center gap-3 pb-2">
            <p className="text-body text-ink-2">{copy.slides.longPressHint}</p>
            <img
              src={savedImage}
              alt={copy.slides.longPressTitle}
              className="max-h-[56vh] w-auto rounded-[14px] shadow-[0_12px_30px_-14px_rgba(0,0,0,0.5)]"
            />
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
