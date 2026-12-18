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
,
  store: {
    title: "我家店铺记忆卡",
    subtitle: "填一次就记住了，以后写词、做海报都会自动带上",
    nameLabel: "店名招牌",
    namePlaceholder: "比如：老张社区鲜肉铺",
    categoryLabel: "主要卖什么",
    categoryPlaceholder: "比如：鲜肉、卤味",
    pointsLabel: "拿手卖点（一行写一条）",
    pointsPlaceholder: "比如：每天早上新鲜到货",
    pointsHint: "想到几条写几条，最多 8 条",
    promoLabel: "最近有什么优惠",
    promoPlaceholder: "比如：周末买满 50 块送一把香葱",
    addressLabel: "店在哪、怎么联系",
    addressPlaceholder: "比如：幸福里东门第 3 间，早 6 点到晚 7 点",
    autoInjectLabel: "自动带上我家店信息",
    autoInjectHint: "打开后，AI 写东西时会自动写上您的店名和优惠",
    save: "保存我家店铺信息",
    saved: "记住了！以后会自动带上",
    fillSample: "先用示例店铺试试",
    sampleFilled: "示例填好了，改成您家的再保存",
    nameRequired: "先写上店名招牌哦",
    linked: (name) => `已带上【${name}】招牌信息（点此修改）`,
    notLinked: "点此填一次自家店名，以后写词自动带上"
  },
  copywriting: {
    title: "写宣传词",
    subtitle: "挑一个说话的味道，AI 帮您写好，能直接念、能直接发",
    toneLabel: "想用什么口气说",
    tones: { shop_shout: "门店促销吆喝", douyin_live: "抖音真人口播", wechat_group: "微信群接龙团购", craft_story: "良心手艺故事" },
    ideaLabel: "想宣传点啥",
    ideaPlaceholder: "比如：店里今天新到了烟台大樱桃，买三斤送一斤",
    generate: "帮我写宣传词",
    regenerate: "不满意，再写一版",
    resultTitle: "写好的宣传词",
    emptyHint: "先说说想宣传点啥，再点上面的大按钮",
    revisionsLabel: "想怎么改，点一下就行",
    reviseFestive: "改得更喜庆热闹",
    reviseShorter: "改短一点更好念",
    revisePromo: "把优惠再突出点",
    editLabel: "自己动手改几个字",
    saveEdit: "改好了，保存",
    editSaved: "保存好了，随时能回到上一版",
    reasonGenerated: "AI 写的",
    reasonEdited: "自己改的",
    needIdea: "先说一句想宣传啥哦"
  },
  create: {
    title: "今天想宣传店里的什么好东西？",
    ideaLabel: "说说想宣传点啥",
    ideaPlaceholder: "直接打字，或者点上面大按钮说话。比如：店里今天新到了烟台树熟大樱桃，买三斤送一斤，帮我做一套发抖音的宣传词和海报！",
    seedsLabel: "不知道说啥？点一个试试",
    generateAll: "一键帮我生成全套宣传作品",
    generatingAll: "AI 正在一起写，请稍等…",
    needIdea: "先说一句想宣传啥哦",
    resultsTitle: "帮您做好的东西",
    copyCardTitle: "抖音口播宣传词",
    coverCardTitle: "竖屏封面海报",
    coverFallbackNote: "没填画图钥匙，先给您排了一张文字海报，一样能发",
    sceneCardTitle: "商品配图",
    sceneSkipped: "填了画图钥匙，这里就能画出好看的商品图",
    storyboardCardTitle: "6 格傻瓜跟拍分镜卡",
    shoot: "镜头怎么拍",
    say: "嘴里念什么",
    retryCard: "再做一次",
    saveCard: "存到我的作品",
    savedCard: "存好了",
    saveAll: "全部存到我的作品",
    savedAll: "整套都存好了，在「作品」里能找到",
    openInTool: "接着改",
    toolsTitle: "单独做一样",
    tools: {
      copywriting: { title: "写宣传词", desc: "说一句，帮您写好能念的词" },
      slides: { title: "做手机海报 PPT", desc: "几张图左右滑，能存到相册" },
      songwriting: { title: "编顺口溜配乐", desc: "押韵好记，还能读给您听" },
      sop: { title: "15 秒拍抖音指导", desc: "一步一步教您拍，带大字提词器" }
    }
  }
};
