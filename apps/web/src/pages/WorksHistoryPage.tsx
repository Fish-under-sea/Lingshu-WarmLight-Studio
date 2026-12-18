import { Clapperboard, FileText, FolderOpen, LayoutTemplate, Layers, Music4, PencilLine, Sparkles, Trash2, type LucideIcon } from "lucide-react";
import type {
  CopywritingPayload,
  DouyinSopPayload,
  DraftVersionRecord,
  JinglePayload,
  ProjectRecord,
  SlideDeckPayload,
  WorkbenchBundlePayload,
  WorkbenchModuleKind
} from "@lingshu/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cx } from "../components/glass/Glass";
import { GlassButton } from "../components/glass/GlassButton";
import { GlassCard } from "../components/glass/GlassCard";
import { Chip } from "../components/ui/Chip";
import { PageHeader } from "../components/ui/PageHeader";
import { Sheet } from "../components/ui/Sheet";
import { useToast } from "../components/ui/Toast";
import { useCopy } from "../copy/useCopy";
import { scopedQuery } from "../db/dexie";
import { useAppearance } from "../theme/AppearanceContext";

type FilterKey = "all" | Exclude<WorkbenchModuleKind, "workbench_bundle">;
const FILTERS: FilterKey[] = ["all", "copywriting", "mobile_slides", "songwriting", "douyin_15s_sop"];

const KIND_META: Record<WorkbenchModuleKind, { icon: LucideIcon; route: string }> = {
  workbench_bundle: { icon: Layers, route: "/create" },
  copywriting: { icon: FileText, route: "/create/copywriting" },
  mobile_slides: { icon: LayoutTemplate, route: "/create/slides" },
  songwriting: { icon: Music4, route: "/create/songwriting" },
  douyin_15s_sop: { icon: Clapperboard, route: "/create/douyin-sop" }
};

interface WorkItem {
  project: ProjectRecord;
  preview: string;
  versionNumber: number;
}

/** 从当前版本载荷里取一段纯文本作为卡片预览。 */
function previewOf(kind: WorkbenchModuleKind, draft: DraftVersionRecord | undefined): string {
  if (!draft) return "";
  const payload = draft.payload as unknown;
  switch (kind) {
    case "copywriting":
      return (payload as CopywritingPayload).textZh ?? "";
    case "mobile_slides":
      return ((payload as SlideDeckPayload).slides ?? []).map((slide) => slide.headline).join(" · ");
    case "songwriting":
      return ((payload as JinglePayload).lyricsZh ?? "").replace(/\n/g, " / ");
    case "douyin_15s_sop":
      return ((payload as DouyinSopPayload).frames ?? []).map((frame) => frame.whatToSayZh).join(" ");
    case "workbench_bundle": {
      const bundle = payload as WorkbenchBundlePayload;
      return bundle.copy?.textZh ?? bundle.sop?.frames.map((frame) => frame.whatToSayZh).join(" ") ?? "";
    }
    default:
      return "";
  }
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const pad = (value: number) => String(value).padStart(2, "0");
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (sameDay) return hm;
  const md = `${date.getMonth() + 1}月${date.getDate()}日`;
  return date.getFullYear() === now.getFullYear() ? `${md} ${hm}` : `${date.getFullYear()}年${md}`;
}

