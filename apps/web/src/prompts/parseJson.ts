import { GatewayError, buildGatewayError } from "@lingshu/shared";

/** 与 zod 的 safeParse 结构兼容的最小接口，避免前端直接依赖 zod。 */
export interface SafeParser<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: unknown };
}

/**
 * 从模型输出中提取 JSON：剥离 Markdown 代码围栏，并截取第一个完整的 {...} 片段。
 */
export function extractJsonText(raw: string): string {
  const fenced = raw.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  const body = (fenced?.[1] ?? raw).trim();
  const start = body.indexOf("{");
  if (start < 0) return body;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < body.length; i += 1) {
    const char = body[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return body.slice(start, i + 1);
    }
  }
  return body.slice(start);
}

/** 解析并校验模型输出；失败时抛出 UPSTREAM_BAD_RESPONSE，界面提示「重新生成」。 */
export function parseModelJson<T>(raw: string, schema: SafeParser<T>): T {
  let value: unknown;
  try {
    value = JSON.parse(extractJsonText(raw));
  } catch (error) {
    console.warn("[lingshu] 模型输出不是合法 JSON：", error instanceof Error ? error.message : error);
    throw new GatewayError(buildGatewayError("UPSTREAM_BAD_RESPONSE", { upstreamDetail: raw.slice(0, 200) }));
  }
  const result = schema.safeParse(value);
  if (!result.success) {
    console.warn("[lingshu] 模型输出未通过校验：", result.error);
    throw new GatewayError(buildGatewayError("UPSTREAM_BAD_RESPONSE", { upstreamDetail: raw.slice(0, 200) }));
  }
  return result.data;
}
