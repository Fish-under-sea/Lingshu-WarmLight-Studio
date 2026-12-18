import { Store } from "lucide-react";
import { Link } from "react-router-dom";
import { useCopy } from "../../copy/useCopy";
import { useStoreProfile } from "../../db/useStoreProfile";
import { cx } from "../glass/Glass";

/** 店铺关联胶囊：显示是否已自动带上店铺信息，点击跳转店铺页。 */
export function StoreLinkChip({ className }: { className?: string }) {
  const copy = useCopy();
  const { loading, injectable } = useStoreProfile();
  if (loading) return null;
  return (
    <Link
      to="/store"
      className={cx(
        "ls-press inline-flex min-h-tap max-w-full items-center gap-2 rounded-pill px-3.5 py-1 text-label font-semibold",
        injectable
          ? "bg-accent-soft text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_35%,transparent)]"
          : "lg lg-thin lg-flat lg-pill text-ink-2",
        className
      )}
    >
      <Store aria-hidden="true" size={16} className="shrink-0" />
      <span className="truncate">{injectable ? copy.store.linked(injectable.storeName) : copy.store.notLinked}</span>
    </Link>
  );
}
