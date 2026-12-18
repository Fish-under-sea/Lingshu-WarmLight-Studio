import { APP_BRAND_CONFIG } from "@lingshu/shared";
import type { CopyDict } from "./types";

/** 标准模式：简洁的产品化文案。 */
export const STANDARD_COPY: CopyDict = {
  brand: {
    slogan: APP_BRAND_CONFIG.sloganZh,
    subtitle: APP_BRAND_CONFIG.splashSubtitleZh
  },
  nav: {
    create: "创作",
    works: "作品",
    store: "店铺",
    settings: "设置",
    ariaLabel: "主导航"
  },
  badge: {
    live: "实时 AI",
    demo: "演示模式 · 示例数据",
    liveTitle: "已连接你的 AI 服务，内容实时生成",
    demoTitle: "当前为内置示例数据，配置 API Key 后可实时生成。点击前往设置"
  },
  common: {
    copy: "复制",
    copied: "已复制",
    copyFailed: "复制失败，请长按文本手动复制",
    readAloud: "朗读",
    stopReading: "停止朗读",
    ttsUnsupported: "当前浏览器不支持语音朗读",
    retry: "重试",
    save: "保存",
    saved: "已保存",
    cancel: "取消",
    confirm: "确定",
    delete: "删除",
    back: "返回",
    close: "关闭",
    generating: "生成中…",
    demoSampleTag: "内置示例",
    aiTag: "AI 创作",
    advanced: "高级设置",
    open: "打开"
  },
  voice: {
    button: "语音输入",
    listening: "正在听…点击结束",
    stop: "结束",
    unsupportedTitle: "当前浏览器不支持语音识别",
    unsupportedHint: "可以使用手机键盘上的麦克风按钮进行语音输入。",
    permissionDenied: "麦克风权限被拒绝，请在浏览器设置中允许后重试。"
  },
  undo: {
    label: (n) => `当前 v${n}`,
    action: (n) => `撤销到 v${n - 1}`
  },
  teleprompter: {
    open: "打开提词器",
    title: "提词器",
    slow: "慢速",
    medium: "中速",
    play: "开始",
    pause: "暂停",
    restart: "从头",
    bigger: "放大字号",
    normalSize: "标准字号",
    exit: "退出"
  }
};
