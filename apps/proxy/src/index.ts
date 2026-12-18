import { pathToFileURL } from "node:url";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { PROXY_DEFAULT_PORT, BYOK_HEADERS, buildGatewayError } from "@lingshu/shared";
import { redactMiddleware, safeLog } from "./middleware/redactLogger.js";
import { chatRouter } from "./routes/chat.js";
import { healthRouter } from "./routes/health.js";
import { imageRouter } from "./routes/image.js";
import { musicRouter } from "./routes/music.js";
import { videoRouter } from "./routes/video.js";
import { respondError } from "./upstream.js";

/** 允许的前端来源：本机任意端口的开发服务器，以及通过环境变量追加的部署域名。 */
const EXTRA_ORIGINS = (process.env.LINGSHU_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/;

export const app = new Hono();

app.use("*", redactMiddleware);
app.use(
  "/api/*",
  cors({
    origin: (origin) => (LOCAL_ORIGIN.test(origin) || EXTRA_ORIGINS.includes(origin) ? origin : null),
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", ...Object.values(BYOK_HEADERS)],
    maxAge: 600
  })
);
app.use(
  "/api/*",
  bodyLimit({
    maxSize: 256 * 1024,
    onError: (c) => respondError(c, buildGatewayError("BAD_REQUEST", { upstreamDetail: "请求体过大" }))
  })
);

app.route("/api/v1/health", healthRouter);
app.route("/api/v1/chat", chatRouter);
app.route("/api/v1/image", imageRouter);
app.route("/api/v1/music", musicRouter);
app.route("/api/v1/video", videoRouter);

app.notFound((c) => c.json({ ok: false, errorCode: "BAD_REQUEST", messagePlainZh: "接口不存在", httpStatus: 404 }, 404));
app.onError((error, c) => {
  safeLog("error", `未处理异常：${error.name}: ${error.message}`);
  return respondError(c, buildGatewayError("UPSTREAM_ERROR"));
});

const isEntry = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntry) {
  const port = Number(process.env.LINGSHU_PROXY_PORT ?? PROXY_DEFAULT_PORT);
  const hostname = process.env.LINGSHU_PROXY_HOST ?? "0.0.0.0";
  serve({ fetch: app.fetch, port, hostname }, (info) => {
    safeLog("info", `代理已启动：http://${hostname}:${info.port}（无状态 BYOK，不落盘任何密钥）`);
  });
}
