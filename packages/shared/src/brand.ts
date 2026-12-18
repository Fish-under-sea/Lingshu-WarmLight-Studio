/** 品牌名称与口号的单一配置源。标准模式与长辈模式各有一套口号。 */
export interface BrandConfig {
  brandCode: string;
  productNameZh: string;
  shortNameZh: string;
  productNameEn: string;
  /** 默认（主流）模式口号 */
  sloganZh: string;
  splashSubtitleZh: string;
  /** 长辈模式口号（大白话） */
  elderSloganZh: string;
  elderSplashSubtitleZh: string;
  alternativeNames: Array<{
    code: string;
    nameZh: string;
    sloganZh: string;
  }>;
}

export const APP_BRAND_CONFIG: BrandConfig = {
  brandCode: "lingshu",
  productNameZh: "灵枢-暖光工坊",
  shortNameZh: "灵枢-暖光工坊",
  productNameEn: "Lingshu WarmLight Studio",
  sloganZh: "一句话，生成整套宣传素材",
  splashSubtitleZh: "口播文案 · 竖屏海报 · 顺口溜配乐 · 15 秒拍摄脚本",
  elderSloganZh: "动动嘴，好生意传千里 —— 零基础也能拍出抖音好广告",
  elderSplashSubtitleZh: "说话就能写文案 · 做海报 · 配顺口溜 · 教您拍抖音",
  alternativeNames: [
    {
      code: "paihaodian",
      nameZh: "拍好店",
      sloganZh: "拍好自家店，街坊看得见 —— 说话就能做抖音宣传"
    },
    {
      code: "goodbiz",
      nameZh: "好生意工坊",
      sloganZh: "会说话就会做宣传 —— 咱店老板自己的抖音小帮手"
    }
  ]
};
