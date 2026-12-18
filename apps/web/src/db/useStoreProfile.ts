import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import type { StoreProfileRecord } from "@lingshu/shared";
import { scopedQuery } from "./dexie";

/**
 * 订阅当前工作区的店铺资料。
 * loading 为 true 表示还在读取；profile 为 null 表示尚未填写。
 * injectable 是开启了「自动带上店铺信息」且填写了店名的资料，供 Prompt 使用。
 */
export function useStoreProfile(): {
  loading: boolean;
  profile: StoreProfileRecord | null;
  injectable: StoreProfileRecord | null;
} {
  const query = useMemo(() => scopedQuery(), []);
  const profile = useLiveQuery(async () => (await query.storeProfile()) ?? null, [query]);
  const loading = profile === undefined;
  const value = profile ?? null;
  const injectable = value && value.autoInjectToPrompts && value.storeName.trim() ? value : null;
  return { loading, profile: value, injectable };
}
