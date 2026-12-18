/**
 * 国内主流 BYOK 服务商预设。所有 apiKey 的初始值恒为空字符串，严禁写入任何真实或伪造的密钥。
 * 端点格式只使用各服务商官方文档公开的接口。
 */

export type ProviderCapability = "text" | "image" | "music" | "video";

/** 代理侧据此选择请求与响应的协议转换方式。 */
export type ProviderProtocol =
  | "openai_chat" // POST {baseUrl}/chat/completions
  | "siliconflow_images" // POST {baseUrl}/images/generations，参数 image_size，返回 images[].url
  | "dashscope_wanx_image" // POST {baseUrl}/services/aigc/text2image/image-synthesis（异步任务）+ GET {baseUrl}/tasks/{id}
  | "dashscope_wanx_video" // POST {baseUrl}/services/aigc/video-generation/video-synthesis（异步任务）+ GET {baseUrl}/tasks/{id}
  | "minimax_music"; // POST {baseUrl}/music_generation

export interface ByokProviderPreset {
  presetId: string;
  providerLabelZh: string;
  capability: ProviderCapability;
  protocol: ProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  /** 恒为空字符串，用户在本地填写 */
  apiKey: "";
  /** 给用户的填写提示 */
  hintZh: string;
}

export const BYOK_PROVIDER_PRESETS: readonly ByokProviderPreset[] = [
  {
    presetId: "deepseek_openai",
    providerLabelZh: "DeepSeek",
    capability: "text",
    protocol: "openai_chat",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    apiKey: "",
    hintZh: "在 DeepSeek 开放平台创建 API Key"
  },
  {
    presetId: "qwen_dashscope_text",
    providerLabelZh: "通义千问（阿里云百炼）",
    capability: "text",
    protocol: "openai_chat",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    defaultModel: "qwen-plus",
    apiKey: "",
    hintZh: "阿里云百炼控制台 → API-KEY 管理"
  },
  {
    presetId: "doubao_ark_text",
    providerLabelZh: "豆包（火山方舟）",
    capability: "text",
    protocol: "openai_chat",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    defaultModel: "",
    apiKey: "",
    hintZh: "模型处填写火山方舟控制台中的推理接入点 ID（ep- 开头）或已开通的模型名"
  },
  {
    presetId: "custom_openai_compat",
    providerLabelZh: "自定义（OpenAI 兼容）",
    capability: "text",
    protocol: "openai_chat",
    baseUrl: "",
    defaultModel: "",
    apiKey: "",
    hintZh: "填写兼容 /chat/completions 的 Base URL 与模型名"
  },
  {
    presetId: "siliconflow_image",
    providerLabelZh: "硅基流动 · Kolors 生图",
    capability: "image",
    protocol: "siliconflow_images",
    baseUrl: "https://api.siliconflow.cn/v1",
    defaultModel: "Kwai-Kolors/Kolors",
    apiKey: "",
    hintZh: "硅基流动控制台 → API 密钥"
  },
  {
    presetId: "qwen_wanx_image",
    providerLabelZh: "通义万相 · 文生图",
    capability: "image",
    protocol: "dashscope_wanx_image",
    baseUrl: "https://dashscope.aliyuncs.com/api/v1",
    defaultModel: "wanx2.1-t2i-turbo",
    apiKey: "",
    hintZh: "与通义千问共用百炼 API Key"
  },
  {
    presetId: "minimax_music",
    providerLabelZh: "MiniMax · 音乐生成",
    capability: "music",
    protocol: "minimax_music",
    baseUrl: "https://api.minimax.chat/v1",
    defaultModel: "music-1.5",
    apiKey: "",
    hintZh: "MiniMax 开放平台 → 接口密钥；模型可按账户开通情况调整"
  },
  {
    presetId: "qwen_wanx_video",
    providerLabelZh: "通义万相 · 文生视频",
    capability: "video",
    protocol: "dashscope_wanx_video",
    baseUrl: "https://dashscope.aliyuncs.com/api/v1",
    defaultModel: "wanx2.1-t2v-turbo",
    apiKey: "",
    hintZh: "与通义千问共用百炼 API Key"
  }
];

export function findProviderPreset(presetId: string): ByokProviderPreset | undefined {
  return BYOK_PROVIDER_PRESETS.find((preset) => preset.presetId === presetId);
}

export function presetsForCapability(capability: ProviderCapability): ByokProviderPreset[] {
  return BYOK_PROVIDER_PRESETS.filter((preset) => preset.capability === capability);
}
