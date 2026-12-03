export type CellPanoramaViewMode = 'iconic' | 'cutaway';

export type CellPanoramaState = 'overview' | 'focus-organelle' | 'cytosol-flow';

export type CellPanoramaFocusTarget = 'nucleus' | 'er' | 'golgi' | 'mito' | 'lyso' | 'pm';

export interface CellPanoramaPort {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

export interface CellPanoramaSpec {
  width?: number;
  height?: number;
  viewMode?: CellPanoramaViewMode;
  state?: CellPanoramaState;
  focusTarget?: CellPanoramaFocusTarget;
  progress?: number;
  idlePhase?: number;
  showLabels?: boolean;
  standalone?: boolean;
}

export interface CellPanoramaProps extends CellPanoramaSpec {
  className?: string;
}

export type CellPanoramaPortMap = Record<
  | 'nucleusCenter'
  | 'erCenter'
  | 'golgiCenter'
  | 'mitoPrimary'
  | 'mitoSecondary'
  | 'lysoPrimary'
  | 'pmOuterTop'
  | 'pmInnerTop'
  | 'pmOuterRight'
  | 'pmInnerRight'
  | 'pmOuterBottom'
  | 'pmInnerBottom'
  | 'pmOuterLeft'
  | 'pmInnerLeft',
  CellPanoramaPort
>;

export const CELL_PANORAMA_DEFAULTS = {
  width: 520,
  height: 380,
  rx: 224,
  ry: 156,
  membraneThickness: 12,
  viewMode: 'cutaway' as CellPanoramaViewMode,
  state: 'overview' as CellPanoramaState,
  focusTarget: 'nucleus' as CellPanoramaFocusTarget,
  progress: 0.65,
  idlePhase: 0,
  showLabels: false,
  standalone: false,
} as const;

export const CELL_PANORAMA_ORGANELLES = {
  nucleus: { cx: -76, cy: -12, r: 60 },
  nucleolus: { cx: -90, cy: -22, r: 19 },
  centrosome: { cx: -12, cy: -42 },
  er: { cx: 14, cy: 10 },
  golgi: { cx: 92, cy: -48 },
  mitos: [
    { cx: 104, cy: 58, rot: -24, scale: 1.0 },
    { cx: -126, cy: 76, rot: 26, scale: 0.84 },
    { cx: 12, cy: 104, rot: 7, scale: 0.78 },
  ],
  lysos: [
    { cx: -148, cy: -66, r: 17 },
    { cx: 152, cy: -8, r: 14 },
  ],
} as const;