/** 作品库（/works）：实时列表、类型筛选、示例 / AI 角标、继续编辑与二次确认删除。 */
export function WorksHistoryPage() {
  const copy = useCopy();
  const toast = useToast();
  const navigate = useNavigate();
  const { elderMode } = useAppearance();
  const query = useMemo(() => scopedQuery(), []);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [pendingDelete, setPendingDelete] = useState<ProjectRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const items = useLiveQuery(async (): Promise<WorkItem[]> => {
    const projects = await query.projectsNewestFirst();
    return Promise.all(
      projects.map(async (project) => {
        const draft = await query.draft(project.activeDraftVersionId);
        return { project, preview: previewOf(project.moduleKind, draft), versionNumber: draft?.versionNumber ?? 1 };
      })
    );
  }, [query]);

  const visible = (items ?? []).filter((item) => filter === "all" || item.project.moduleKind === filter);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await query.deleteProject(pendingDelete.projectId);
      toast(copy.works.deleted, "success");
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const btnSize = elderMode ? "lg" : "md";

  return (
    <>
      <PageHeader
        title={copy.works.title}
        subtitle={copy.works.subtitle}
        actions={items ? <span className="text-label font-semibold text-ink-3">{copy.works.count(items.length)}</span> : undefined}
      />

      <div
        role="group"
        aria-label={copy.works.filterLabel}
        className={cx("mb-4", elderMode ? "grid grid-cols-3 gap-2 sm:grid-cols-5" : "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1")}
      >
        {FILTERS.map((key) => (
          <Chip
            key={key}
            selected={filter === key}
            onClick={() => setFilter(key)}
            className={cx("shrink-0", elderMode && "min-h-btn justify-center text-body")}
          >
            {copy.works.filters[key]}
          </Chip>
        ))}
      </div>

      {items === undefined ? (
        <div className="grid place-items-center py-16" role="status">
          <span className="ls-spinner" aria-hidden="true" />
        </div>
      ) : visible.length === 0 ? (
        <GlassCard className="ls-anim-rise flex flex-col items-center gap-3 py-10 text-center">
          <FolderOpen aria-hidden="true" size={40} className="text-ink-3" />
          <p className="text-h3 font-bold text-ink">{copy.works.emptyTitle}</p>
          <p className="max-w-[28em] text-body text-ink-2">{copy.works.emptyBody}</p>
          <GlassButton variant="primary" size={btnSize} onClick={() => navigate("/create")} icon={<Sparkles aria-hidden="true" size={18} />}>
            {copy.works.emptyAction}
          </GlassButton>
        </GlassCard>
      ) : (
        <ul className={cx("grid grid-cols-1 gap-3", !elderMode && "md:grid-cols-2 xl:grid-cols-3")}>
          {visible.map(({ project, preview, versionNumber }) => {
            const meta = KIND_META[project.moduleKind];
            const Icon = meta.icon;
            const title = project.titleZh.trim() || copy.works.untitled;
            return (
              <li key={project.projectId} className="ls-anim-rise">
                <GlassCard className="flex h-full flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent">
                      <Icon aria-hidden="true" size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body font-bold text-ink">{title}</p>
                      <p className="text-caption text-ink-3">
                        {copy.works.kinds[project.moduleKind]} · v{versionNumber} · {copy.works.updatedAt(formatTime(project.updatedAt))}
                      </p>
                    </div>
                    <span
                      className={cx(
                        "shrink-0 rounded-pill px-2.5 py-0.5 text-caption font-bold",
                        project.isDemoSample ? "bg-[var(--status-warning-soft)] text-warn" : "bg-[var(--status-success-soft)] text-ok"
                      )}
                    >
                      {project.isDemoSample ? copy.common.demoSampleTag : copy.common.aiTag}
                    </span>
                  </div>
                  {preview ? <p className="line-clamp-3 text-label leading-relaxed text-ink-2">{preview}</p> : null}
                  <div className="mt-auto flex gap-2">
                    <Link
                      to={`${meta.route}?project=${encodeURIComponent(project.projectId)}`}
                      className={cx(
                        "ls-press ls-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-btn font-semibold",
                        elderMode ? "min-h-btn text-body" : "min-h-tap text-label"
                      )}
                    >
                      <PencilLine aria-hidden="true" size={18} />
                      {copy.works.continueEdit}
                    </Link>
                    <GlassButton
                      variant="ghost"
                      size={btnSize}
                      aria-label={`${copy.common.delete}：${title}`}
                      onClick={() => setPendingDelete(project)}
                      icon={<Trash2 aria-hidden="true" size={18} />}
                    >
                      {elderMode ? copy.common.delete : null}
                    </GlassButton>
                  </div>
                </GlassCard>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={copy.works.deleteTitle}
        closeLabel={copy.common.close}
        footer={
          <>
            <GlassButton variant="danger" size={btnSize} loading={deleting} onClick={() => void confirmDelete()}>
              {copy.works.deleteConfirm}
            </GlassButton>
            <GlassButton size={btnSize} onClick={() => setPendingDelete(null)}>
              {copy.common.cancel}
            </GlassButton>
          </>
        }
      >
        <p className="pb-2 text-body text-ink-2">{pendingDelete ? copy.works.deleteBody(pendingDelete.titleZh.trim() || copy.works.untitled) : null}</p>
      </Sheet>
    </>
  );
}
