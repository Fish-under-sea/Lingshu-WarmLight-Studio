/** 模板资产的商用版权溯源。任何模板必须通过 assertCommercialSafeProvenance 才能入库或展示。 */

export type CommercialLicenseId = "CleanRoom-Original" | "MIT" | "Apache-2.0" | "CC0-1.0";

export const COMMERCIAL_LICENSE_ALLOWLIST: readonly CommercialLicenseId[] = [
  "CleanRoom-Original",
  "MIT",
  "Apache-2.0",
  "CC0-1.0"
];

export interface TemplateProvenanceMeta {
  templateId: string;
  commercialSafe: boolean;
  licenseId: string;
  authorOrAttribution: string;
  createdAt: string;
  /** 不得引用 AGPL / GPL 来源 */
  derivedFrom: string[];
}

const COPYLEFT_PATTERN = /\b(A?GPL|LGPL|SSPL|CC-BY-NC)/i;

export class ProvenanceViolationError extends Error {
  constructor(templateId: string, reason: string) {
    super(`模板 ${templateId} 未通过商用溯源校验：${reason}`);
    this.name = "ProvenanceViolationError";
  }
}

export function assertCommercialSafeProvenance(meta: TemplateProvenanceMeta): void {
  if (meta.commercialSafe !== true) {
    throw new ProvenanceViolationError(meta.templateId, "commercialSafe 不为 true");
  }
  if (!(COMMERCIAL_LICENSE_ALLOWLIST as readonly string[]).includes(meta.licenseId)) {
    throw new ProvenanceViolationError(meta.templateId, `许可证 ${meta.licenseId} 不在白名单内`);
  }
  if (!meta.authorOrAttribution.trim()) {
    throw new ProvenanceViolationError(meta.templateId, "缺少作者或归属信息");
  }
  const copyleftSource = meta.derivedFrom.find((source) => COPYLEFT_PATTERN.test(source));
  if (copyleftSource) {
    throw new ProvenanceViolationError(meta.templateId, `引用了传染性许可证来源 ${copyleftSource}`);
  }
}
