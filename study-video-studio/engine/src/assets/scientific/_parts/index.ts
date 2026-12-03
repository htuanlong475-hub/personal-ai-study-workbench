/**
 * 原子零件层（Atomic Parts）
 *
 * 这一层不是「素材」，是拼素材用的零件：一条骨架管、一个碱基环、一对碱基、一条链。
 * 上层素材（dna/DNADoubleHelix、plasmid/PlasmidCircular）内部可以用它们，
 * 也可以被分镜直接调用做特写（例如只画一条链做对比镜头）。
 *
 * 规矩与素材层一致：收 props，不读帧，颜色从 theme 派生。
 */

export {TubePath} from './common/TubePath';
export type {TubePathProps} from './common/TubePath';

export {DNABackbone} from './dna/DNABackbone';
export type {DNABackboneProps} from './dna/DNABackbone';

export {DNABase} from './dna/DNABase';
export type {DNABaseProps} from './dna/DNABase';

export {DNABasePair} from './dna/DNABasePair';
export type {DNABasePairProps} from './dna/DNABasePair';

export {DNAStrand} from './dna/DNAStrand';
export type {DNAStrandProps} from './dna/DNAStrand';

export {
  complementBase,
  createBaseShape,
  resolveSequence,
} from './dna/dna.geometry';

export type {
  BaseColorMap,
  BaseLetter,
  BasePairKind,
  DNAAnimationState,
  DNAHighlightState,
  StrandId,
} from './dna/dna.types';
