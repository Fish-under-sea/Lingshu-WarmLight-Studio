import { GATEWAY_ERROR_MAP, type GatewayErrorCode, type GatewayErrorCopy } from "@lingshu/shared";
import { useAppearance } from "../theme/AppearanceContext";
import { ELDER_COPY } from "./elder";
import { STANDARD_COPY } from "./standard";
import type { CopyDict } from "./types";

/** 按当前是否开启长辈模式返回对应的文案字典。 */
export function useCopy(): CopyDict {
  const { elderMode } = useAppearance();
  return elderMode ? ELDER_COPY : STANDARD_COPY;
}

/** 网关错误同样区分两套文案。 */
export function useErrorCopy(): (code: GatewayErrorCode) => GatewayErrorCopy {
  const { elderMode } = useAppearance();
  return (code) => (elderMode ? GATEWAY_ERROR_MAP[code].elder : GATEWAY_ERROR_MAP[code].standard);
}
