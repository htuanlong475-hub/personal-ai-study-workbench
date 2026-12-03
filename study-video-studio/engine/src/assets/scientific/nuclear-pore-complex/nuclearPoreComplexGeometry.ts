import {
  clamp,
  easeInOutQuad,
  easeOutQuad,
  hash,
  lerp,
  px,
  smoothstep,
} from '../../../lib/anim';
import {
  NUCLEAR_PORE_COMPLEX_DEFAULTS,
  type NuclearPoreComplexPortMap,
  type NuclearPoreComplexSpec,
} from './nuclearPoreComplexConfig';

export interface NuclearPoreComplexFilament {
  d: string;
  tipX: number;
  tipY: number;
  baseX: number;
  baseY: number;
  depth: 'back' | 'front';
  thickness: number;
}

export interface NuclearPoreComplexBasketRib {
  d: string;
  depth: 'back' | 'front';
  topX: number;
  topY: number;
  bottomX: number;
  bottomY: number;
  depthFactor: number;
}

export interface NuclearPoreComplexFgStrand {
  d: string;
  nodeX: number;
  nodeY: number;
  nodeR: number;
  opacity: number;
  layer: 'back' | 'front';
}

export interface NuclearPoreComplexRingBlock {
  d: string;
  glossD: string;
  side: 'left' | 'right';
  tier: 'cytoplasmic' | 'spoke' | 'nucleoplasmic';
}

export interface NuclearPoreComplexAnchorPeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  knobX: number;
  knobY: number;
}

export interface NuclearPoreComplexCargoData {
  visible: boolean;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  opacity: number;
  importinPath: string;
  cargoCorePath: string;
  nlsTagX: number;
  nlsTagY: number;
  wakeOpacity: number;
}

export interface NuclearPoreComplexGeometryData {
  scaleX: number;
  scaleY: number;
  poreHalfW: number;
  envCenterY: number;
  onmTopY: number;
  inmBottomY: number;
  dilationFactor: number;
  channelBackdropPath: string;
  backRingArcPath: string;
  backChannelWallPath: string;
  leftEnvelopeOuterPath: string;
  rightEnvelopeOuterPath: string;
  leftPerinuclearPath: string;
  rightPerinuclearPath: string;
  leftBilayerMidPath: string;
  rightBilayerMidPath: string;
  ringBlocks: NuclearPoreComplexRingBlock[];
  anchorPegs: NuclearPoreComplexAnchorPeg[];
  cytoFilaments: NuclearPoreComplexFilament[];
  fgStrands: NuclearPoreComplexFgStrand[];
  fgCoreGlowRx: number;
  fgCoreGlowRy: number;
  fgCoreGlowOpacity: number;
  basketRibs: NuclearPoreComplexBasketRib[];
  distalRingCx: number;
  distalRingCy: number;
  distalRingRx: number;
  distalRingRy: number;
  distalRingBackPath: string;
  distalRingFrontPath: string;
  cargo: NuclearPoreComplexCargoData;
  ports: NuclearPoreComplexPortMap;
}

function buildRoundedTrapezoid(
  xTopL: number,
  xTopR: number,
  yTop: number,
  xBotL: number,
  xBotR: number,
  yBot: number,
  r: number
): string {
  const rr = Math.min(r, Math.abs(yBot - yTop) * 0.45, Math.abs(xTopR - xTopL) * 0.45);
  return [
    `M ${px(xTopL + rr)} ${px(yTop)}`,
    `L ${px(xTopR - rr)} ${px(yTop)}`,
    `Q ${px(xTopR)} ${px(yTop)} ${px(xTopR)} ${px(yTop + rr)}`,
    `L ${px(xBotR)} ${px(yBot - rr)}`,
    `Q ${px(xBotR)} ${px(yBot)} ${px(xBotR - rr)} ${px(yBot)}`,
    `L ${px(xBotL + rr)} ${px(yBot)}`,
    `Q ${px(xBotL)} ${px(yBot)} ${px(xBotL)} ${px(yBot - rr)}`,
    `L ${px(xTopL)} ${px(yTop + rr)}`,
    `Q ${px(xTopL)} ${px(yTop)} ${px(xTopL + rr)} ${px(yTop)}`,
    'Z',
  ].join(' ');
}

