/**
 * UI 文案字典的类型。标准模式与长辈模式的两套文案都必须满足此类型，
 * 由编译器保证两边的 key 一一对应。页面组件一律通过 useCopy() 取文案，不硬编码 UI 句子。
 */
export interface CopyDict {
  brand: {
    slogan: string;
    subtitle: string;
  };
  nav: {
    create: string;
    works: string;
    store: string;
    settings: string;
    ariaLabel: string;
  };
  badge: {
    live: string;
    demo: string;
    liveTitle: string;
    demoTitle: string;
  };
  common: {
    copy: string;
    copied: string;
    copyFailed: string;
    readAloud: string;
    stopReading: string;
    ttsUnsupported: string;
    retry: string;
    save: string;
    saved: string;
    cancel: string;
    confirm: string;
    delete: string;
    back: string;
    close: string;
    generating: string;
    demoSampleTag: string;
    aiTag: string;
    advanced: string;
    open: string;
  };
  voice: {
    button: string;
    listening: string;
    stop: string;
    unsupportedTitle: string;
    unsupportedHint: string;
    permissionDenied: string;
  };
  undo: {
    label: (versionNumber: number) => string;
    action: (versionNumber: number) => string;
  };
  teleprompter: {
    open: string;
    title: string;
    slow: string;
    medium: string;
    play: string;
    pause: string;
    restart: string;
    bigger: string;
    normalSize: string;
    exit: string;
  };
  store: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    categoryLabel: string;
    categoryPlaceholder: string;
    pointsLabel: string;
    pointsPlaceholder: string;
    pointsHint: string;
    promoLabel: string;
    promoPlaceholder: string;
    addressLabel: string;
    addressPlaceholder: string;
    autoInjectLabel: string;
    autoInjectHint: string;
    save: string;
    saved: string;
    fillSample: string;
    sampleFilled: string;
    nameRequired: string;
    linked: (storeName: string) => string;
    notLinked: string;
  };
  copywriting: {
    title: string;
    subtitle: string;
    toneLabel: string;
    tones: Record<"shop_shout" | "douyin_live" | "wechat_group" | "craft_story", string>;
    ideaLabel: string;
    ideaPlaceholder: string;
    generate: string;
    regenerate: string;
    resultTitle: string;
    emptyHint: string;
    revisionsLabel: string;
    reviseFestive: string;
    reviseShorter: string;
    revisePromo: string;
    editLabel: string;
    saveEdit: string;
    editSaved: string;
    reasonGenerated: string;
    reasonEdited: string;
    needIdea: string;
  };
  create: {
    title: string;
    ideaLabel: string;
    ideaPlaceholder: string;
    seedsLabel: string;
    generateAll: string;
    generatingAll: string;
    needIdea: string;
    resultsTitle: string;
    copyCardTitle: string;
    coverCardTitle: string;
    coverFallbackNote: string;
    sceneCardTitle: string;
    sceneSkipped: string;
    storyboardCardTitle: string;
    shoot: string;
    say: string;
    retryCard: string;
    saveCard: string;
    savedCard: string;
    saveAll: string;
    savedAll: string;
    openInTool: string;
    toolsTitle: string;
    tools: Record<"copywriting" | "slides" | "songwriting" | "sop", { title: string; desc: string }>;
  };
  slides: {
    title: string;
    subtitle: string;
    ideaLabel: string;
    ideaPlaceholder: string;
    generate: string;
    regenerate: string;
    needIdea: string;
    ratioLabel: string;
    ratioPortrait: string;
    ratioLandscape: string;
    themeLabel: string;
    themes: Record<"festive_red" | "gold_trust" | "fresh_green" | "warm_orange", string>;
    previewLabel: string;
    pageOf: (current: number, total: number) => string;
    editHint: string;
    editTitle: string;
    headlineLabel: string;
    bodyLabel: string;
    bodyHint: string;
    badgeLabel: string;
    saveEdit: string;
    reasonEdited: string;
    reasonTheme: string;
    emptyHint: string;
    exportCurrent: string;
    exportAll: string;
    exporting: string;
    exported: string;
    exportFailed: string;
    longPressTitle: string;
    longPressHint: string;
  };
}
