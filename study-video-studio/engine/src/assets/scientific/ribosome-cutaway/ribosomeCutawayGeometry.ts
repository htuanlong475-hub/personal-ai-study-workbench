import {
  clamp,
  easeInOutQuad,
  easeOutQuad,
  lerp,
  polar,
  px,
  smoothstep,
} from '../../../lib/anim';
import {
  RIBOSOME_CUTAWAY_DEFAULTS,
  type RibosomeCutawayPort,
  type RibosomeCutawayPortMap,
  type RibosomeCutawaySpec,
  type RibosomeCutawayState,
  type RibosomeCutawayVariant,
} from './ribosomeCutawayConfig';

export interface RibosomeCutawayPoint {
  x: number;
  y: number;
}

export interface RibosomeCutawayPocket {
  key: 'E' | 'P' | 'A';
  cx: number;
  cy: number;
  path: string;
  slotPath: string;
}

export interface RibosomeCutawayPeptideBead {
  x: number;
  y: number;
  r: number;
  index: number;
}

export interface RibosomeCutawaySubunitTransform {
  tx: number;
  ty: number;
  rotDeg: number;
  pivotX: number;
  pivotY: number;
}

export interface RibosomeCutawayGeometryData {
  baseWidth: number;
  baseHeight: number;
  scaleX: number;
  scaleY: number;
  variant: RibosomeCutawayVariant;
  state: RibosomeCutawayState;
  progress: number;
  breath: number;
  lsuScaleX: number;
  lsuScaleY: number;
  lsuTransform: RibosomeCutawaySubunitTransform;
  ssuTransform: RibosomeCutawaySubunitTransform;
  lsuOuterPath: string;
  lsuCavityPath: string;
  lsuInnerWallShadowPath: string;
  lsuGlossPath: string;
  lsuCrownDetailPath: string;
  lsuStalkAccentLeft: string;
  lsuStalkAccentRight: string;
  ssuOuterPath: string;
  ssuGroovePath: string;
  ssuDecodingLipPath: string;
  ssuGlossPath: string;
  mrnaChannelPath: string;
  mrnaRibbonPath: string;
  pockets: RibosomeCutawayPocket[];
  exitTunnelOuterPath: string;
  exitTunnelInnerPath: string;
  exitTunnelCenterline: string;
  ptcPoint: RibosomeCutawayPoint;
  ptcPulse: number;
  nascentBeads: RibosomeCutawayPeptideBead[];
  dockProgress: number;
  dockSeatPath: string;
  dockFlangeLeftPath: string;
  dockFlangeRightPath: string;
  dockChannelPath: string;
  dockedPeptidePath: string;
  dockedBeads: RibosomeCutawayPeptideBead[];
  ports: RibosomeCutawayPortMap;
}

const BASE_W = 380;
const BASE_H = 320;

function normalizeVec(nx: number, ny: number): { nx: number; ny: number } {
  const len = Math.hypot(nx, ny);
  if (len < 1e-6) return { nx: 0, ny: 1 };
  return {
    nx: Number((nx / len).toFixed(4)),
    ny: Number((ny / len).toFixed(4)),
  };
}