function buildMembraneWing(
  side: -1 | 1,
  poreEdgeX: number,
  outerEndX: number,
  topY: number,
  botY: number,
  inset: number
): string {
  const s = side;
  const xOuter = s * outerEndX;
  const xTurn = s * (poreEdgeX + inset);
  const yTop = topY + inset;
  const yBot = botY - inset;
  const midY = (yTop + yBot) * 0.5;
  const radius = Math.max(4, (yBot - yTop) * 0.5);
  const xArchStart = s * (poreEdgeX + inset + radius * 1.12);

  // Smooth C-shaped pore membrane hairpin fusion at the inner edge
  return [
    `M ${px(xOuter)} ${px(yTop)}`,
    `L ${px(xArchStart)} ${px(yTop)}`,
    `C ${px(xTurn - s * radius * 0.08)} ${px(yTop)} ${px(xTurn - s * radius * 0.08)} ${px(midY)} ${px(xTurn)} ${px(midY)}`,
    `C ${px(xTurn - s * radius * 0.08)} ${px(midY)} ${px(xTurn - s * radius * 0.08)} ${px(yBot)} ${px(xArchStart)} ${px(yBot)}`,
    `L ${px(xOuter)} ${px(yBot)}`,
    'Z',
  ].join(' ');
}

function buildBilayerMidline(
  side: -1 | 1,
  poreEdgeX: number,
  outerEndX: number,
  topY: number,
  botY: number,
  offset: number
): string {
  const s = side;
  const xOuter = s * (outerEndX - 3);
  const xTurn = s * (poreEdgeX + offset);
  const yTop = topY + offset;
  const yBot = botY - offset;
  const midY = (yTop + yBot) * 0.5;
  const radius = Math.max(4, (yBot - yTop) * 0.5);
  const xArchStart = s * (poreEdgeX + offset + radius * 1.12);

  return [
    `M ${px(xOuter)} ${px(yTop)}`,
    `L ${px(xArchStart)} ${px(yTop)}`,
    `C ${px(xTurn - s * radius * 0.08)} ${px(yTop)} ${px(xTurn - s * radius * 0.08)} ${px(midY)} ${px(xTurn)} ${px(midY)}`,
    `C ${px(xTurn - s * radius * 0.08)} ${px(midY)} ${px(xTurn - s * radius * 0.08)} ${px(yBot)} ${px(xArchStart)} ${px(yBot)}`,
    `L ${px(xOuter)} ${px(yBot)}`,
  ].join(' ');
}

