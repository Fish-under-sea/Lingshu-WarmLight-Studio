import { createContext, createElement, useContext, useMemo, type ReactNode } from "react";
import {
  BYOK_HEADERS,
  DEFAULT_TENANT_SCOPE,
  GatewayError,
  buildGatewayError,
  isGatewayErrorPayload,
  type AsyncJobProxyResponse,
  type AsyncMediaJobResult,
  type ChatProxyResponse,
  type GatewayAuthMode,
  type GatewayErrorCode,
  type ImageGenerateResult,
  type ImageProxyResponse,
  type ProbeResponse,
  type ProviderCallContext,
  type ProviderCapability,
  type TextGenerateResult,
  type UnifiedProviderGateway
} from "@lingshu/shared";
import type { RuntimeMode } from "../components/shell/RuntimeModeBadge";
import { resolveAuthMode, toCredentials, useByokSettings, type ByokSettings } from "./credentials";
import { createDemoGateway } from "./demoAdapter";
import { createDirectGateway, probeDirect } from "./directGateway";

/**
 * 服务商调用方式：
 * - proxy（默认，浏览器 / PWA）：经本地无状态代理 /api/v1 转发，绕开浏览器跨域限制；
 * - direct（安卓 App，构建时设置 VITE_LINGSHU_TRANSPORT=direct）：App 内直接调用服务商。
 */
export const GATEWAY_TRANSPORT: "proxy" | "direct" =
  (import.meta.env.VITE_LINGSHU_TRANSPORT as string | undefined) === "direct" ? "direct" : "proxy";

/** 代理地址：开发期经 Vite 转发到 http://localhost:8787，部署时可用 VITE_LINGSHU_PROXY_BASE 覆盖。 */
export const PROXY_BASE: string = (import.meta.env.VITE_LINGSHU_PROXY_BASE as string | undefined) ?? "/api/v1";

function byokHeaders(ctx: ProviderCallContext): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (ctx.authMode === "managed_cloud" && ctx.managedBearerToken) {
    // managed_cloud 预留的 Bearer 注入点
    headers.Authorization = `Bearer ${ctx.managedBearerToken}`;
    return headers;
  }
  const credentials = ctx.credentials;
  if (!credentials) return headers;
  headers[BYOK_HEADERS.provider] = credentials.presetId;
  headers[BYOK_HEADERS.protocol] = credentials.protocol;
  headers[BYOK_HEADERS.baseUrl] = credentials.baseUrl;
  headers[BYOK_HEADERS.model] = credentials.model;
  headers[BYOK_HEADERS.apiKey] = credentials.apiKey;
  return headers;
}

