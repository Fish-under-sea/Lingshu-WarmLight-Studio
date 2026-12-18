/**
 * 网关错误码与双套文案。
 * 每个错误码都同时提供标准模式（简洁产品化）与长辈模式（大白话）的标题、说明和修复按钮文案。
 */

export type GatewayErrorCode =
  | "AUTH_KEY_MISSING"
  | "AUTH_INVALID_KEY"
  | "QUOTA_EXHAUSTED"
  | "RATE_LIMITED"
  | "UPSTREAM_TIMEOUT"
  | "CONTENT_FILTERED"
  | "MUSIC_KEY_NOT_SET"
  | "IMAGE_KEY_NOT_SET"
  | "VIDEO_KEY_NOT_SET"
  | "NETWORK_OFFLINE"
  | "BAD_REQUEST"
  | "UPSTREAM_BAD_RESPONSE"
  | "UPSTREAM_ERROR";

/** 修复按钮要执行的动作，由前端 PlainErrorCard 解释。 */
export type GatewayErrorAction = "open_settings" | "retry" | "edit_input" | "use_demo" | "none";

export interface GatewayErrorCopy {
  title: string;
  message: string;
  actionLabel: string;
}

export interface GatewayErrorDefinition {
  httpStatus: number;
  action: GatewayErrorAction;
  standard: GatewayErrorCopy;
  elder: GatewayErrorCopy;
}

/** 代理与前端之间传递的统一错误载荷。 */
export interface GatewayErrorPayload {
  ok: false;
  errorCode: GatewayErrorCode;
  /** 标准模式说明文案（代理侧默认填写） */
  messagePlainZh: string;
  httpStatus: number;
  /** 上游返回的、已脱敏且截断的原始片段，仅用于排查 */
  upstreamDetail?: string;
  retryAfterSec?: number;
}

export const GATEWAY_ERROR_MAP: Record<GatewayErrorCode, GatewayErrorDefinition> = {
  AUTH_KEY_MISSING: {
    httpStatus: 401,
    action: "open_settings",
    standard: {
      title: "尚未配置 API Key",
      message: "在设置中填写对应服务的 API Key 后即可实时生成；也可以先开启演示模式体验。",
      actionLabel: "前往设置"
    },
    elder: {
      title: "还没填通行钥匙",
      message: "要先在「设置」里把钥匙填好，才能让 AI 帮您写。不想填也没关系，可以先打开演示体验看看效果。",
      actionLabel: "带我去填钥匙"
    }
  },
  AUTH_INVALID_KEY: {
    httpStatus: 401,
    action: "open_settings",
    standard: {
      title: "API Key 无效",
      message: "服务商拒绝了这个 Key，请检查是否复制完整、是否已过期或选错了服务商。",
      actionLabel: "检查 Key"
    },
    elder: {
      title: "钥匙好像不对",
      message: "这把钥匙打不开门，可能是没复制全，或者已经过期了。请让孩子帮忙重新复制一遍。",
      actionLabel: "去重新填钥匙"
    }
  },
  QUOTA_EXHAUSTED: {
    httpStatus: 402,
    action: "open_settings",
    standard: {
      title: "账户余额不足",
      message: "服务商账户额度已用完，充值后重试，或在设置中切换到其他服务商。",
      actionLabel: "切换服务商"
    },
    elder: {
      title: "账户里没钱了",
      message: "AI 服务的账户余额用完了，充上一点钱就能接着用。",
      actionLabel: "去设置看看"
    }
  },
  RATE_LIMITED: {
    httpStatus: 429,
    action: "retry",
    standard: {
      title: "请求过于频繁",
      message: "服务商正在限流，稍等几秒后重试。",
      actionLabel: "重试"
    },
    elder: {
      title: "点得太快啦",
      message: "AI 有点忙不过来，歇几秒钟再点一下就好。",
      actionLabel: "再试一次"
    }
  },
  UPSTREAM_TIMEOUT: {
    httpStatus: 504,
    action: "retry",
    standard: {
      title: "生成超时",
      message: "上游服务 45 秒内未响应，可能是网络波动或服务繁忙。",
      actionLabel: "重试"
    },
    elder: {
      title: "等太久没回音",
      message: "网络可能有点慢，AI 没来得及回话。再点一次试试。",
      actionLabel: "再试一次"
    }
  },
  CONTENT_FILTERED: {
    httpStatus: 422,
    action: "edit_input",
    standard: {
      title: "内容未通过审核",
      message: "描述中可能包含敏感或违反广告法的词语，修改描述后重试。",
      actionLabel: "修改描述"
    },
    elder: {
      title: "有些词不让用",
      message: "您说的话里可能有「最好」「第一」这类广告不让用的词，换个说法再试试。",
      actionLabel: "改一改再写"
    }
  },
  MUSIC_KEY_NOT_SET: {
    httpStatus: 424,
    action: "none",
    standard: {
      title: "未配置音乐服务",
      message: "当前可以朗读歌词或复制歌词与曲风提示，配置音乐 Key 后可生成成曲。",
      actionLabel: "知道了"
    },
    elder: {
      title: "还不能配成歌",
      message: "没填音乐钥匙也不要紧，可以先让手机按节奏念一遍，或者把歌词复制走。",
      actionLabel: "好的"
    }
  },
  IMAGE_KEY_NOT_SET: {
    httpStatus: 424,
    action: "none",
    standard: {
      title: "未配置生图服务",
      message: "已改用排版海报卡代替 AI 配图，配置生图 Key 后可生成实拍风格图片。",
      actionLabel: "知道了"
    },
    elder: {
      title: "还不能画图",
      message: "没填画图钥匙，先给您排了一张好看的文字海报，一样能发。",
      actionLabel: "好的"
    }
  },
  VIDEO_KEY_NOT_SET: {
    httpStatus: 424,
    action: "none",
    standard: {
      title: "未配置视频服务",
      message: "已提供静态分镜卡，配置视频 Key 后可生成动态分镜。",
      actionLabel: "知道了"
    },
    elder: {
      title: "还不能做视频",
      message: "先照着这几张拍摄卡片拍就行，一样好用。",
      actionLabel: "好的"
    }
  },
  NETWORK_OFFLINE: {
    httpStatus: 0,
    action: "use_demo",
    standard: {
      title: "网络不可用",
      message: "无法连接到代理服务，请检查网络，或开启演示模式离线体验。",
      actionLabel: "开启演示模式"
    },
    elder: {
      title: "没连上网",
      message: "手机好像没网了，看看 Wi-Fi 或流量开了没有。也可以先用演示体验。",
      actionLabel: "先用演示体验"
    }
  },
  BAD_REQUEST: {
    httpStatus: 400,
    action: "edit_input",
    standard: {
      title: "请求参数有误",
      message: "输入内容为空或格式不正确，请补充后重试。",
      actionLabel: "修改输入"
    },
    elder: {
      title: "还没说清楚",
      message: "要先写几句或说几句想宣传的东西，AI 才知道帮您写什么。",
      actionLabel: "回去补一句"
    }
  },
  UPSTREAM_BAD_RESPONSE: {
    httpStatus: 502,
    action: "retry",
    standard: {
      title: "结果格式异常",
      message: "AI 返回的内容无法解析，通常重新生成一次即可。",
      actionLabel: "重新生成"
    },
    elder: {
      title: "AI 写乱了",
      message: "AI 这次写得有点乱，再让它写一遍就好。",
      actionLabel: "让它重写一遍"
    }
  },
  UPSTREAM_ERROR: {
    httpStatus: 502,
    action: "retry",
    standard: {
      title: "服务暂时不可用",
      message: "上游服务返回了错误，请稍后重试。",
      actionLabel: "重试"
    },
    elder: {
      title: "AI 那边出了点小状况",
      message: "不是您的问题，等一会儿再点一次试试。",
      actionLabel: "再试一次"
    }
  }
};

