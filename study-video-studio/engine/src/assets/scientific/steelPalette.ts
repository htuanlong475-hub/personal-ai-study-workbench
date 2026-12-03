import { C } from '../../theme';
import { desaturate, mix, shade, tint } from '../../lib/color';

/**
 * 核糖体蛋白外骨骼专用中性钢青灰语义色族（严格派生自 theme.ts C，零硬编码十六进制色，与 C.blue 严格区隔）。
 */
export const steelBase = desaturate(mix(mix(C.ink, C.blue, 0.28), C.white, 0.36), 0.72);
export const steelLight = tint(steelBase, 0.28);
export const steelDark = shade(steelBase, 0.28);
export const amberInk = mix(C.yellow, C.ink, 0.42);
export const warmGold = mix(C.yellow, C.red, 0.22);
