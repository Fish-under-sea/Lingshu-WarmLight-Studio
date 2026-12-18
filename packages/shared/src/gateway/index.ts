/**
 * 统一模型网关契约：四大 Adapter（文本、图像、音乐、视频）与代理 REST DTO。
 * 每个结果都强制携带 isDemoSample，用于诚实区分离线示例与真实 AI 产出。
 */

import type { TenantScope } from "../schema/index.js";
import type { GatewayErrorPayload } from "./errors.js";
import type { ProviderProtocol } from "./presets.js";

export * from "./errors.js";
export * from "./presets.js";

export type GatewayAuthMode = "byok_local" | "managed_cloud" | "demo_offline_mock";

export interface ByokEndpointCredentials {
  presetId: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface ProviderCallContext {
  authMode: GatewayAuthMode;
  tenant: TenantScope;
  credentials?: ByokEndpointCredentials;
  /** managed_cloud 模式预留的 Bearer 注入点 */
  managedBearerToken?: string;
  signal?: AbortSignal;
}

/* ---------------- 文本 ---------------- */

export interface TextGenerateRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  /** json 模式下前端负责解析与校验 */
  responseFormat?: "text" | "json";
}

export interface TextGenerateResult {
  text: string;
  model: string;
  providerId: string;
  isDemoSample: boolean;
}

export interface TextAdapter {
  generateText(ctx: ProviderCallContext, request: TextGenerateRequest): Promise<TextGenerateResult>;
}

/* ---------------- 图像 ---------------- */

export type ImageAspectRatio = "9:16" | "16:9" | "1:1";

export interface ImageGenerateRequest {
  prompt: string;
  aspectRatio: ImageAspectRatio;
}

export interface ImageGenerateResult {
  imageUrl: string;
  mimeType: "image/png" | "image/jpeg";
  width?: number;
  height?: number;
  providerId: string;
  isDemoSample: boolean;
}

export interface ImageAdapter {
  generateImage(ctx: ProviderCallContext, request: ImageGenerateRequest): Promise<ImageGenerateResult>;
}

/* ---------------- 异步媒体（音乐 / 视频） ---------------- */

export type AsyncJobStatus = "queued" | "running" | "succeeded" | "failed";

export interface AsyncMediaJobResult {
  jobId: string;
  status: AsyncJobStatus;
  resultUrl?: string;
  mimeType?: "audio/mpeg" | "video/mp4";
  durationSec?: number;
  error?: GatewayErrorPayload;
  providerId: string;
  isDemoSample: boolean;
}

export interface MusicSubmitRequest {
  lyricsZh: string;
  stylePromptZh: string;
}

export interface MusicAdapter {
  submitMusic(ctx: ProviderCallContext, request: MusicSubmitRequest): Promise<AsyncMediaJobResult>;
  pollMusic(ctx: ProviderCallContext, jobId: string): Promise<AsyncMediaJobResult>;
}

export interface VideoSubmitRequest {
  prompt: string;
  aspectRatio: "9:16" | "16:9";
}

export interface VideoAdapter {
  submitVideo(ctx: ProviderCallContext, request: VideoSubmitRequest): Promise<AsyncMediaJobResult>;
  pollVideo(ctx: ProviderCallContext, jobId: string): Promise<AsyncMediaJobResult>;
}

export interface UnifiedProviderGateway {
  text: TextAdapter;
  image: ImageAdapter;
  music: MusicAdapter;
  video: VideoAdapter;
}

/* ---------------- 代理 REST 契约 ---------------- */

export const PROXY_SERVICE_NAME = "lingshu-proxy";
export const PROXY_VERSION = "3.0.1";
export const PROXY_DEFAULT_PORT = 8787;
export const UPSTREAM_TIMEOUT_MS = 45_000;

/** BYOK 凭据只通过请求头逐次透传，代理不落盘、不记录。 */
export const BYOK_HEADERS = {
  provider: "X-BYOK-Provider",
  protocol: "X-BYOK-Protocol",
  baseUrl: "X-BYOK-Base-Url",
  apiKey: "X-BYOK-Api-Key",
  model: "X-BYOK-Model"
} as const;

export interface HealthResponse {
  ok: true;
  service: typeof PROXY_SERVICE_NAME;
  version: string;
  statelessByok: true;
}

export interface ProbeResponse {
  ok: true;
  providerId: string;
  model: string;
  latencyMs: number;
  /**
   * live_request：真实向服务商发起了极小请求并成功；
   * credentials_format：该服务商没有可免费调用的探测接口，只校验了 Key 与地址格式（界面必须如实提示）。
   */
  checkLevel: "live_request" | "credentials_format";
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatProxyRequestBody {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json";
}

export interface ChatProxyResponse {
  ok: true;
  text: string;
  model: string;
  providerId: string;
}

export interface ImageProxyRequestBody {
  prompt: string;
  aspectRatio: ImageAspectRatio;
}

export interface ImageProxyResponse {
  ok: true;
  imageUrl: string;
  mimeType: "image/png" | "image/jpeg";
  width?: number;
  height?: number;
  providerId: string;
}

export interface MusicProxyRequestBody {
  lyricsZh: string;
  stylePromptZh: string;
}

export interface VideoProxyRequestBody {
  prompt: string;
  aspectRatio: "9:16" | "16:9";
}

export interface AsyncJobProxyResponse {
  ok: true;
  job: AsyncMediaJobResult;
}

export type ProxyResponse<T> = T | GatewayErrorPayload;