const QUOTA_HINTS = /(insufficient|balance|quota|arrearage|余额|欠费|额度)/i;
const FILTER_HINTS = /(content[_\s-]?filter|sensitive|DataInspectionFailed|moderation|违规|敏感|审核)/i;

/** 截断并抹去疑似密钥的片段，确保上游原文不会把 Key 带回前端或日志。 */
export function sanitizeUpstreamDetail(rawBody: string): string {
  return rawBody
    .replace(/(sk|ak|key)[-_][A-Za-z0-9_-]{8,}/gi, "$1-****")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer ****")
    .slice(0, 300);
}

export function buildGatewayError(
  errorCode: GatewayErrorCode,
  extra: Partial<Pick<GatewayErrorPayload, "upstreamDetail" | "retryAfterSec" | "httpStatus">> = {}
): GatewayErrorPayload {
  const def = GATEWAY_ERROR_MAP[errorCode];
  return {
    ok: false,
    errorCode,
    messagePlainZh: def.standard.message,
    httpStatus: extra.httpStatus ?? def.httpStatus,
    ...(extra.upstreamDetail !== undefined ? { upstreamDetail: extra.upstreamDetail } : {}),
    ...(extra.retryAfterSec !== undefined ? { retryAfterSec: extra.retryAfterSec } : {})
  };
}

/** 把上游 HTTP 状态码与响应体映射为统一的大白话错误。status 为 0 表示网络层失败。 */
export function toPlainGatewayError(status: number, rawBody: string): GatewayErrorPayload {
  const body = rawBody ?? "";
  const upstreamDetail = body ? sanitizeUpstreamDetail(body) : undefined;
  const withDetail = upstreamDetail !== undefined ? { upstreamDetail } : {};

  if (status === 0) return buildGatewayError("NETWORK_OFFLINE", withDetail);
  if (FILTER_HINTS.test(body)) return buildGatewayError("CONTENT_FILTERED", withDetail);
  if (status === 402 || QUOTA_HINTS.test(body)) return buildGatewayError("QUOTA_EXHAUSTED", withDetail);
  if (status === 401 || status === 403) return buildGatewayError("AUTH_INVALID_KEY", withDetail);
  if (status === 429) return buildGatewayError("RATE_LIMITED", withDetail);
  if (status === 408 || status === 504 || status === 524) return buildGatewayError("UPSTREAM_TIMEOUT", withDetail);
  if (status === 400 || status === 422) return buildGatewayError("BAD_REQUEST", { ...withDetail, httpStatus: status });
  return buildGatewayError("UPSTREAM_ERROR", { ...withDetail, httpStatus: status >= 400 ? status : 502 });
}

/** 前端统一抛出的错误类型，携带结构化载荷。 */
export class GatewayError extends Error {
  readonly payload: GatewayErrorPayload;

  constructor(payload: GatewayErrorPayload) {
    super(`${payload.errorCode}: ${payload.messagePlainZh}`);
    this.name = "GatewayError";
    this.payload = payload;
  }
}

export function isGatewayErrorPayload(value: unknown): value is GatewayErrorPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { ok?: unknown }).ok === false &&
    typeof (value as { errorCode?: unknown }).errorCode === "string" &&
    (value as { errorCode: string }).errorCode in GATEWAY_ERROR_MAP
  );
}