/** 调用代理：网络失败映射为 NETWORK_OFFLINE，代理返回的错误载荷原样抛出为 GatewayError。 */
async function callProxy<T>(path: string, ctx: ProviderCallContext, init: { method: "GET" | "POST"; body?: unknown }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${PROXY_BASE}${path}`, {
      method: init.method,
      headers: byokHeaders(ctx),
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      ...(ctx.signal ? { signal: ctx.signal } : {})
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new GatewayError(buildGatewayError("NETWORK_OFFLINE"));
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch (error) {
    console.warn("[lingshu] 代理响应不是 JSON：", response.status, error instanceof Error ? error.name : error);
    throw new GatewayError(buildGatewayError(response.status === 404 ? "NETWORK_OFFLINE" : "UPSTREAM_BAD_RESPONSE"));
  }
  if (isGatewayErrorPayload(data)) throw new GatewayError(data);
  if (!response.ok) throw new GatewayError(buildGatewayError("UPSTREAM_ERROR", { httpStatus: response.status }));
  return data as T;
}

function requireCredentials(ctx: ProviderCallContext, missing: GatewayErrorCode): void {
  if (ctx.authMode === "byok_local" && !ctx.credentials?.apiKey) {
    throw new GatewayError(buildGatewayError(missing));
  }
}

/**
 * 浏览器端统一网关。
 * demo_offline_mock 一律交给离线演示适配器（结果带 isDemoSample: true）；其余模式真实请求 /api/v1/*。
 */
export function createBrowserGateway(demo: UnifiedProviderGateway): UnifiedProviderGateway {
  const isDemo = (ctx: ProviderCallContext) => ctx.authMode === "demo_offline_mock";

  return {
    text: {
      async generateText(ctx, request): Promise<TextGenerateResult> {
        if (isDemo(ctx)) return demo.text.generateText(ctx, request);
        requireCredentials(ctx, "AUTH_KEY_MISSING");
        const messages = [
          { role: "system" as const, content: request.systemPrompt },
          { role: "user" as const, content: request.userPrompt }
        ];
        const data = await callProxy<ChatProxyResponse>("/chat", ctx, {
          method: "POST",
          body: {
            messages,
            ...(request.temperature !== undefined ? { temperature: request.temperature } : {}),
            ...(request.maxTokens !== undefined ? { maxTokens: request.maxTokens } : {}),
            ...(request.responseFormat !== undefined ? { responseFormat: request.responseFormat } : {})
          }
        });
        return { text: data.text, model: data.model, providerId: data.providerId, isDemoSample: false };
      }
    },
    image: {
      async generateImage(ctx, request): Promise<ImageGenerateResult> {
        if (isDemo(ctx)) return demo.image.generateImage(ctx, request);
        requireCredentials(ctx, "IMAGE_KEY_NOT_SET");
        const data = await callProxy<ImageProxyResponse>("/image", ctx, { method: "POST", body: request });
        return {
          imageUrl: data.imageUrl,
          mimeType: data.mimeType,
          providerId: data.providerId,
          isDemoSample: false,
          ...(data.width !== undefined ? { width: data.width } : {}),
          ...(data.height !== undefined ? { height: data.height } : {})
        };
      }
    },
    music: {
      async submitMusic(ctx, request): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.music.submitMusic(ctx, request);
        requireCredentials(ctx, "MUSIC_KEY_NOT_SET");
        const data = await callProxy<AsyncJobProxyResponse>("/music", ctx, { method: "POST", body: request });
        return data.job;
      },
      async pollMusic(ctx, jobId): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.music.pollMusic(ctx, jobId);
        const data = await callProxy<AsyncJobProxyResponse>(`/music/${encodeURIComponent(jobId)}`, ctx, { method: "GET" });
        return data.job;
      }
    },
    video: {
      async submitVideo(ctx, request): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.video.submitVideo(ctx, request);
        requireCredentials(ctx, "VIDEO_KEY_NOT_SET");
        const data = await callProxy<AsyncJobProxyResponse>("/video", ctx, { method: "POST", body: request });
        return data.job;
      },
      async pollVideo(ctx, jobId): Promise<AsyncMediaJobResult> {
        if (isDemo(ctx)) return demo.video.pollVideo(ctx, jobId);
        const data = await callProxy<AsyncJobProxyResponse>(`/video/${encodeURIComponent(jobId)}`, ctx, { method: "GET" });
        return data.job;
      }
    }
  };
}

/** 设置页「测试连接」探针。 */
export function probeCredentials(ctx: ProviderCallContext): Promise<ProbeResponse> {
  if (GATEWAY_TRANSPORT === "direct") return probeDirect(ctx);
  return callProxy<ProbeResponse>("/health/probe", ctx, { method: "POST" });
}

/** 把任意异常规整为 GatewayError，页面据此渲染 PlainErrorCard。 */
export function toGatewayError(error: unknown): GatewayError {
  if (error instanceof GatewayError) return error;
  console.error("[lingshu] 未预期的异常：", error);
  return new GatewayError(buildGatewayError("UPSTREAM_ERROR"));
}

/* ---------------- React 上下文 ---------------- */

export interface GatewayContextValue {
  gateway: UnifiedProviderGateway;
  settings: ByokSettings;
  authMode: GatewayAuthMode;
  runtimeMode: RuntimeMode;
  /** 为某类能力构造调用上下文（自动带上该能力的凭据） */
  contextFor: (capability: ProviderCapability, signal?: AbortSignal) => ProviderCallContext;
  hasCapability: (capability: ProviderCapability) => boolean;
}

const GatewayContext = createContext<GatewayContextValue | null>(null);

export function GatewayProvider({ children }: { children: ReactNode }) {
  const settings = useByokSettings();
  const gateway = useMemo(
    () => (GATEWAY_TRANSPORT === "direct" ? createDirectGateway(createDemoGateway()) : createBrowserGateway(createDemoGateway())),
    []
  );
  const authMode = resolveAuthMode(settings);

  const value = useMemo<GatewayContextValue>(() => {
    const contextFor = (capability: ProviderCapability, signal?: AbortSignal): ProviderCallContext => {
      const credentials = toCredentials(capability, settings);
      return {
        authMode,
        tenant: DEFAULT_TENANT_SCOPE,
        ...(credentials ? { credentials } : {}),
        ...(signal ? { signal } : {})
      };
    };
    return {
      gateway,
      settings,
      authMode,
      runtimeMode: authMode === "byok_local" ? "live" : "demo",
      contextFor,
      hasCapability: (capability) => authMode === "byok_local" && Boolean(toCredentials(capability, settings))
    };
  }, [gateway, settings, authMode]);

  return createElement(GatewayContext.Provider, { value }, children);
}

export function useGatewayContext(): GatewayContextValue {
  const value = useContext(GatewayContext);
  if (!value) throw new Error("useGatewayContext 必须在 GatewayProvider 内使用");
  return value;
}
