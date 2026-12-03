import { clamp, easeInOutQuad, lerp } from '../../../lib/anim';
import {
  GLYCAN_CHAIN_CONFIG,
  type GlycanChainState,
  type MonosaccharideKind,
} from './glycanChainConfig';

export type GlycanNode = {
  id: string;
  kind: MonosaccharideKind;
  x: number;
  y: number;
  r: number;
  opacity: number;
  highlighted?: boolean;
};

export type GlycanEdge = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  opacity: number;
  dashed?: boolean;
};

export type GlycanChainGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  anchorPos: { x: number; y: number };
  anchorLabel: string;
  cleaveLineY: number | null;
  nodes: GlycanNode[];
  edges: GlycanEdge[];
  stateLabel: string;
};

export function computeGlycanChainGeometry(input: {
  width: number;
  height: number;
  state: GlycanChainState;
  progress: number;
}): GlycanChainGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const r = GLYCAN_CHAIN_CONFIG.SUGAR_R;
  const stepY = GLYCAN_CHAIN_CONFIG.STEP_Y;
  const anchorPos = { x: cx, y: cy + 250 };
  const detachY = input.state === 'cleaved' ? lerp(28, 92, easeP) : 0;
  const baseY = anchorPos.y - stepY - detachY;

  const nodes: GlycanNode[] = [];
  const edges: GlycanEdge[] = [];

  const addNode = (
    id: string,
    kind: MonosaccharideKind,
    x: number,
    y: number,
    opacity = 1,
    highlighted = false
  ) => {
    nodes.push({ id, kind, x, y, r, opacity, highlighted });
  };
  const addEdge = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    opacity = 1,
    dashed = false
  ) => {
    edges.push({ fromX: x1, fromY: y1, toX: x2, toY: y2, opacity, dashed });
  };

  if (input.state === 'short-o') {
    const n1 = { x: cx, y: baseY };
    const n2 = { x: cx, y: baseY - stepY };
    const n3 = { x: cx, y: baseY - stepY * 2 };
    addEdge(n1.x, n1.y, n2.x, n2.y);
    addEdge(n2.x, n2.y, n3.x, n3.y);
    addNode('o1', 'GalNAc', n1.x, n1.y);
    addNode('o2', 'Gal', n2.x, n2.y);
    addNode('o3', 'Sialic', n3.x, n3.y);
    return {
      viewBox: `0 0 ${width} ${height}`,
      cx,
      cy,
      anchorPos,
      anchorLabel: 'Ser / Thr',
      cleaveLineY: null,
      nodes,
      edges,
      stateLabel: 'O-Linked Glycan (Golgi Short Chain)',
    };
  }

  // N-连接共同核心五糖基干：GlcNAc - GlcNAc - Man(core) - [Man(L), Man(R)]
  const g1 = { x: cx, y: baseY };
  const g2 = { x: cx, y: baseY - stepY };
  const mCore = { x: cx, y: baseY - stepY * 2 };
  const mL = { x: cx - 120, y: baseY - stepY * 3 };
  const mR = { x: cx + 120, y: baseY - stepY * 3 };

  addEdge(g1.x, g1.y, g2.x, g2.y);
  addEdge(g2.x, g2.y, mCore.x, mCore.y);
  addEdge(mCore.x, mCore.y, mL.x, mL.y);
  addEdge(mCore.x, mCore.y, mR.x, mR.y);

  addNode('g1', 'GlcNAc', g1.x, g1.y);
  addNode('g2', 'GlcNAc', g2.x, g2.y);
  addNode('mc', 'Man', mCore.x, mCore.y);
  addNode('ml', 'Man', mL.x, mL.y);
  addNode('mr', 'Man', mR.x, mR.y);

  if (input.state === 'complex-n') {
    const fuc = { x: cx + 82, y: baseY - 24 };
    addEdge(g1.x, g1.y, fuc.x, fuc.y);
    addNode('fuc', 'Fuc', fuc.x, fuc.y);

    const gL = { x: mL.x, y: mL.y - stepY };
    const galL = { x: mL.x, y: mL.y - stepY * 2 };
    const siaL = { x: mL.x, y: mL.y - stepY * 3 };
    addEdge(mL.x, mL.y, gL.x, gL.y);
    addEdge(gL.x, gL.y, galL.x, galL.y);
    addEdge(galL.x, galL.y, siaL.x, siaL.y);
    addNode('gl', 'GlcNAc', gL.x, gL.y);
    addNode('gall', 'Gal', galL.x, galL.y);
    addNode('sial', 'Sialic', siaL.x, siaL.y);

    const gR = { x: mR.x, y: mR.y - stepY };
    const galR = { x: mR.x, y: mR.y - stepY * 2 };
    const siaR = { x: mR.x, y: mR.y - stepY * 3 };
    addEdge(mR.x, mR.y, gR.x, gR.y);
    addEdge(gR.x, gR.y, galR.x, galR.y);
    addEdge(galR.x, galR.y, siaR.x, siaR.y);
    addNode('gr', 'GlcNAc', gR.x, gR.y);
    addNode('galr', 'Gal', galR.x, galR.y);
    addNode('siar', 'Sialic', siaR.x, siaR.y);
  } else if (input.state === 'm6p-masked' || input.state === 'm6p-exposed') {
    const mL2 = { x: mL.x, y: mL.y - stepY };
    const mR2 = { x: mR.x, y: mR.y - stepY };
    const pL = { x: mL2.x, y: mL2.y - stepY };
    const pR = { x: mR2.x, y: mR2.y - stepY };
    addEdge(mL.x, mL.y, mL2.x, mL2.y);
    addEdge(mR.x, mR.y, mR2.x, mR2.y);
    addEdge(mL2.x, mL2.y, pL.x, pL.y);
    addEdge(mR2.x, mR2.y, pR.x, pR.y);
    addNode('ml2', 'Man', mL2.x, mL2.y);
    addNode('mr2', 'Man', mR2.x, mR2.y);
    addNode('pl', 'P', pL.x, pL.y, 1, input.state === 'm6p-exposed');
    addNode('pr', 'P', pR.x, pR.y, 1, input.state === 'm6p-exposed');

    const capLift = input.state === 'm6p-exposed' ? lerp(28, 92, easeP) : 0;
    const capAlpha = input.state === 'm6p-exposed' ? lerp(0.85, 0.2, easeP) : 1;
    const capL = { x: pL.x, y: pL.y - stepY * 0.86 - capLift };
    const capR = { x: pR.x, y: pR.y - stepY * 0.86 - capLift };
    if (input.state === 'm6p-masked') {
      addEdge(pL.x, pL.y, capL.x, capL.y);
      addEdge(pR.x, pR.y, capR.x, capR.y);
    } else {
      addEdge(pL.x, pL.y, capL.x, capL.y, capAlpha, true);
      addEdge(pR.x, pR.y, capR.x, capR.y, capAlpha, true);
    }
    addNode('capl', 'GlcNAc', capL.x, capL.y, capAlpha);
    addNode('capr', 'GlcNAc', capR.x, capR.y, capAlpha);
  } else {
    // precursor-n / trimmed-n / cleaved / highlighted
    const mC2 = { x: cx, y: baseY - stepY * 3.6 };
    addEdge(mR.x, mR.y, mC2.x, mC2.y);
    addNode('mc2', 'Man', mC2.x, mC2.y);

    const mL2 = { x: mL.x - 44, y: mL.y - stepY };
    const mL3 = { x: mL.x - 44, y: mL.y - stepY * 2 };
    const mR2 = { x: mR.x + 44, y: mR.y - stepY };
    const mR3 = { x: mR.x + 44, y: mR.y - stepY * 2 };
    const mC3 = { x: mC2.x, y: mC2.y - stepY };
    const mC4 = { x: mC2.x, y: mC2.y - stepY * 1.9 };

    addEdge(mL.x, mL.y, mL2.x, mL2.y);
    addEdge(mL2.x, mL2.y, mL3.x, mL3.y);
    addEdge(mR.x, mR.y, mR2.x, mR2.y);
    addEdge(mR2.x, mR2.y, mR3.x, mR3.y);
    addEdge(mC2.x, mC2.y, mC3.x, mC3.y);
    addEdge(mC3.x, mC3.y, mC4.x, mC4.y);

    addNode('ml2', 'Man', mL2.x, mL2.y);
    addNode('ml3', 'Man', mL3.x, mL3.y);
    addNode('mr2', 'Man', mR2.x, mR2.y);
    addNode('mr3', 'Man', mR3.x, mR3.y);
    addNode('mc3', 'Man', mC3.x, mC3.y);
    addNode('mc4', 'Man', mC4.x, mC4.y);

    // 3 枚末端葡萄糖（precursor-n 实显；trimmed-n 淡化剪除提示）
    const showGlc = input.state === 'precursor-n' || input.state === 'trimmed-n' || input.state === 'highlighted';
    if (showGlc) {
      const glcAlpha = input.state === 'trimmed-n' ? lerp(0.55, 0.14, easeP) : 1;
      const glcLift = input.state === 'trimmed-n' ? lerp(0, 32, easeP) : 0;
      const gl1 = { x: mL3.x, y: mL3.y - stepY - glcLift };
      const gl2 = { x: mL3.x, y: mL3.y - stepY * 1.85 - glcLift };
      const gl3 = { x: mL3.x, y: mL3.y - stepY * 2.7 - glcLift };
      addEdge(mL3.x, mL3.y, gl1.x, gl1.y, glcAlpha, input.state === 'trimmed-n');
      addEdge(gl1.x, gl1.y, gl2.x, gl2.y, glcAlpha, input.state === 'trimmed-n');
      addEdge(gl2.x, gl2.y, gl3.x, gl3.y, glcAlpha, input.state === 'trimmed-n');
      addNode('glc1', 'Glc', gl1.x, gl1.y, glcAlpha);
      addNode('glc2', 'Glc', gl2.x, gl2.y, glcAlpha);
      addNode('glc3', 'Glc', gl3.x, gl3.y, glcAlpha);
    }
  }

  const stateLabel =
    input.state === 'precursor-n'
      ? 'N-Linked Precursor (Glc3Man9GlcNAc2)'
      : input.state === 'trimmed-n'
      ? 'ER/cis-Golgi Trimmed N-Glycan'
      : input.state === 'complex-n'
      ? 'Complex N-Glycan (Remodeled)'
      : input.state === 'm6p-masked'
      ? 'M6P Masked (GlcNAc-P Cap)'
      : input.state === 'm6p-exposed'
      ? 'M6P Signal Exposed (Uncapped)'
      : input.state === 'cleaved'
      ? 'ERAD Cytosolic Deglycosylation (Cleaved)'
      : 'N-Linked Oligosaccharide';

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    anchorPos,
    anchorLabel: 'Asn',
    cleaveLineY: input.state === 'cleaved' ? anchorPos.y - stepY * 0.55 : null,
    nodes,
    edges,
    stateLabel,
  };
}