export function buildNuclearPoreComplexGeometry(
  spec: NuclearPoreComplexSpec = {}
): NuclearPoreComplexGeometryData {
  const width = spec.width ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.width;
  const height = spec.height ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.height;
  const viewMode = spec.viewMode ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.viewMode;
  const state = spec.state ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.state;
  const progress = clamp(spec.progress ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.idlePhase;

  const scaleX = width / NUCLEAR_PORE_COMPLEX_DEFAULTS.width;
  const scaleY = height / NUCLEAR_PORE_COMPLEX_DEFAULTS.height;
  const isCutaway = viewMode === 'cutaway';

  const phaseRad = idlePhase * Math.PI * 2;

  // Envelope vertical geometry (local center 0,0 inside 420x320)
  const envCenterY = -18;
  const envHalfH = 26;
  const onmTopY = envCenterY - envHalfH; // -44
  const inmBottomY = envCenterY + envHalfH; // +8
  const outerEndX = 196;

  // Dynamic channel dilation & transport kinematics
  const cargoPassageBell =
    state === 'transporting'
      ? Math.sin(clamp((progress - 0.14) / 0.64, 0, 1) * Math.PI)
      : 0;
  const dilationFactor =
    state === 'dilated-open'
      ? easeInOutQuad(progress)
      : state === 'transporting'
        ? 0.58 * cargoPassageBell
        : 0.04 * (0.5 + 0.5 * Math.sin(phaseRad));

  const basePoreHalfW = 42;
  const poreHalfW = lerp(basePoreHalfW, 60, dilationFactor);
  const memHairpinX = poreHalfW + 30;

  // Cargo trajectory along central axis (y: -116 -> +124)
  const cargoVisible = state === 'transporting';
  const cargoEase = easeInOutQuad(progress);
  const cargoCy = lerp(-114, 122, cargoEase);
  const cargoRx = 18;
  const cargoRy = 14;
  const cargoOpacity = cargoVisible
    ? smoothstep(0, 0.09, progress) * (1 - smoothstep(0.91, 1, progress))
    : 0;

  // Nuclear envelope double-membrane hairpin wings
  const leftEnvelopeOuterPath = buildMembraneWing(-1, memHairpinX, outerEndX, onmTopY, inmBottomY, 0);
  const rightEnvelopeOuterPath = buildMembraneWing(1, memHairpinX, outerEndX, onmTopY, inmBottomY, 0);
  const leftPerinuclearPath = buildMembraneWing(-1, memHairpinX, outerEndX + 2, onmTopY, inmBottomY, 8.5);
  const rightPerinuclearPath = buildMembraneWing(1, memHairpinX, outerEndX + 2, onmTopY, inmBottomY, 8.5);
  const leftBilayerMidPath = buildBilayerMidline(-1, memHairpinX, outerEndX, onmTopY, inmBottomY, 4.2);
  const rightBilayerMidPath = buildBilayerMidline(1, memHairpinX, outerEndX, onmTopY, inmBottomY, 4.2);

  // Cylindrical 3D back-half channel & ring rims
  const channelTopY = -56;
  const channelBotY = 22;
  const channelBackdropPath = [
    `M ${px(-poreHalfW - 4)} ${px(channelTopY)}`,
    `Q 0 ${px(channelTopY - 12)} ${px(poreHalfW + 4)} ${px(channelTopY)}`,
    `L ${px(poreHalfW + 4)} ${px(channelBotY)}`,
    `Q 0 ${px(channelBotY + 12)} ${px(-poreHalfW - 4)} ${px(channelBotY)}`,
    'Z',
  ].join(' ');

  const backRingArcPath = [
    `M ${px(-poreHalfW - 14)} ${px(onmTopY - 4)}`,
    `Q 0 ${px(onmTopY - 22)} ${px(poreHalfW + 14)} ${px(onmTopY - 4)}`,
    `L ${px(poreHalfW + 10)} ${px(onmTopY + 8)}`,
    `Q 0 ${px(onmTopY - 6)} ${px(-poreHalfW - 10)} ${px(onmTopY + 8)}`,
    'Z',
  ].join(' ');

  const backChannelWallPath = [
    `M ${px(-poreHalfW + 2)} ${px(onmTopY + 4)}`,
    `Q 0 ${px(onmTopY - 4)} ${px(poreHalfW - 2)} ${px(onmTopY + 4)}`,
    `L ${px(poreHalfW - 2)} ${px(inmBottomY - 2)}`,
    `Q 0 ${px(inmBottomY + 8)} ${px(-poreHalfW + 2)} ${px(inmBottomY - 2)}`,
    'Z',
  ].join(' ');

  // Stacked Bauhaus scaffold rings (left & right symmetrical cross-section blocks)
  const ringBlocks: NuclearPoreComplexRingBlock[] = [];
  const sides: Array<'left' | 'right'> = ['left', 'right'];

  for (const side of sides) {
    const s = side === 'left' ? -1 : 1;
    const xInner = (offset: number) => s * (poreHalfW + offset);
    const ordered = (a: number, b: number) => (a < b ? [a, b] : [b, a]);

    // 1. Cytoplasmic Ring (top)
    const [cytoTL, cytoTR] = ordered(xInner(1), xInner(32));
    const [cytoBL, cytoBR] = ordered(xInner(3), xInner(36));
    ringBlocks.push({
      side,
      tier: 'cytoplasmic',
      d: buildRoundedTrapezoid(cytoTL, cytoTR, -62, cytoBL, cytoBR, -36, 6),
      glossD: `M ${px(cytoTL + 5)} ${px(-57)} L ${px(cytoTR - 5)} ${px(-57)}`,
    });

    // 2. Inner / Spoke Ring (transmembrane waist)
    const [spokeTL, spokeTR] = ordered(xInner(-2), xInner(28));
    const [spokeBL, spokeBR] = ordered(xInner(-2), xInner(28));
    ringBlocks.push({
      side,
      tier: 'spoke',
      d: buildRoundedTrapezoid(spokeTL, spokeTR, -33, spokeBL, spokeBR, -3, 7),
      glossD: `M ${px(spokeTL + 5)} ${px(-28)} L ${px(spokeTR - 5)} ${px(-28)}`,
    });

    // 3. Nucleoplasmic Ring (bottom)
    const [nucTL, nucTR] = ordered(xInner(3), xInner(36));
    const [nucBL, nucBR] = ordered(xInner(1), xInner(30));
    ringBlocks.push({
      side,
      tier: 'nucleoplasmic',
      d: buildRoundedTrapezoid(nucTL, nucTR, 0, nucBL, nucBR, 24, 6),
      glossD: `M ${px(nucTL + 5)} ${px(5)} L ${px(nucTR - 5)} ${px(5)}`,
    });
  }

  // Transmembrane pore-membrane anchor pegs (POMs) docking spoke ring to hairpin
  const anchorPegs: NuclearPoreComplexAnchorPeg[] = [-1, 1].flatMap((s) =>
    [-25, -11].map((yPos) => ({
      x1: s * (poreHalfW + 25),
      y1: yPos,
      x2: s * (memHairpinX + 6),
      y2: yPos,
      knobX: s * (memHairpinX + 8),
      knobY: yPos,
    }))
  );

  // Cytoplasmic Filaments (gracefully arching upward into cytoplasm, swaying with idlePhase)
  const filamentDefs = isCutaway
    ? [
        { frac: -0.92, spread: -36, len: 74, depth: 'front' as const, w: 4.4 },
        { frac: -0.62, spread: -18, len: 66, depth: 'back' as const, w: 3.4 },
        { frac: -0.34, spread: -9, len: 58, depth: 'front' as const, w: 3.8 },
        { frac: 0.34, spread: 9, len: 58, depth: 'front' as const, w: 3.8 },
        { frac: 0.62, spread: 18, len: 66, depth: 'back' as const, w: 3.4 },
        { frac: 0.92, spread: 36, len: 74, depth: 'front' as const, w: 4.4 },
      ]
    : [
        { frac: -0.88, spread: -34, len: 72, depth: 'front' as const, w: 4.6 },
        { frac: -0.46, spread: -14, len: 62, depth: 'front' as const, w: 3.8 },
        { frac: 0.46, spread: 14, len: 62, depth: 'front' as const, w: 3.8 },
        { frac: 0.88, spread: 34, len: 72, depth: 'front' as const, w: 4.6 },
      ];

  const cytoFilaments: NuclearPoreComplexFilament[] = filamentDefs.map((f, idx) => {
    const baseX = f.frac * (poreHalfW + 22);
    const baseY = f.depth === 'back' ? -58 : -60;
    const sway = Math.sin(phaseRad + idx * 1.15) * 4.5;
    const cargoPush =
      cargoVisible && cargoCy < -42
        ? Math.sign(f.frac) * Math.max(0, 1 - Math.abs(cargoCy + 90) / 56) * 14
        : 0;
    const dilateSpread = Math.sign(f.frac) * dilationFactor * 10;

    const tipX = baseX + f.spread + sway + cargoPush + dilateSpread;
    const tipY = baseY - f.len + Math.cos(phaseRad + idx * 0.9) * 2.4;
    const ctrl1X = baseX + f.spread * 0.22 + sway * 0.3;
    const ctrl1Y = baseY - f.len * 0.46;
    const ctrl2X = tipX - f.spread * 0.28 + sway * 0.55;
    const ctrl2Y = tipY + f.len * 0.24;

    return {
      d: `M ${px(baseX)} ${px(baseY)} C ${px(ctrl1X)} ${px(ctrl1Y)} ${px(ctrl2X)} ${px(ctrl2Y)} ${px(tipX)} ${px(tipY)}`,
      tipX,
      tipY,
      baseX,
      baseY,
      depth: f.depth,
      thickness: f.w,
    };
  });

  // FG-Nup flexible hydrogel mesh inside central channel
  const fgStrands: NuclearPoreComplexFgStrand[] = [];
  const rowCount: number = isCutaway ? 5 : 3;
  const fgSpanTop = -44;
  const fgSpanBot = 8;

  for (let row = 0; row < rowCount; row++) {
    const tRow = rowCount <= 1 ? 0.5 : row / (rowCount - 1);
    const anchorY = lerp(fgSpanTop, fgSpanBot, tRow);
    const rowWave = Math.sin(phaseRad * 1.5 + row * 1.3) * 3.2;

    // Determine how far inward each left/right FG-Nup strand reaches
    const openRetreat = dilationFactor * 0.64;
    const cargoDistY = Math.abs(cargoCy - anchorY);
    const cargoDeflect =
      cargoVisible && cargoDistY < 38
        ? smoothstep(38, 0, cargoDistY) * 0.72
        : 0;
    const totalParting = clamp(openRetreat + cargoDeflect, 0, 0.84);

    for (const side of [-1, 1] as const) {
      const seed = row * 11 + (side < 0 ? 3 : 7);
      const jitterY = (hash(seed, 19) - 0.5) * 6;
      const startX = side * (poreHalfW - 1);
      const startY = anchorY + jitterY * 0.35;

      // Tip reaches near center when closed, retreats toward wall when open/transporting
      const reachFrac = lerp(0.96, 0.22, totalParting);
      const tipX = side * (poreHalfW * (1 - reachFrac)) + side * (hash(seed, 5) - 0.5) * 6;
      const cargoVerticalPush =
        cargoVisible && cargoDistY < 36
          ? Math.sign(anchorY - cargoCy || 1) * smoothstep(36, 0, cargoDistY) * 8
          : 0;
      const tipY = anchorY + jitterY + rowWave + cargoVerticalPush;

      const c1X = lerp(startX, tipX, 0.38);
      const c1Y = startY - 6 + rowWave * 0.7;
      const c2X = lerp(startX, tipX, 0.72);
      const c2Y = tipY + 5 - rowWave * 0.6;

      fgStrands.push({
        d: `M ${px(startX)} ${px(startY)} C ${px(c1X)} ${px(c1Y)} ${px(c2X)} ${px(c2Y)} ${px(tipX)} ${px(tipY)}`,
        nodeX: tipX,
        nodeY: tipY,
        nodeR: isCutaway ? 2.6 + hash(seed, 23) * 1.2 : 2.5,
        opacity: lerp(0.9, 0.48, totalParting),
        layer: row % 2 === 0 ? 'front' : 'back',
      });
    }
  }

  // Central FG hydrogel glow envelope
  const fgMeshParting =
    state === 'dilated-open'
      ? dilationFactor
      : state === 'transporting'
        ? clamp(cargoPassageBell * 0.85, 0, 1)
        : 0;
  const fgCoreGlowRx = lerp(poreHalfW * 0.82, poreHalfW * 0.38, fgMeshParting);
  const fgCoreGlowRy = lerp(28, 18, fgMeshParting);
  const fgCoreGlowOpacity = lerp(0.36, 0.08, fgMeshParting);

  // Nuclear Basket (6 or 8 slender 3D ribs converging onto an elliptical distal ring)
  const basketOpenBoost =
    state === 'dilated-open'
      ? dilationFactor * 12
      : state === 'transporting'
        ? smoothstep(0.5, 0.86, progress) * (1 - smoothstep(0.92, 1, progress)) * 16
        : 0;

  const distalRingCx = 0;
  const distalRingCy = 116 + basketOpenBoost * 0.25;
  const distalRingRx = 33 + basketOpenBoost;
  const distalRingRy = 10.5 + basketOpenBoost * 0.14;

  const ribCount = isCutaway ? 8 : 6;
  const basketRibs: NuclearPoreComplexBasketRib[] = [];
  const topRingRx = poreHalfW + 17;
  const topRingY = 21;
  const topRingRy = 7;

  for (let i = 0; i < ribCount; i++) {
    // Distribute around 360 deg offset so ribs frame the silhouette symmetrically
    const angle = ((i + 0.5) / ribCount) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle); // > 0 is front, < 0 is back
    const depth: 'back' | 'front' = sinA < 0 ? 'back' : 'front';
    const depthFactor = clamp((1 - sinA) * 0.5, 0, 1);

    const topX = cosA * topRingRx;
    const topY = topRingY + sinA * topRingRy;
    const bottomX = distalRingCx + cosA * distalRingRx;
    const bottomY = distalRingCy + sinA * distalRingRy;

    // Slight fish-trap outward belly bow + subtle breathing
    const bellyOut = (1 + 0.12 * (1 - Math.abs(sinA) * 0.4)) + Math.sin(phaseRad + i) * 0.015;
    const midY1 = lerp(topY, bottomY, 0.38);
    const midY2 = lerp(topY, bottomY, 0.72);
    const c1X = lerp(topX, bottomX, 0.32) * bellyOut;
    const c2X = lerp(topX, bottomX, 0.74) * (1 + 0.04);

    basketRibs.push({
      d: `M ${px(topX)} ${px(topY)} C ${px(c1X)} ${px(midY1)} ${px(c2X)} ${px(midY2)} ${px(bottomX)} ${px(bottomY)}`,
      depth,
      topX,
      topY,
      bottomX,
      bottomY,
      depthFactor,
    });
  }

  // Split distal ring into back arc (drawn behind cargo) and front arc (drawn in front of cargo)
  const distalRingBackPath = [
    `M ${px(distalRingCx - distalRingRx)} ${px(distalRingCy)}`,
    `A ${px(distalRingRx)} ${px(distalRingRy)} 0 0 1 ${px(distalRingCx + distalRingRx)} ${px(distalRingCy)}`,
  ].join(' ');
  const distalRingFrontPath = [
    `M ${px(distalRingCx + distalRingRx)} ${px(distalRingCy)}`,
    `A ${px(distalRingRx)} ${px(distalRingRy)} 0 0 1 ${px(distalRingCx - distalRingRx)} ${px(distalRingCy)}`,
  ].join(' ');

  // Cargo macromolecule + importin-beta horseshoe cradle
  const cargoCorePath = [
    `M ${px(-cargoRx)} ${px(cargoCy)}`,
    `C ${px(-cargoRx)} ${px(cargoCy - cargoRy * 1.1)} ${px(-cargoRx * 0.35)} ${px(cargoCy - cargoRy * 1.25)} ${px(0)} ${px(cargoCy - cargoRy)}`,
    `C ${px(cargoRx * 0.45)} ${px(cargoCy - cargoRy * 1.18)} ${px(cargoRx)} ${px(cargoCy - cargoRy * 0.8)} ${px(cargoRx)} ${px(cargoCy)}`,
    `C ${px(cargoRx)} ${px(cargoCy + cargoRy * 0.95)} ${px(cargoRx * 0.35)} ${px(cargoCy + cargoRy * 1.2)} ${px(0)} ${px(cargoCy + cargoRy * 1.05)}`,
    `C ${px(-cargoRx * 0.45)} ${px(cargoCy + cargoRy * 1.15)} ${px(-cargoRx)} ${px(cargoCy + cargoRy * 0.8)} ${px(-cargoRx)} ${px(cargoCy)}`,
    'Z',
  ].join(' ');

  const impR = cargoRx + 6;
  const importinPath = [
    `M ${px(-impR)} ${px(cargoCy - 2)}`,
    `C ${px(-impR)} ${px(cargoCy - cargoRy - 10)} ${px(impR)} ${px(cargoCy - cargoRy - 10)} ${px(impR)} ${px(cargoCy - 2)}`,
  ].join(' ');

  const wakeOpacity = cargoVisible ? easeOutQuad(Math.sin(progress * Math.PI)) * 0.55 : 0;

  // Compute canonical ports in scaled component coordinates
  const rightTopFilament = cytoFilaments[cytoFilaments.length - 1];
  const ports: NuclearPoreComplexPortMap = {
    cytoFibrilTip: {
      x: rightTopFilament.tipX * scaleX,
      y: rightTopFilament.tipY * scaleY,
      nx: 0.38,
      ny: -0.925,
    },
    centralChannel: {
      x: 0,
      y: envCenterY * scaleY,
      nx: 0,
      ny: 1,
    },
    nuclearBasketTip: {
      x: distalRingCx * scaleX,
      y: (distalRingCy + distalRingRy) * scaleY,
      nx: 0,
      ny: 1,
    },
    outerMembraneLeft: {
      x: -outerEndX * scaleX,
      y: onmTopY * scaleY,
      nx: -1,
      ny: 0,
    },
    outerMembraneRight: {
      x: outerEndX * scaleX,
      y: onmTopY * scaleY,
      nx: 1,
      ny: 0,
    },
  };

  return {
    scaleX,
    scaleY,
    poreHalfW,
    envCenterY,
    onmTopY,
    inmBottomY,
    dilationFactor,
    channelBackdropPath,
    backRingArcPath,
    backChannelWallPath,
    leftEnvelopeOuterPath,
    rightEnvelopeOuterPath,
    leftPerinuclearPath,
    rightPerinuclearPath,
    leftBilayerMidPath,
    rightBilayerMidPath,
    ringBlocks,
    anchorPegs,
    cytoFilaments,
    fgStrands,
    fgCoreGlowRx,
    fgCoreGlowRy,
    fgCoreGlowOpacity,
    basketRibs,
    distalRingCx,
    distalRingCy,
    distalRingRx,
    distalRingRy,
    distalRingBackPath,
    distalRingFrontPath,
    cargo: {
      visible: cargoVisible,
      cx: 0,
      cy: cargoCy,
      rx: cargoRx,
      ry: cargoRy,
      opacity: cargoOpacity,
      importinPath,
      cargoCorePath,
      nlsTagX: cargoRx * 0.72,
      nlsTagY: cargoCy - cargoRy * 0.55,
      wakeOpacity,
    },
    ports,
  };
}

export function getNuclearPoreComplexPorts(
  spec: NuclearPoreComplexSpec = {}
): NuclearPoreComplexPortMap {
  return buildNuclearPoreComplexGeometry(spec).ports;
}
