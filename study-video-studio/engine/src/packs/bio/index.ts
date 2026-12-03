// Stage & camera helpers for Bio Bauhaus discipline
export { BauhausStage, Place, Callout45 } from '../../stage/BauhausStage';
export type { BauhausStageProps, PlaceProps, Callout45Props } from '../../stage/BauhausStage';
export { CamZoomStage, type CamZoomStageProps } from '../../assets/scientific/cam-zoom-stage';

// 6 Bio-specific molecular mechanical actions (single import entry from ../../packs/bio)
export {
  DockLock,
  type DockLockProps,
  SlashCleave,
  type SlashCleaveProps,
  DuplicateSplit,
  type DuplicateSplitProps,
  SnapInsert,
  type SnapInsertProps,
  ParticleStream,
  type ParticleStreamProps,
  TransferArc,
  type TransferArcProps,
} from '../../motion';

// Core8 cutaway organelles & ports
export * from '../../assets/scientific';

// 抽屉 1：细胞宏观结构
export * from '../../assets/scientific/cell-frame';
export * from '../../assets/scientific/endoplasmic-reticulum';
export * from '../../assets/scientific/golgi-apparatus';
export * from '../../assets/scientific/lysosome';
export * from '../../assets/scientific/peroxisome';

// 抽屉 2：膜与转运机制
export * from '../../assets/scientific/membrane-receptor';
export * from '../../assets/scientific/membrane-segment';
export * from '../../assets/scientific/translocon-channel';
export * from '../../assets/scientific/transport-vesicle';
export * from '../../assets/scientific/snare-pair';
export * from '../../assets/scientific/glycan-chain';

// 抽屉 3：核酸与基因表达
export * from '../../assets/scientific/chromosome';
export * from '../../assets/scientific/dna';
export * from '../../assets/scientific/dna-double-helix';
export * from '../../assets/scientific/dna-segment';
export * from '../../assets/scientific/histone-tail';
export * from '../../assets/scientific/nucleosome';
export {
  NucleosomeAtom,
  NUCLEOSOME_CONFIG,
  type NucleosomeProps as NucleosomeAtomProps,
  type NucleosomeState as NucleosomeAtomState,
  type NucleosomeCharge,
} from '../../assets/scientific/nucleosome-atoms';
export * from '../../assets/scientific/plasmid';
export {
  Plasmid,
  type PlasmidProps,
  plasmidDefaults,
  resolvePlasmidMorph as resolvePlasmidV2Morph,
  type PlasmidState as PlasmidV2State,
  type PlasmidMorph as PlasmidV2Morph,
} from '../../assets/scientific/plasmid-v2';
export * from '../../assets/scientific/mrna-strand';
export * from '../../assets/scientific/trna-molecule';
export * from '../../assets/scientific/_parts';

// 抽屉 4：蛋白质与能量机器
export * from '../../assets/scientific/polypeptide-chain';
export * from '../../assets/scientific/ribosome';
export * from '../../assets/scientific/proteasome-26s';
export * from '../../assets/scientific/regulatory-protein';
export * from '../../assets/scientific/modification-tag';
export * from '../../assets/scientific/nucleotide-energy';