function transformPoint(
  p: RibosomeCutawayPoint,
  tr: RibosomeCutawaySubunitTransform
): RibosomeCutawayPoint {
  const rad = (tr.rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = p.x - tr.pivotX;
  const dy = p.y - tr.pivotY;
  return {
    x: tr.pivotX + dx * cos - dy * sin + tr.tx,
    y: tr.pivotY + dx * sin + dy * cos + tr.ty,
  };
}

function rotateNormal(
  nx: number,
  ny: number,
  rotDeg: number
): { nx: number; ny: number } {
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return normalizeVec(nx * cos - ny * sin, nx * sin + ny * cos);
}

function makePort(
  pt: RibosomeCutawayPoint,
  nx: number,
  ny: number,
  scaleX: number,
  scaleY: number
): RibosomeCutawayPort {
  const n = normalizeVec(nx / Math.max(0.01, scaleX), ny / Math.max(0.01, scaleY));
  return {
    x: Number((pt.x * scaleX).toFixed(2)),
    y: Number((pt.y * scaleY).toFixed(2)),
    nx: n.nx,
    ny: n.ny,
  };
}

/**
 * Builds the iconic asymmetric Large Subunit (60S / 50S) outline with:
 * - Central Protuberance (CP) at top-center
 * - L1 stalk curving out on the upper-left
 * - P stalk (80S) / L7-L12 stalk (70S) extending on the upper-right
 * - Sculpted lower interface arching over the mRNA cleft
 */
function buildLsuOuterPath(
  variant: RibosomeCutawayVariant,
  stalkFlex: number,
  breath: number
): string {
  const is80 = variant === '80S';
  const sx = is80 ? 1.0 : 0.87;
  const sy = is80 ? 1.0 : 0.89;
  const b = 1 + breath * 0.012;

  const X = (v: number) => px(v * sx * b);
  const Y = (v: number) => px(v * sy * b);

  // L1 stalk tip flexes slightly inward during ratcheting
  const l1TipX = -148 + stalkFlex * 8;
  const l1TipY = -66 + stalkFlex * 5;
  // P / L7-L12 stalk extends slightly more slenderly in 70S
  const pTipX = is80 ? 152 : 158;
  const pTipY = is80 ? -56 : -62;
  // Eukaryotic 80S has a broader crown shoulder (expansion segments)
  const crownShoulderL = is80 ? -82 : -70;
  const crownShoulderR = is80 ? 74 : 62;
  const cpTopY = is80 ? -134 : -130;

  return [
    // Start at bottom-left base near E-site lip
    `M ${X(-114)} ${Y(12)}`,
    // Left flank rising toward L1 stalk base
    `C ${X(-132)} ${Y(2)}, ${X(-134)} ${Y(-22)}, ${X(-124)} ${Y(-40)}`,
    // L1 stalk outer projection (left hinged arm)
    `C ${X(-136)} ${Y(-46)}, ${X(l1TipX - 6)} ${Y(l1TipY + 14)}, ${X(l1TipX)} ${Y(l1TipY)}`,
    `C ${X(l1TipX + 4)} ${Y(l1TipY - 14)}, ${X(-122)} ${Y(-78)}, ${X(-106)} ${Y(-72)}`,
    // Saddle between L1 stalk and Central Protuberance
    `C ${X(-96)} ${Y(-84)}, ${X(crownShoulderL)} ${Y(-102)}, ${X(-48)} ${Y(-104)}`,
    // Central Protuberance (CP) dome crest
    `C ${X(-34)} ${Y(-122)}, ${X(-22)} ${Y(cpTopY)}, ${X(-4)} ${Y(cpTopY)}`,
    `C ${X(16)} ${Y(cpTopY)}, ${X(28)} ${Y(-120)}, ${X(40)} ${Y(-104)}`,
    // Right crown shoulder sloping into P / L7-L12 stalk
    `C ${X(crownShoulderR)} ${Y(-100)}, ${X(98)} ${Y(-84)}, ${X(112)} ${Y(-68)}`,
    // P / L7-L12 stalk extending to the right
    `C ${X(128)} ${Y(-74)}, ${X(pTipX)} ${Y(pTipY - 10)}, ${X(pTipX)} ${Y(pTipY)}`,
    `C ${X(pTipX)} ${Y(pTipY + 12)}, ${X(132)} ${Y(-44)}, ${X(120)} ${Y(-36)}`,
    // Right flank descending to mRNA entry arch
    `C ${X(134)} ${Y(-16)}, ${X(130)} ${Y(4)}, ${X(114)} ${Y(12)}`,
    // Lower LSU interface curving gently above the mRNA groove
    `C ${X(82)} ${Y(22)}, ${X(42)} ${Y(16)}, ${X(0)} ${Y(16)}`,
    `C ${X(-42)} ${Y(16)}, ${X(-82)} ${Y(22)}, ${X(-114)} ${Y(12)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds the cutaway anterior chamber carved inside the Large Subunit.
 */
function buildLsuCavityPath(variant: RibosomeCutawayVariant): string {
  const is80 = variant === '80S';
  const sx = is80 ? 1.0 : 0.87;
  const sy = is80 ? 1.0 : 0.89;
  const X = (v: number) => px(v * sx);
  const Y = (v: number) => px(v * sy);

  return [
    `M ${X(-92)} ${Y(12)}`,
    `C ${X(-104)} ${Y(-8)}, ${X(-96)} ${Y(-52)}, ${X(-64)} ${Y(-72)}`,
    `C ${X(-34)} ${Y(-90)}, ${X(28)} ${Y(-90)}, ${X(64)} ${Y(-72)}`,
    `C ${X(96)} ${Y(-52)}, ${X(102)} ${Y(-8)}, ${X(92)} ${Y(12)}`,
    `C ${X(60)} ${Y(16)}, ${X(-60)} ${Y(16)}, ${X(-92)} ${Y(12)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds the upper-left interior wall shadow band inside the cutaway chamber
 * to create crisp Bauhaus recessed-cavity depth.
 */
function buildLsuInnerWallShadowPath(variant: RibosomeCutawayVariant): string {
  const is80 = variant === '80S';
  const sx = is80 ? 1.0 : 0.87;
  const sy = is80 ? 1.0 : 0.89;
  const X = (v: number) => px(v * sx);
  const Y = (v: number) => px(v * sy);

  return [
    `M ${X(-92)} ${Y(12)}`,
    `C ${X(-104)} ${Y(-8)}, ${X(-96)} ${Y(-52)}, ${X(-64)} ${Y(-72)}`,
    `C ${X(-34)} ${Y(-90)}, ${X(28)} ${Y(-90)}, ${X(64)} ${Y(-72)}`,
    `C ${X(74)} ${Y(-66)}, ${X(82)} ${Y(-58)}, ${X(88)} ${Y(-48)}`,
    `C ${X(70)} ${Y(-64)}, ${X(32)} ${Y(-76)}, ${X(-8)} ${Y(-76)}`,
    `C ${X(-48)} ${Y(-76)}, ${X(-80)} ${Y(-54)}, ${X(-84)} ${Y(-10)}`,
    `C ${X(-85)} ${Y(0)}, ${X(-84)} ${Y(8)}, ${X(-80)} ${Y(13)}`,
    `L ${X(-92)} ${Y(12)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds the asymmetric head-platform-body cradle of the Small Subunit (40S / 30S).
 */
function buildSsuOuterPath(
  variant: RibosomeCutawayVariant,
  breath: number
): string {
  const is80 = variant === '80S';
  const sx = is80 ? 1.0 : 0.86;
  const sy = is80 ? 1.0 : 0.88;
  const b = 1 + breath * 0.01;
  const X = (v: number) => px(v * sx * b);
  const Y = (v: number) => px(v * sy * b);

  const footY = is80 ? 108 : 100;
  const headBulgeX = is80 ? 108 : 98;
  const platLeftX = is80 ? -106 : -96;

  return [
    // Start at left platform lip below mRNA exit
    `M ${X(platLeftX)} ${Y(28)}`,
    // Sculpted mRNA decoding cradle across the top of the SSU
    `C ${X(-74)} ${Y(20)}, ${X(-38)} ${Y(28)}, ${X(0)} ${Y(28)}`,
    `C ${X(38)} ${Y(28)}, ${X(68)} ${Y(18)}, ${X(98)} ${Y(26)}`,
    // Right SSU head / beak rounding downward
    `C ${X(headBulgeX + 12)} ${Y(34)}, ${X(headBulgeX + 8)} ${Y(64)}, ${X(86)} ${Y(84)}`,
    // Rounded lower body / foot of the SSU
    `C ${X(62)} ${Y(footY)}, ${X(26)} ${Y(footY + 4)}, ${X(-6)} ${Y(footY)}`,
    `C ${X(-46)} ${Y(footY - 2)}, ${X(-78)} ${Y(94)}, ${X(-98)} ${Y(76)}`,
    // Left platform curving back up to mRNA exit lip
    `C ${X(-114)} ${Y(62)}, ${X(-118)} ${Y(38)}, ${X(platLeftX)} ${Y(28)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds an individual E / P / A tRNA docking pocket path inside the cutaway cavity.
 */
function buildPocket(
  key: 'E' | 'P' | 'A',
  cx: number,
  cy: number,
  w: number,
  h: number
): RibosomeCutawayPocket {
  const hw = w / 2;
  const topY = cy - h * 0.56;
  const botY = cy + h * 0.44;
  const r = hw * 0.88;

  const path = [
    `M ${px(cx - hw)} ${px(botY)}`,
    `L ${px(cx - hw * 0.92)} ${px(topY + r)}`,
    `C ${px(cx - hw * 0.92)} ${px(topY - 2)}, ${px(cx + hw * 0.92)} ${px(topY - 2)}, ${px(cx + hw * 0.92)} ${px(topY + r)}`,
    `L ${px(cx + hw)} ${px(botY)}`,
    `C ${px(cx + hw * 0.45)} ${px(botY + 5)}, ${px(cx - hw * 0.45)} ${px(botY + 5)}, ${px(cx - hw)} ${px(botY)}`,
    'Z',
  ].join(' ');

  const slotPath = [
    `M ${px(cx)} ${px(topY + 8)}`,
    `L ${px(cx)} ${px(botY - 5)}`,
  ].join(' ');

  return { key, cx, cy, path, slotPath };
}

/**
 * Builds the complete RibosomeCutaway geometry data and port map.
 */
export function buildRibosomeCutawayGeometry(
  spec: RibosomeCutawaySpec = {}
): RibosomeCutawayGeometryData {
  const width = spec.width ?? RIBOSOME_CUTAWAY_DEFAULTS.width;
  const height = spec.height ?? RIBOSOME_CUTAWAY_DEFAULTS.height;
  const variant = spec.variant ?? RIBOSOME_CUTAWAY_DEFAULTS.variant;
  const state = spec.state ?? RIBOSOME_CUTAWAY_DEFAULTS.state;
  const progress = clamp(
    spec.progress ?? RIBOSOME_CUTAWAY_DEFAULTS.progress,
    0,
    1
  );
  const idlePhase = spec.idlePhase ?? RIBOSOME_CUTAWAY_DEFAULTS.idlePhase;

  const scaleX = width / BASE_W;
  const scaleY = height / BASE_H;
  const is80 = variant === '80S';
  const lsuScaleX = is80 ? 1.0 : 0.87;
  const lsuScaleY = is80 ? 1.0 : 0.89;
  const ssuScaleX = is80 ? 1.0 : 0.86;
  const ssuScaleY = is80 ? 1.0 : 0.88;

  // Smooth periodic breathing tension
  const breath = Math.sin(idlePhase * Math.PI * 2);
  const ptcPulse = 0.5 + 0.5 * Math.sin(idlePhase * Math.PI * 2 + 0.6);

  // State-driven kinematics
  let lsuTx = 0;
  let lsuTy = -breath * 1.4;
  let lsuRot = 0;
  let ssuTx = 0;
  let ssuTy = breath * 1.2;
  let ssuRot = 0;
  let stalkFlex = 0;
  let dockProgress = 0;

  if (state === 'ratcheting') {
    const rWave = Math.sin(progress * Math.PI);
    const rEase = easeInOutQuad(progress);
    ssuRot = lerp(-6.5, 6.5, rEase);
    ssuTx = lerp(-4.5, 5.5, rEase);
    ssuTy = 1.5 + rWave * 2.0 + breath * 0.8;
    lsuRot = -ssuRot * 0.18;
    stalkFlex = rWave;
  } else if (state === 'dissociated') {
    const sep = easeInOutQuad(progress);
    lsuTy = -22 * sep - breath * 1.2;
    lsuRot = -2.6 * sep;
    ssuTy = 24 * sep + breath * 1.2;
    ssuRot = 2.8 * sep;
    stalkFlex = -0.35 * sep;
  } else if (state === 'docked') {
    dockProgress = easeOutQuad(progress);
    lsuTy = -10 * dockProgress - breath * 1.0;
    ssuTy = -8 * dockProgress + breath * 0.8;
  }

  const lsuTransform: RibosomeCutawaySubunitTransform = {
    tx: lsuTx,
    ty: lsuTy,
    rotDeg: lsuRot,
    pivotX: 0,
    pivotY: -40,
  };

  const ssuTransform: RibosomeCutawaySubunitTransform = {
    tx: ssuTx,
    ty: ssuTy,
    rotDeg: ssuRot,
    pivotX: 0,
    pivotY: 54,
  };

  const X = (v: number) => px(v * lsuScaleX);
  const Y = (v: number) => px(v * lsuScaleY);
  const SX = (v: number) => px(v * ssuScaleX);
  const SY = (v: number) => px(v * ssuScaleY);

  const lsuOuterPath = buildLsuOuterPath(variant, stalkFlex, breath);
  const lsuCavityPath = buildLsuCavityPath(variant);
  const lsuInnerWallShadowPath = buildLsuInnerWallShadowPath(variant);

  // Bauhaus top-left specular gloss arc on LSU
  const lsuGlossPath = [
    `M ${X(-92)} ${Y(-56)}`,
    `C ${X(-82)} ${Y(-84)}, ${X(-52)} ${Y(-102)}, ${X(-18)} ${Y(-116)}`,
  ].join(' ');

  // Subtle architectural crown line on CP for 80S/70S iconic legibility
  const lsuCrownDetailPath = [
    `M ${X(-30)} ${Y(-106)}`,
    `C ${X(-14)} ${Y(-116)}, ${X(10)} ${Y(-116)}, ${X(26)} ${Y(-106)}`,
  ].join(' ');

  // Iconic stalk accents
  const lsuStalkAccentLeft = [
    `M ${X(-114)} ${Y(-54)}`,
    `Q ${X(-130)} ${Y(-62)}, ${X(-138 + stalkFlex * 6)} ${Y(-64 + stalkFlex * 4)}`,
  ].join(' ');

  const lsuStalkAccentRight = [
    `M ${X(116)} ${Y(-50)}`,
    `Q ${X(132)} ${Y(-56)}, ${X(is80 ? 142 : 148)} ${Y(is80 ? -56 : -60)}`,
  ].join(' ');

  const ssuOuterPath = buildSsuOuterPath(variant, breath);

  // Sculpted decoding groove along the upper ridge of the SSU
  const ssuGroovePath = [
    `M ${SX(-84)} ${SY(30)}`,
    `C ${SX(-48)} ${SY(38)}, ${SX(48)} ${SY(38)}, ${SX(84)} ${SY(30)}`,
  ].join(' ');

  const ssuDecodingLipPath = [
    `M ${SX(-68)} ${SY(35)}`,
    `C ${SX(-32)} ${SY(43)}, ${SX(32)} ${SY(43)}, ${SX(68)} ${SY(35)}`,
  ].join(' ');

  // Bauhaus top-left rim gloss on SSU
  const ssuGlossPath = [
    `M ${SX(-96)} ${SY(44)}`,
    `C ${SX(-98)} ${SY(62)}, ${SX(-84)} ${SY(78)}, ${SX(-62)} ${SY(88)}`,
  ].join(' ');

  // Waist mRNA channel (sits between LSU and SSU; opens visibly when dissociated)
  const mrnaY = lerp(19, 21, ssuScaleY);
  const mrnaSpan = is80 ? 128 : 112;
  const mrnaChannelPath = [
    `M ${px(-mrnaSpan)} ${px(mrnaY)}`,
    `C ${px(-mrnaSpan * 0.45)} ${px(mrnaY + 5)}, ${px(mrnaSpan * 0.45)} ${px(mrnaY + 5)}, ${px(mrnaSpan)} ${px(mrnaY)}`,
  ].join(' ');

  const mrnaRibbonPath = [
    `M ${px(-mrnaSpan - 16)} ${px(mrnaY + 1)}`,
    `C ${px(-mrnaSpan * 0.55)} ${px(mrnaY + 6)}, ${px(mrnaSpan * 0.55)} ${px(mrnaY + 6)}, ${px(mrnaSpan + 16)} ${px(mrnaY + 1)}`,
  ].join(' ');

  // E, P, A docking pockets inside the cutaway cavity (in LSU local coordinates)
  const pocketW = 36 * lsuScaleX;
  const pocketH = 54 * lsuScaleY;
  const pocketY = -12 * lsuScaleY;
  const pocketDx = 48 * lsuScaleX;

  const pockets: RibosomeCutawayPocket[] = [
    buildPocket('E', -pocketDx, pocketY, pocketW, pocketH),
    buildPocket('P', 0, pocketY - 2 * lsuScaleY, pocketW * 1.04, pocketH * 1.04),
    buildPocket('A', pocketDx, pocketY, pocketW, pocketH),
  ];

  // Peptidyl Transferase Center (PTC) catalytic core at P/A roof
  const ptcLocal: RibosomeCutawayPoint = {
    x: 11 * lsuScaleX,
    y: -38 * lsuScaleY,
  };

  // Exit tunnel traversing the LSU from PTC upward to dorsal exit vestibule
  const exitTipLocal: RibosomeCutawayPoint = {
    x: 28 * lsuScaleX,
    y: -116 * lsuScaleY,
  };

  const exitTunnelCenterline = [
    `M ${px(ptcLocal.x)} ${px(ptcLocal.y)}`,
    `C ${px(ptcLocal.x - 4 * lsuScaleX)} ${px(-66 * lsuScaleY)}, ${px(24 * lsuScaleX)} ${px(-86 * lsuScaleY)}, ${px(exitTipLocal.x)} ${px(exitTipLocal.y)}`,
  ].join(' ');

  const exitTunnelOuterPath = [
    `M ${px(ptcLocal.x - 10 * lsuScaleX)} ${px(ptcLocal.y + 2)}`,
    `C ${px(ptcLocal.x - 14 * lsuScaleX)} ${px(-66 * lsuScaleY)}, ${px(14 * lsuScaleX)} ${px(-88 * lsuScaleY)}, ${px(exitTipLocal.x - 10 * lsuScaleX)} ${px(exitTipLocal.y + 3)}`,
    `L ${px(exitTipLocal.x + 11 * lsuScaleX)} ${px(exitTipLocal.y + 7)}`,
    `C ${px(34 * lsuScaleX)} ${px(-84 * lsuScaleY)}, ${px(ptcLocal.x + 6 * lsuScaleX)} ${px(-64 * lsuScaleY)}, ${px(ptcLocal.x + 10 * lsuScaleX)} ${px(ptcLocal.y + 2)}`,
    'Z',
  ].join(' ');

  const exitTunnelInnerPath = [
    `M ${px(ptcLocal.x - 6 * lsuScaleX)} ${px(ptcLocal.y + 1)}`,
    `C ${px(ptcLocal.x - 10 * lsuScaleX)} ${px(-66 * lsuScaleY)}, ${px(18 * lsuScaleX)} ${px(-88 * lsuScaleY)}, ${px(exitTipLocal.x - 6 * lsuScaleX)} ${px(exitTipLocal.y + 4)}`,
    `L ${px(exitTipLocal.x + 7 * lsuScaleX)} ${px(exitTipLocal.y + 6)}`,
    `C ${px(30 * lsuScaleX)} ${px(-84 * lsuScaleY)}, ${px(ptcLocal.x + 2 * lsuScaleX)} ${px(-64 * lsuScaleY)}, ${px(ptcLocal.x + 6 * lsuScaleX)} ${px(ptcLocal.y + 1)}`,
    'Z',
  ].join(' ');

  // Nascent polypeptide beads inside & emerging from the exit tunnel
  const nascentBeads: RibosomeCutawayPeptideBead[] = [];
  const totalBeads = state === 'dissociated' ? 0 : 7;
  const visibleFactor =
    state === 'assembled'
      ? smoothstep(0.05, 0.95, progress)
      : state === 'ratcheting'
        ? 0.85
        : state === 'docked'
          ? 0.7
          : 0;

  for (let i = 0; i < totalBeads; i++) {
    const t = i / (totalBeads - 1);
    if (t > visibleFactor + 0.08) continue;
    // Cubic Bezier sampling along the tunnel + slight emergent curl at the tip
    let bx: number;
    let by: number;
    if (t <= 0.78) {
      const u = t / 0.78;
      const mu = 1 - u;
      const p0x = ptcLocal.x;
      const p0y = ptcLocal.y;
      const p1x = ptcLocal.x - 4 * lsuScaleX;
      const p1y = -66 * lsuScaleY;
      const p2x = 24 * lsuScaleX;
      const p2y = -86 * lsuScaleY;
      const p3x = exitTipLocal.x;
      const p3y = exitTipLocal.y;
      bx =
        mu * mu * mu * p0x +
        3 * mu * mu * u * p1x +
        3 * mu * u * u * p2x +
        u * u * u * p3x;
      by =
        mu * mu * mu * p0y +
        3 * mu * mu * u * p1y +
        3 * mu * u * u * p2y +
        u * u * u * p3y;
    } else {
      const ext = (t - 0.78) / 0.22;
      const angle = -Math.PI * 0.36 + ext * 0.45 + breath * 0.08;
      const pt = polar(exitTipLocal.x, exitTipLocal.y, 10 + ext * 16, angle);
      bx = pt.x;
      by = pt.y;
    }
    nascentBeads.push({
      x: Number(bx.toFixed(2)),
      y: Number(by.toFixed(2)),
      r: i === 0 ? 4.4 : 3.8,
      index: i,
    });
  }

  // Sec61 / SRP docking collar & extending polypeptide at the bottom when state === 'docked'
  const dockBaseY = (is80 ? 104 : 96) + ssuTy;
  const dockSeatY = dockBaseY + 12 * dockProgress;
  const dockW = (is80 ? 74 : 64) * (0.7 + 0.3 * dockProgress);
  const dockSeatPath = [
    `M ${px(-dockW)} ${px(dockSeatY - 4)}`,
    `L ${px(-dockW * 0.82)} ${px(dockSeatY + 20)}`,
    `L ${px(-16)} ${px(dockSeatY + 20)}`,
    `L ${px(-14)} ${px(dockSeatY + 2)}`,
    `L ${px(14)} ${px(dockSeatY + 2)}`,
    `L ${px(16)} ${px(dockSeatY + 20)}`,
    `L ${px(dockW * 0.82)} ${px(dockSeatY + 20)}`,
    `L ${px(dockW)} ${px(dockSeatY - 4)}`,
    'Z',
  ].join(' ');

  const dockFlangeLeftPath = [
    `M ${px(-dockW - 18)} ${px(dockSeatY + 4)}`,
    `L ${px(-dockW + 2)} ${px(dockSeatY + 4)}`,
    `L ${px(-dockW + 6)} ${px(dockSeatY + 14)}`,
    `L ${px(-dockW - 18)} ${px(dockSeatY + 14)}`,
    'Z',
  ].join(' ');

  const dockFlangeRightPath = [
    `M ${px(dockW - 2)} ${px(dockSeatY + 4)}`,
    `L ${px(dockW + 18)} ${px(dockSeatY + 4)}`,
    `L ${px(dockW + 18)} ${px(dockSeatY + 14)}`,
    `L ${px(dockW - 6)} ${px(dockSeatY + 14)}`,
    'Z',
  ].join(' ');

  const dockChannelPath = [
    `M ${px(-12)} ${px(dockSeatY - 2)}`,
    `L ${px(-12)} ${px(dockSeatY + 24)}`,
    `L ${px(12)} ${px(dockSeatY + 24)}`,
    `L ${px(12)} ${px(dockSeatY - 2)}`,
    'Z',
  ].join(' ');

  const extLen = 28 * dockProgress;
  const dockedPeptidePath = [
    `M 0 ${px(dockSeatY - 6)}`,
    `C ${px(-8 * dockProgress)} ${px(dockSeatY + 8)}, ${px(10 * dockProgress)} ${px(dockSeatY + 18)}, ${px(4 * dockProgress)} ${px(dockSeatY + 16 + extLen)}`,
  ].join(' ');

  const dockedBeads: RibosomeCutawayPeptideBead[] = [];
  if (state === 'docked' && dockProgress > 0.05) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const bx = Math.sin(u * Math.PI * 1.4) * 6 * dockProgress;
      const by = dockSeatY + 4 + u * (14 + extLen);
      dockedBeads.push({
        x: Number(bx.toFixed(2)),
        y: Number(by.toFixed(2)),
        r: 3.8,
        index: i,
      });
    }
  }

  // Compute exact transformed ports in final scaled local coordinates
  const siteEWorld = transformPoint(
    { x: pockets[0].cx, y: pockets[0].cy },
    lsuTransform
  );
  const sitePWorld = transformPoint(
    { x: pockets[1].cx, y: pockets[1].cy },
    lsuTransform
  );
  const siteAWorld = transformPoint(
    { x: pockets[2].cx, y: pockets[2].cy },
    lsuTransform
  );
  const ptcWorld = transformPoint(ptcLocal, lsuTransform);
  const exitTipWorld = transformPoint(exitTipLocal, lsuTransform);
  const exitNorm = rotateNormal(0.24, -0.97, lsuTransform.rotDeg);
  const ptcNorm = rotateNormal(0, -1, lsuTransform.rotDeg);
  const siteNorm = rotateNormal(0, 1, lsuTransform.rotDeg);

  const mrnaMidY = (lsuTransform.ty + ssuTransform.ty) * 0.5 + mrnaY;
  const srpDockWorld =
    state === 'docked'
      ? { x: 0, y: dockSeatY + 20 }
      : transformPoint({ x: 0, y: (is80 ? 108 : 100) * ssuScaleY }, ssuTransform);
  const srpNorm =
    state === 'docked'
      ? { nx: 0, ny: 1 }
      : rotateNormal(0, 1, ssuTransform.rotDeg);

  const ports: RibosomeCutawayPortMap = {
    mrnaEntry: makePort({ x: mrnaSpan, y: mrnaMidY }, 1, 0, scaleX, scaleY),
    mrnaExit: makePort({ x: -mrnaSpan, y: mrnaMidY }, -1, 0, scaleX, scaleY),
    siteA: makePort(siteAWorld, siteNorm.nx, siteNorm.ny, scaleX, scaleY),
    siteP: makePort(sitePWorld, siteNorm.nx, siteNorm.ny, scaleX, scaleY),
    siteE: makePort(siteEWorld, siteNorm.nx, siteNorm.ny, scaleX, scaleY),
    ptc: makePort(ptcWorld, ptcNorm.nx, ptcNorm.ny, scaleX, scaleY),
    exitTunnelTip: makePort(
      exitTipWorld,
      exitNorm.nx,
      exitNorm.ny,
      scaleX,
      scaleY
    ),
    srpDock: makePort(srpDockWorld, srpNorm.nx, srpNorm.ny, scaleX, scaleY),
  };

  return {
    baseWidth: BASE_W,
    baseHeight: BASE_H,
    scaleX,
    scaleY,
    variant,
    state,
    progress,
    breath,
    lsuScaleX,
    lsuScaleY,
    lsuTransform,
    ssuTransform,
    lsuOuterPath,
    lsuCavityPath,
    lsuInnerWallShadowPath,
    lsuGlossPath,
    lsuCrownDetailPath,
    lsuStalkAccentLeft,
    lsuStalkAccentRight,
    ssuOuterPath,
    ssuGroovePath,
    ssuDecodingLipPath,
    ssuGlossPath,
    mrnaChannelPath,
    mrnaRibbonPath,
    pockets,
    exitTunnelOuterPath,
    exitTunnelInnerPath,
    exitTunnelCenterline,
    ptcPoint: ptcLocal,
    ptcPulse,
    nascentBeads,
    dockProgress,
    dockSeatPath,
    dockFlangeLeftPath,
    dockFlangeRightPath,
    dockChannelPath,
    dockedPeptidePath,
    dockedBeads,
    ports,
  };
}

/**
 * Returns the 8 anatomical connection ports in local coordinates with outward unit normals.
 */
export function getRibosomeCutawayPorts(
  spec: RibosomeCutawaySpec = {}
): RibosomeCutawayPortMap {
  return buildRibosomeCutawayGeometry(spec).ports;
}
