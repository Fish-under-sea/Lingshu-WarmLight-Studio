import { APP_BRAND_CONFIG } from "@lingshu/shared";
import type { CopyDict } from "./types";

/** 长辈模式：大白话文案。 */
export const ELDER_COPY: CopyDict = {
  brand: {
    slogan: APP_BRAND_CONFIG.elderSloganZh,
    subtitle: APP_BRAND_CONFIG.elderSplashSubtitleZh
  },
  nav: {
    create: "创作",
    works: "作品",
    store: "店铺",
    settings: "设置",
    ariaLabel: "主导航"
  },
  badge: {
    live: "实时 AI 生成模式",
    demo: "演示体验模式（当前为内置示例，填钥匙后解锁实时生成）",
    liveTitle: "钥匙已经填好，AI 正在帮您实时写",
    demoTitle: "现在看到的是示例，点这里去填钥匙"
  },
  common: {
    copy: "复制全文去发抖音/微信",
    copied: "复制好了，去抖音或微信里粘贴就行",
    copyFailed: "没复制上，请用手指长按文字再点「复制」",
    readAloud: "大声读给我听",
    stopReading: "别读了",
    ttsUnsupported: "这个手机暂时不能朗读",
    retry: "再试一次",
    save: "保存",
    saved: "保存好了",
    cancel: "先不了",
    confirm: "确定",
    delete: "删掉",
    back: "返回上一页",
    close: "关上",
    generating: "AI 正在写，请稍等一下…",
    demoSampleTag: "内置示例",
    aiTag: "AI 帮您写的",
    advanced: "更多设置（可以让孩子帮忙）",
    open: "打开看看"
  },
  voice: {
    button: "按住说话，动动嘴就能写",
    listening: "正在听您说…说完点一下",
    stop: "说完了",
    unsupportedTitle: "这个浏览器不能直接听您说话",
    unsupportedHint: "不要紧：点一下输入框，再点手机键盘上的小话筒，一样能说话打字。",
    permissionDenied: "手机没让用话筒，请让孩子帮忙在设置里打开话筒权限。"
  },
  undo: {
    label: (n) => `刚才那版更好？（当前第 ${n} 版）`,
    action: (n) => `回到上一版（当前第 ${n} 版）`
  },
  teleprompter: {
    open: "打开大字提词器边看边拍",
    title: "大字提词器",
    slow: "慢一点",
    medium: "正常速度",
    play: "开始滚动",
    pause: "停一下",
    restart: "从头再来",
    bigger: "字再大点",
    normalSize: "字小一点",
    exit: "不看了"
  }
};
