import { useCallback, useEffect, useRef, useState } from "react";
import type { GatewayErrorPayload } from "@lingshu/shared";
import { toGatewayError } from "./client";

/**
 * 包装一次网关调用：管理 loading、错误载荷与取消。
 * 组件卸载或重复调用时会中止上一次请求；所有异常都规整为 GatewayErrorPayload 交给 PlainErrorCard。
 */
export function useGatewayTask<TArgs extends unknown[], TResult>(
  task: (signal: AbortSignal, ...args: TArgs) => Promise<TResult>
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GatewayErrorPayload | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(async (...args: TArgs): Promise<TResult | undefined> => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError(null);
    try {
      return await taskRef.current(controller.signal, ...args);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return undefined;
      setError(toGatewayError(caught).payload);
      return undefined;
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setLoading(false);
      }
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { run, loading, error, clearError };
}
