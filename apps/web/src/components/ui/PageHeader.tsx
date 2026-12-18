import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useCopy } from "../../copy/useCopy";

export interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** 二级页面的返回地址 */
  backTo?: string;
  actions?: ReactNode;
}

/** 页面标题区：大标题 + 副标题 + 可选返回链接与操作区。 */
export function PageHeader({ title, subtitle, backTo, actions }: PageHeaderProps) {
  const copy = useCopy();
  return (
    <div className="ls-anim-rise mb-4 flex flex-wrap items-end gap-3 pt-1">
      <div className="min-w-0 basis-full sm:basis-0 sm:flex-1">
        {backTo ? (
          <Link
            to={backTo}
            className="ls-press mb-1 inline-flex min-h-tap items-center gap-1 rounded-pill pr-3 text-label font-semibold text-ink-3 hover:text-ink"
          >
            <ChevronLeft aria-hidden="true" size={18} />
            {copy.common.back}
          </Link>
        ) : null}
        <h1 className="text-h1 font-bold leading-tight tracking-tight text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-body text-ink-3">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
