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
,
  store: {
    title: "店铺资料",
    subtitle: "填写一次，生成文案、海报与脚本时自动带上",
    nameLabel: "店铺名称",
    namePlaceholder: "例如：老张社区鲜肉铺",
    categoryLabel: "主营品类",
    categoryPlaceholder: "例如：鲜肉与家常熟食",
    pointsLabel: "核心卖点",
    pointsPlaceholder: "每行一条，例如：每天清晨到货",
    pointsHint: "最多 8 条，每条不超过 80 字",
    promoLabel: "近期优惠",
    promoPlaceholder: "例如：周末买满 50 元送香葱",
    addressLabel: "地址与联系方式",
    addressPlaceholder: "例如：幸福里社区东门第 3 间 · 早 6 点到晚 7 点",
    autoInjectLabel: "生成时自动带上店铺信息",
    autoInjectHint: "关闭后，生成内容不会引用店名、优惠与地址",
    save: "保存店铺资料",
    saved: "店铺资料已保存",
    fillSample: "填入示例店铺",
    sampleFilled: "已填入示例，可以按需修改后保存",
    nameRequired: "请先填写店铺名称",
    linked: (name) => `已关联：${name}`,
    notLinked: "填写店铺资料，生成内容会自动带上"
  },
  copywriting: {
    title: "口播文案",
    subtitle: "选择文风，一键生成可直接念出来、发出去的宣传词",
    toneLabel: "文风",
    tones: { shop_shout: "门店吆喝", douyin_live: "抖音口播", wechat_group: "社群团购", craft_story: "品牌故事" },
    ideaLabel: "想宣传什么",
    ideaPlaceholder: "描述商品、活动或卖点，例如：烟台樱桃到店，买三斤送一斤",
    generate: "生成文案",
    regenerate: "重新生成",
    resultTitle: "文案",
    emptyHint: "输入想宣传的内容后点击「生成文案」",
    revisionsLabel: "快速改稿",
    reviseFestive: "更热闹",
    reviseShorter: "更精简",
    revisePromo: "突出优惠",
    editLabel: "手动修改",
    saveEdit: "保存为新版本",
    editSaved: "已保存为新版本",
    reasonGenerated: "AI 生成",
    reasonEdited: "手动修改",
    needIdea: "请先描述想宣传的内容"
  },
  create: {
    title: "今天想宣传什么？",
    ideaLabel: "一句话描述",
    ideaPlaceholder: "描述商品、活动或卖点，例如：烟台樱桃到店，买三斤送一斤",
    seedsLabel: "试试示例",
    generateAll: "生成全套素材",
    generatingAll: "正在并行生成…",
    needIdea: "请先描述想宣传的内容",
    resultsTitle: "生成结果",
    copyCardTitle: "口播文案",
    coverCardTitle: "9:16 封面海报",
    coverFallbackNote: "未配置生图服务，已用排版海报代替",
    sceneCardTitle: "商品氛围图",
    sceneSkipped: "配置生图 Key 后可生成实拍风格配图",
    storyboardCardTitle: "6 格拍摄分镜",
    shoot: "镜头",
    say: "台词",
    retryCard: "重试",
    saveCard: "存入作品",
    savedCard: "已存入作品",
    saveAll: "全部存入作品",
    savedAll: "整套素材已存入作品",
    openInTool: "继续编辑",
    toolsTitle: "专项工具",
    tools: {
      copywriting: { title: "口播文案", desc: "4 种文风，支持快速改稿与撤销" },
      slides: { title: "竖屏海报", desc: "多页滑动海报，导出 PNG 与 ZIP" },
      songwriting: { title: "顺口溜配乐", desc: "押韵歌词，可生成配乐或朗读" },
      sop: { title: "15 秒脚本", desc: "三段式拍摄指导 + 提词器" }
    }
  }
};
