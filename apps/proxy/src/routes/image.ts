import { Hono } from "hono";
import {
  UPSTREAM_TIMEOUT_MS,
  buildGatewayError,
  type ByokEndpointCredentials,
  type ImageAspectRatio,
  type ImageProxyRequestBody,
  type ImageProxyResponse
} from "@lingshu/shared";
import { extractByokHeaders } from "../middleware/redactLogger.js";
import {
  bearerHeaders,
  dashscopeGetTask,
  dashscopeSubmit,
  fetchUpstreamJson,
  respondError,
  sleep,
  type UpstreamResult
} from "../upstream.js";

/** 硅基流动 Kolors 支持的尺寸里，按比例取最接近的一档（Kolors 不提供 16:9 横版，取正方形）。 */
const SILICONFLOW_SIZE: Record<ImageAspectRatio, { size: string; width: number; height: number }> = {
  "9:16": { size: "720x1280", width: 720, height: 1280 },
  "16:9": { size: "1024x1024", width: 1024, height: 1024 },
  "1:1": { size: "1024x1024", width: 1024, height: 1024 }
};

/** 通义万相文生图的尺寸写法为「宽*高」。 */
const WANX_SIZE: Record<ImageAspectRatio, { size: string; width: number; height: number }> = {
  "9:16": { size: "720*1280", width: 720, height: 1280 },
  "16:9": { size: "1280*720", width: 1280, height: 720 },
  "1:1": { size: "1024*1024", width: 1024, height: 1024 }
};

type ImageOutcome = Omit<ImageProxyResponse, "ok" | "providerId">;

async function generateWithSiliconFlow(
  credentials: ByokEndpointCredentials,
  body: ImageProxyRequestBody
): Promise<UpstreamResult<ImageOutcome>> {
  const size = SILICONFLOW_SIZE[body.aspectRatio];
  const result = await fetchUpstreamJson<{ images?: Array<{ url?: string }> }>(
    `${credentials.baseUrl}/images/generations`,
    {
      method: "POST",
      headers: bearerHeaders(credentials.apiKey),
      body: JSON.stringify({ model: credentials.model, prompt: body.prompt, image_size: size.size, batch_size: 1 })
    }
  );
  if (!result.ok) return result;
  const url = result.data.images?.[0]?.url;
  if (!url) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
  return { ok: true, data: { imageUrl: url, mimeType: "image/png", width: size.width, height: size.height } };
}

async function generateWithWanx(
  credentials: ByokEndpointCredentials,
  body: ImageProxyRequestBody
): Promise<UpstreamResult<ImageOutcome>> {
  const size = WANX_SIZE[body.aspectRatio];
  const submitted = await dashscopeSubmit(credentials, "/services/aigc/text2image/image-synthesis", {
    input: { prompt: body.prompt },
    parameters: { size: size.size, n: 1 }
  });
  if (!submitted.ok) return submitted;

  // 万相为异步任务：代理在 45 秒内每 2 秒轮询一次，对前端呈现为同步接口。
  const deadline = Date.now() + UPSTREAM_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await sleep(2_000);
    const task = await dashscopeGetTask(credentials, submitted.data);
    if (!task.ok) return task;
    if (task.data.task_status === "SUCCEEDED") {
      const url = task.data.results?.find((item) => typeof item.url === "string")?.url;
      if (!url) return { ok: false, error: buildGatewayError("UPSTREAM_BAD_RESPONSE") };
      return { ok: true, data: { imageUrl: url, mimeType: "image/png", width: size.width, height: size.height } };
    }
  }
  return { ok: false, error: buildGatewayError("UPSTREAM_TIMEOUT") };
}

function parseImageBody(raw: unknown): ImageProxyRequestBody | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { prompt, aspectRatio } = raw as Record<string, unknown>;
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 1500) return null;
  if (aspectRatio !== "9:16" && aspectRatio !== "16:9" && aspectRatio !== "1:1") return null;
  return { prompt: prompt.trim(), aspectRatio };
}

export const imageRouter = new Hono();

/** 生图无状态转发：兼容硅基流动 /images/generations 与通义万相 text2image 异步协议。 */
imageRouter.post("/", async (c) => {
  const extracted = extractByokHeaders(c, "IMAGE_KEY_NOT_SET");
  if (!extracted.ok) return respondError(c, extracted.error);
  const body = parseImageBody(await c.req.json().catch(() => null));
  if (!body) return respondError(c, buildGatewayError("BAD_REQUEST"));

  const { credentials } = extracted;
  let outcome: UpstreamResult<ImageOutcome>;
  if (credentials.protocol === "siliconflow_images") outcome = await generateWithSiliconFlow(credentials, body);
  else if (credentials.protocol === "dashscope_wanx_image") outcome = await generateWithWanx(credentials, body);
  else return respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "该服务商不支持生图" }));

  if (!outcome.ok) return respondError(c, outcome.error);
  const response: ImageProxyResponse = { ok: true, providerId: credentials.presetId, ...outcome.data };
  return c.json(response);
});
