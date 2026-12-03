import { clamp, easeInOutQuad, lerp, px, smoothstep } from '../../../lib/anim';
import {
  TRANSMEMBRANE_PORT_DEFAULTS,
  type TransmembranePortKind,
  type TransmembranePortPort,
  type TransmembranePortPortMap,
  type TransmembranePortSpec,
} from './transmembranePortConfig';

export interface TransmembranePortIonBead {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export interface TransmembranePortIonChannelGeo {
  backBarrelPath: string;
  poreLumenPath: string;
  leftWallPath: string;
  rightWallPath: string;
  leftGateHelixPath: string;
  rightGateHelixPath: string;
  leftHelixRibs: string[];
  rightHelixRibs: string[];
  filterBars: Array<{ y: number; xInner: number; xOuter: number }>;
  glossPaths: string[];
  ions: TransmembranePortIonBead[];
  gateOpen: number;
}

export interface TransmembranePortCarrierGeo {
  backBridgePath: string;
  cavityGlowPath: string;
  leftLobePath: string;
  rightLobePath: string;
  leftHelixRibs: string[];
  rightHelixRibs: string[];
  leftGlossPath: string;
  rightGlossPath: string;
  leftTransform: string;
  rightTransform: string;
  rockerTilt: number;
  occludedFactor: number;
  pocketRadius: number;
}

export interface TransmembranePortSec61Geo {
  backHourglassPath: string;
  poreLumenPath: string;
  leftWallPath: string;
  rightCorePath: string;
  lateralGatePath: string;
  lateralGateTransform: string;
  lateralGateCleftPath: string;
  ribosomeSeatArcPath: string;
  leftHelixRibs: string[];
  rightHelixRibs: string[];
  glossPaths: string[];
  plugTransform: string;
  plugTetherPath: string;
  poreRingNodes: Array<{ x: number; y: number }>;
  openFactor: number;
}

export interface TransmembranePortGeometryData {
  kind: TransmembranePortKind;
  scaleX: number;
  scaleY: number;
  openFactor: number;
  breath: number;
  membraneHalfH: number;
  ionChannel?: TransmembranePortIonChannelGeo;
  carrier?: TransmembranePortCarrierGeo;
  sec61?: TransmembranePortSec61Geo;
  ports: TransmembranePortPortMap;
}

function makePort(x: number, y: number, nx: number, ny: number): TransmembranePortPort {
  const len = Math.hypot(nx, ny) || 1;
  return {
    x: Number(px(x)),
    y: Number(px(y)),
    nx: Number(px(nx / len, 3)),
    ny: Number(px(ny / len, 3)),
  };
}

function resolveOpenFactor(spec: TransmembranePortSpec): number {
  const progress = clamp(spec.progress ?? TRANSMEMBRANE_PORT_DEFAULTS.progress, 0, 1);
  if (spec.state === 'closed') return 0;
  if (spec.state === 'open') return 1;
  if (spec.state === 'transitioning') return smoothstep(progress);
  // If state is omitted but progress is explicitly supplied, drive smoothly by progress.
  if (spec.progress !== undefined) return smoothstep(progress);
  return 1;
}

function resolveCarrierCycle(spec: TransmembranePortSpec): number {
  if (spec.progress !== undefined) return clamp(spec.progress, 0, 1);
  if (spec.state === 'closed') return 0.5;
  if (spec.state === 'open') return 0;
  return 0.5;
}

function buildIonChannelGeometry(
  openFactor: number,
  progress: number,
  breath: number
): {
  geo: TransmembranePortIonChannelGeo;
  ports: TransmembranePortPortMap;
} {
  const b = breath * 1.1;
  const gateOpen = clamp(openFactor, 0, 1);
  const gateInnerX = lerp(4, 21, gateOpen);
  const gateBottomInnerX = lerp(9, 27, gateOpen);
  const gateBottomOuterX = lerp(52, 66, gateOpen);

  // Volumetric recessed rear barrel shell
  const backBarrelPath = [
    `M ${px(-66 - b)} ${px(-72)}`,
    `C ${px(-42)} ${px(-84)}, ${px(42)} ${px(-84)}, ${px(66 + b)} ${px(-72)}`,
    `C ${px(74 + b)} ${px(-52)}, ${px(66 + b)} ${px(-10)}, ${px(64 + b)} ${px(30)}`,
    `C ${px(64 + b)} ${px(54)}, ${px(gateBottomOuterX + 4)} ${px(74)}, ${px(gateBottomOuterX - 6)} ${px(80)}`,
    `C ${px(24)} ${px(84)}, ${px(-24)} ${px(84)}, ${px(-(gateBottomOuterX - 6))} ${px(80)}`,
    `C ${px(-(gateBottomOuterX + 4))} ${px(74)}, ${px(-64 - b)} ${px(54)}, ${px(-64 - b)} ${px(30)}`,
    `C ${px(-66 - b)} ${px(-10)}, ${px(-74 - b)} ${px(-52)}, ${px(-66 - b)} ${px(-72)} Z`,
  ].join(' ');

  // Central conductive pore & vestibule cutaway cavity
  const poreLumenPath = [
    `M ${px(-38)} ${px(-76)}`,
    `C ${px(-28)} ${px(-58)}, ${px(-11)} ${px(-52)}, ${px(-10.5)} ${px(-42)}`,
    `L ${px(-10.5)} ${px(-16)}`,
    `C ${px(-23)} ${px(-8)}, ${px(-24)} ${px(16)}, ${px(-16)} ${px(26)}`,
    `C ${px(-12)} ${px(36)}, ${px(-gateInnerX)} ${px(48)}, ${px(-gateBottomInnerX)} ${px(78)}`,
    `L ${px(gateBottomInnerX)} ${px(78)}`,
    `C ${px(gateInnerX)} ${px(48)}, ${px(12)} ${px(36)}, ${px(16)} ${px(26)}`,
    `C ${px(24)} ${px(16)}, ${px(23)} ${px(-8)}, ${px(10.5)} ${px(-16)}`,
    `L ${px(10.5)} ${px(-42)}`,
    `C ${px(11)} ${px(-52)}, ${px(28)} ${px(-58)}, ${px(38)} ${px(-76)} Z`,
  ].join(' ');

  const buildSubunitWall = (dir: -1 | 1): string => {
    const s = (x: number) => px(x * dir);
    return [
      `M ${s(34)} ${px(-78)}`,
      `C ${s(52)} ${px(-84)}, ${s(72 + b)} ${px(-74)}, ${s(70 + b)} ${px(-52)}`,
      `C ${s(64 + b)} ${px(-26)}, ${s(62 + b)} ${px(8)}, ${s(64 + b)} ${px(36)}`,
      `C ${s(66 + b)} ${px(56)}, ${s(gateBottomOuterX + 2)} ${px(74)}, ${s(gateBottomOuterX - 10)} ${px(80)}`,
      `C ${s(gateBottomInnerX + 12)} ${px(83)}, ${s(gateBottomInnerX + 2)} ${px(78)}, ${s(gateBottomInnerX)} ${px(72)}`,
      `C ${s(gateInnerX + 2)} ${px(50)}, ${s(14)} ${px(36)}, ${s(18)} ${px(24)}`,
      `C ${s(26)} ${px(12)}, ${s(25)} ${px(-8)}, ${s(12)} ${px(-16)}`,
      `L ${s(12)} ${px(-42)}`,
      `C ${s(13)} ${px(-52)}, ${s(24)} ${px(-64)}, ${s(34)} ${px(-78)} Z`,
    ].join(' ');
  };

  const buildGateHelix = (dir: -1 | 1): string => {
    const s = (x: number) => px(x * dir);
    const tipX = lerp(3, 24, gateOpen);
    const baseOuterX = lerp(34, 48, gateOpen);
    return [
      `M ${s(24)} ${px(20)}`,
      `C ${s(34)} ${px(20)}, ${s(40)} ${px(28)}, ${s(baseOuterX)} ${px(66)}`,
      `C ${s(baseOuterX - 4)} ${px(77)}, ${s(tipX + 6)} ${px(80)}, ${s(tipX)} ${px(72)}`,
      `C ${s(tipX - 2)} ${px(62)}, ${s(14)} ${px(36)}, ${s(16)} ${px(26)}`,
      `C ${s(18)} ${px(21)}, ${s(20)} ${px(20)}, ${s(24)} ${px(20)} Z`,
    ].join(' ');
  };

  const buildHelixRibs = (dir: -1 | 1): string[] => {
    const s = (x: number) => px(x * dir);
    return [
      `M ${s(54)} ${px(-48)} C ${s(49)} ${px(-16)}, ${s(49)} ${px(16)}, ${s(54)} ${px(46)}`,
      `M ${s(38)} ${px(-46)} C ${s(34)} ${px(-16)}, ${s(35)} ${px(12)}, ${s(42)} ${px(42)}`,
    ];
  };

  const filterBars = [-38, -31, -24, -17].map((y) => ({
    y,
    xInner: 10.5,
    xOuter: 18,
  }));

  const glossPaths = [
    `M ${px(-62)} ${px(-56)} C ${px(-62)} ${px(-70)}, ${px(-50)} ${px(-77)}, ${px(-37)} ${px(-73)}`,
    `M ${px(-58)} ${px(-34)} C ${px(-56)} ${px(-12)}, ${px(-56)} ${px(10)}, ${px(-57)} ${px(30)}`,
    `M ${px(40)} ${px(-73)} C ${px(50)} ${px(-75)}, ${px(59)} ${px(-69)}, ${px(62)} ${px(-58)}`,
  ];

  // Hydrated ion shimmer beads traveling down the open pore
  const streamPhase = (progress * 1.4 + (breath + 1) * 0.12) % 1;
  const ions: TransmembranePortIonBead[] =
    gateOpen > 0.12
      ? [0, 0.34, 0.68].map((offset, idx) => {
          const u = (streamPhase + offset) % 1;
          const y = lerp(-66, 66, u);
          const edgeFade = Math.sin(u * Math.PI);
          return {
            x: idx % 2 === 0 ? 0 : Math.sin(u * Math.PI * 2) * 1.8,
            y,
            r: idx === 1 ? 4.4 : 3.8,
            alpha: clamp(gateOpen * edgeFade * 0.95, 0, 1),
          };
        })
      : [];

  const ports: TransmembranePortPortMap = {
    extracellularMouth: makePort(0, -76, 0, -1),
    bindingPocket: makePort(0, 4, 0, -1),
    cytosolicMouth: makePort(0, 76, 0, 1),
    lateralGate: makePort(64, 0, 1, 0),
    ribosomeSeat: makePort(0, -82, 0, -1),
  };

  return {
    geo: {
      backBarrelPath,
      poreLumenPath,
      leftWallPath: buildSubunitWall(-1),
      rightWallPath: buildSubunitWall(1),
      leftGateHelixPath: buildGateHelix(-1),
      rightGateHelixPath: buildGateHelix(1),
      leftHelixRibs: buildHelixRibs(-1),
      rightHelixRibs: buildHelixRibs(1),
      filterBars,
      glossPaths,
      ions,
      gateOpen,
    },
    ports,
  };
}

function buildCarrierGeometry(
  cycle: number,
  breath: number
): {
  geo: TransmembranePortCarrierGeo;
  ports: TransmembranePortPortMap;
} {
  // 0 -> 0.5: smooth outward-open to occluded; 0.5 -> 1: crisp rocker-switch flip to inward-open
  const rockerTilt =
    cycle <= 0.5
      ? lerp(-1, 0, smoothstep(0, 0.5, cycle))
      : lerp(0, 1, easeInOutQuad((cycle - 0.5) * 2));

  const absTilt = Math.abs(rockerTilt);
  const occludedFactor = clamp(1 - absTilt, 0, 1);

  const angleDeg = rockerTilt * 15 + breath * 0.7;
  const pivotX = 28 + absTilt * 17;

  // Sculpted transmembrane lobe in local frame (pivoted at (0,0)), inner lip at x = +25 with pocket notch
  const buildLobePath = (dir: -1 | 1): string => {
    const s = (x: number) => px(x * dir);
    return [
      `M ${s(24)} ${px(-76)}`,
      `C ${s(14)} ${px(-84)}, ${s(-14)} ${px(-82)}, ${s(-26)} ${px(-64)}`,
      `C ${s(-38)} ${px(-42)}, ${s(-40)} ${px(42)}, ${s(-26)} ${px(64)}`,
      `C ${s(-14)} ${px(82)}, ${s(14)} ${px(84)}, ${s(24)} ${px(76)}`,
      `C ${s(28)} ${px(62)}, ${s(26)} ${px(30)}, ${s(24)} ${px(16)}`,
      `C ${s(12)} ${px(13)}, ${s(10)} ${px(-13)}, ${s(24)} ${px(-16)}`,
      `C ${s(26)} ${px(-30)}, ${s(28)} ${px(-62)}, ${s(24)} ${px(-76)} Z`,
    ].join(' ');
  };

  const buildLobeRibs = (dir: -1 | 1): string[] => {
    const s = (x: number) => px(x * dir);
    return [
      `M ${s(-16)} ${px(-54)} C ${s(-24)} ${px(-18)}, ${s(-24)} ${px(18)}, ${s(-16)} ${px(54)}`,
      `M ${s(2)} ${px(-58)} C ${s(-4)} ${px(-20)}, ${s(-4)} ${px(20)}, ${s(2)} ${px(58)}`,
    ];
  };

  const leftGlossPath = [
    `M ${px(-24)} ${px(-54)}`,
    `C ${px(-18)} ${px(-70)}, ${px(-4)} ${px(-76)}, ${px(14)} ${px(-74)}`,
  ].join(' ');

  const rightGlossPath = [
    `M ${px(-14)} ${px(-74)}`,
    `C ${px(4)} ${px(-76)}, ${px(18)} ${px(-70)}, ${px(24)} ${px(-54)}`,
  ].join(' ');

  // Top & bottom cleft widths for central recessed cavity backdrop
  const topOpeningX = lerp(42, 6, smoothstep(-1, 0.25, rockerTilt));
  const botOpeningX = lerp(6, 42, smoothstep(-0.25, 1, rockerTilt));

  const backBridgePath = [
    `M ${px(-52)} ${px(-46)}`,
    `L ${px(52)} ${px(-46)}`,
    `C ${px(58)} ${px(-16)}, ${px(58)} ${px(16)}, ${px(52)} ${px(46)}`,
    `L ${px(-52)} ${px(46)}`,
    `C ${px(-58)} ${px(16)}, ${px(-58)} ${px(-16)}, ${px(-52)} ${px(-46)} Z`,
  ].join(' ');

  const cavityGlowPath = [
    `M ${px(-topOpeningX)} ${px(-68)}`,
    `C ${px(-topOpeningX * 0.65)} ${px(-32)}, ${px(-18)} ${px(-16)}, ${px(-18)} ${px(0)}`,
    `C ${px(-18)} ${px(16)}, ${px(-botOpeningX * 0.65)} ${px(32)}, ${px(-botOpeningX)} ${px(68)}`,
    `L ${px(botOpeningX)} ${px(68)}`,
    `C ${px(botOpeningX * 0.65)} ${px(32)}, ${px(18)} ${px(16)}, ${px(18)} ${px(0)}`,
    `C ${px(18)} ${px(-16)}, ${px(topOpeningX * 0.65)} ${px(-32)}, ${px(topOpeningX)} ${px(-68)} Z`,
  ].join(' ');

  const leftTransform = `translate(${px(-pivotX)}, 0) rotate(${px(angleDeg)})`;
  const rightTransform = `translate(${px(pivotX)}, 0) rotate(${px(-angleDeg)})`;

  const ports: TransmembranePortPortMap = {
    extracellularMouth: makePort(0, -76, 0, -1),
    bindingPocket: makePort(0, 0, 0, -1),
    cytosolicMouth: makePort(0, 76, 0, 1),
    lateralGate: makePort(pivotX + 36, 0, 1, 0),
    ribosomeSeat: makePort(0, -82, 0, -1),
  };

  return {
    geo: {
      backBridgePath,
      cavityGlowPath,
      leftLobePath: buildLobePath(1),
      rightLobePath: buildLobePath(-1),
      leftHelixRibs: buildLobeRibs(1),
      rightHelixRibs: buildLobeRibs(-1),
      leftGlossPath,
      rightGlossPath,
      leftTransform,
      rightTransform,
      rockerTilt,
      occludedFactor,
      pocketRadius: lerp(13, 17, occludedFactor),
    },
    ports,
  };
}

function buildSec61Geometry(
  openFactor: number,
  breath: number
): {
  geo: TransmembranePortSec61Geo;
  ports: TransmembranePortPortMap;
} {
  const b = breath * 1.0;
  const open = clamp(openFactor, 0, 1);
  const waistX = lerp(13, 17, open);

  // Hourglass outer body behind the cutaway pore
  const backHourglassPath = [
    `M ${px(-68 - b)} ${px(-78)}`,
    `C ${px(-42)} ${px(-62)}, ${px(42)} ${px(-62)}, ${px(68 + b)} ${px(-78)}`,
    `C ${px(76 + b)} ${px(-56)}, ${px(62 + b)} ${px(-20)}, ${px(56 + b)} ${px(0)}`,
    `C ${px(62 + b)} ${px(22)}, ${px(72 + b)} ${px(58)}, ${px(64 + b)} ${px(78)}`,
    `C ${px(32)} ${px(84)}, ${px(-32)} ${px(84)}, ${px(-64 - b)} ${px(78)}`,
    `C ${px(-72 - b)} ${px(58)}, ${px(-62 - b)} ${px(22)}, ${px(-56 - b)} ${px(0)}`,
    `C ${px(-62 - b)} ${px(-20)}, ${px(-76 - b)} ${px(-56)}, ${px(-68 - b)} ${px(-78)} Z`,
  ].join(' ');

  // Hourglass central translocation channel
  const poreLumenPath = [
    `M ${px(-42)} ${px(-66)}`,
    `C ${px(-30)} ${px(-44)}, ${px(-waistX)} ${px(-18)}, ${px(-waistX)} ${px(0)}`,
    `C ${px(-waistX)} ${px(18)}, ${px(-30)} ${px(46)}, ${px(-40)} ${px(78)}`,
    `L ${px(40)} ${px(78)}`,
    `C ${px(30)} ${px(46)}, ${px(waistX)} ${px(18)}, ${px(waistX)} ${px(0)}`,
    `C ${px(waistX)} ${px(-18)}, ${px(30)} ${px(-44)}, ${px(42)} ${px(-66)} Z`,
  ].join(' ');

  // Left sculpted clamshell wall with raised top ribosome-docking ear
  const leftWallPath = [
    `M ${px(-42)} ${px(-66)}`,
    `C ${px(-52)} ${px(-82)}, ${px(-70 - b)} ${px(-84)}, ${px(-72 - b)} ${px(-64)}`,
    `C ${px(-72 - b)} ${px(-40)}, ${px(-62 - b)} ${px(-18)}, ${px(-58 - b)} ${px(0)}`,
    `C ${px(-62 - b)} ${px(20)}, ${px(-72 - b)} ${px(52)}, ${px(-64 - b)} ${px(76)}`,
    `C ${px(-58 - b)} ${px(84)}, ${px(-42)} ${px(82)}, ${px(-38)} ${px(74)}`,
    `C ${px(-28)} ${px(46)}, ${px(-waistX)} ${px(18)}, ${px(-waistX)} ${px(0)}`,
    `C ${px(-waistX)} ${px(-18)}, ${px(-28)} ${px(-44)}, ${px(-42)} ${px(-66)} Z`,
  ].join(' ');

  // Right inner core wall (frames the pore and exposes the lateral gate seam on the right)
  const rightCorePath = [
    `M ${px(42)} ${px(-66)}`,
    `C ${px(50)} ${px(-80)}, ${px(66 + b)} ${px(-82)}, ${px(68 + b)} ${px(-64)}`,
    `C ${px(66 + b)} ${px(-52)}, ${px(58)} ${px(-46)}, ${px(50)} ${px(-42)}`,
    `C ${px(44)} ${px(-18)}, ${px(44)} ${px(18)}, ${px(50)} ${px(44)}`,
    `C ${px(58)} ${px(54)}, ${px(64)} ${px(66)}, ${px(58)} ${px(76)}`,
    `C ${px(52)} ${px(83)}, ${px(42)} ${px(81)}, ${px(38)} ${px(74)}`,
    `C ${px(28)} ${px(46)}, ${px(waistX)} ${px(18)}, ${px(waistX)} ${px(0)}`,
    `C ${px(waistX)} ${px(-18)}, ${px(28)} ${px(-44)}, ${px(42)} ${px(-66)} Z`,
  ].join(' ');

  // Pivoting right lateral gate (TM2b / TM7) hinged at (50, -44)
  const lateralGateAngle = -(open * 16 + breath * 0.5);
  const lateralGateShiftX = open * 6;
  const lateralGatePath = [
    `M ${px(0)} ${px(0)}`,
    `C ${px(12)} ${px(-4)}, ${px(22)} ${px(8)}, ${px(20)} ${px(36)}`,
    `C ${px(22)} ${px(60)}, ${px(18)} ${px(84)}, ${px(8)} ${px(94)}`,
    `C ${px(-2)} ${px(96)}, ${px(-6)} ${px(82)}, ${px(-4)} ${px(54)}`,
    `C ${px(-4)} ${px(30)}, ${px(-6)} ${px(10)}, ${px(0)} ${px(0)} Z`,
  ].join(' ');
  const lateralGateTransform = `translate(${px(50 + lateralGateShiftX)}, ${px(-44)}) rotate(${px(lateralGateAngle)})`;

  // Golden-lit lateral gate cleft visible between rightCore and lateralGate as it opens
  const cleftW = lerp(2.5, 18, open);
  const lateralGateCleftPath = [
    `M ${px(48)} ${px(-40)}`,
    `L ${px(52 + cleftW * 0.4)} ${px(-38)}`,
    `C ${px(52 + cleftW)} ${px(-10)}, ${px(54 + cleftW)} ${px(18)}, ${px(56 + cleftW * 0.85)} ${px(46)}`,
    `L ${px(48)} ${px(44)}`,
    `C ${px(43)} ${px(18)}, ${px(43)} ${px(-14)}, ${px(48)} ${px(-40)} Z`,
  ].join(' ');

  // Concave ribosome docking cradle highlight arc at top
  const ribosomeSeatArcPath = [
    `M ${px(-52)} ${px(-74)}`,
    `C ${px(-30)} ${px(-61)}, ${px(30)} ${px(-61)}, ${px(52)} ${px(-74)}`,
  ].join(' ');

  // Hydrophobic plug: seated at (0, 10) when closed, swings down & aside to (-25, 52) when open
  const plugX = lerp(0, -25, open);
  const plugY = lerp(10, 52, open);
  const plugAngle = lerp(8, -46, open);
  const plugTransform = `translate(${px(plugX)}, ${px(plugY)}) rotate(${px(plugAngle)})`;

  const plugTetherPath = [
    `M ${px(-waistX - 4)} ${px(14)}`,
    `Q ${px(lerp(-14, -28, open))} ${px(lerp(18, 36, open))}, ${px(plugX - 8)} ${px(plugY)}`,
  ].join(' ');

  const leftHelixRibs = [
    `M ${px(-54)} ${px(-46)} C ${px(-46)} ${px(-16)}, ${px(-46)} ${px(16)}, ${px(-52)} ${px(46)}`,
    `M ${px(-38)} ${px(-42)} C ${px(-30)} ${px(-14)}, ${px(-30)} ${px(14)}, ${px(-36)} ${px(42)}`,
  ];
  const rightHelixRibs = [
    `M ${px(36)} ${px(-42)} C ${px(29)} ${px(-14)}, ${px(29)} ${px(14)}, ${px(35)} ${px(42)}`,
  ];

  const glossPaths = [
    `M ${px(-66)} ${px(-56)} C ${px(-66)} ${px(-72)}, ${px(-58)} ${px(-78)}, ${px(-48)} ${px(-72)}`,
    `M ${px(-54)} ${px(-26)} C ${px(-50)} ${px(-8)}, ${px(-50)} ${px(10)}, ${px(-53)} ${px(28)}`,
  ];

  const poreRingNodes = [
    { x: -waistX, y: 0 },
    { x: waistX, y: 0 },
  ];

  const ports: TransmembranePortPortMap = {
    extracellularMouth: makePort(0, -66, 0, -1),
    bindingPocket: makePort(0, 0, 0, -1),
    cytosolicMouth: makePort(0, 76, 0, 1),
    lateralGate: makePort(66 + open * 12, 4, 1, 0),
    ribosomeSeat: makePort(0, -70, 0, -1),
  };

  return {
    geo: {
      backHourglassPath,
      poreLumenPath,
      leftWallPath,
      rightCorePath,
      lateralGatePath,
      lateralGateTransform,
      lateralGateCleftPath,
      ribosomeSeatArcPath,
      leftHelixRibs,
      rightHelixRibs,
      glossPaths,
      plugTransform,
      plugTetherPath,
      poreRingNodes,
      openFactor: open,
    },
    ports,
  };
}

export function buildTransmembranePortGeometry(
  spec: TransmembranePortSpec = {}
): TransmembranePortGeometryData {
  const kind = spec.kind ?? TRANSMEMBRANE_PORT_DEFAULTS.kind;
  const width = spec.width ?? TRANSMEMBRANE_PORT_DEFAULTS.width;
  const height = spec.height ?? TRANSMEMBRANE_PORT_DEFAULTS.height;
  const progress = clamp(spec.progress ?? TRANSMEMBRANE_PORT_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? TRANSMEMBRANE_PORT_DEFAULTS.idlePhase;

  const scaleX = width / TRANSMEMBRANE_PORT_DEFAULTS.width;
  const scaleY = height / TRANSMEMBRANE_PORT_DEFAULTS.height;
  const breath = Math.sin(idlePhase * Math.PI * 2);
  const openFactor = resolveOpenFactor(spec);

  if (kind === 'carrier') {
    const cycle = resolveCarrierCycle(spec);
    const { geo, ports } = buildCarrierGeometry(cycle, breath);
    return {
      kind,
      scaleX,
      scaleY,
      openFactor: 1 - geo.occludedFactor,
      breath,
      membraneHalfH: 48,
      carrier: geo,
      ports,
    };
  }

  if (kind === 'sec61') {
    const { geo, ports } = buildSec61Geometry(openFactor, breath);
    return {
      kind,
      scaleX,
      scaleY,
      openFactor: geo.openFactor,
      breath,
      membraneHalfH: 48,
      sec61: geo,
      ports,
    };
  }

  const { geo, ports } = buildIonChannelGeometry(openFactor, progress, breath);
  return {
    kind: 'ion-channel',
    scaleX,
    scaleY,
    openFactor: geo.gateOpen,
    breath,
    membraneHalfH: 48,
    ionChannel: geo,
    ports,
  };
}

export function getTransmembranePortPorts(
  spec: TransmembranePortSpec = {}
): TransmembranePortPortMap {
  const geo = buildTransmembranePortGeometry(spec);
  const { scaleX, scaleY } = geo;
  if (scaleX === 1 && scaleY === 1) return geo.ports;

  const scaled = {} as TransmembranePortPortMap;
  (Object.keys(geo.ports) as Array<keyof TransmembranePortPortMap>).forEach((k) => {
    const p = geo.ports[k];
    scaled[k] = {
      x: Number(px(p.x * scaleX)),
      y: Number(px(p.y * scaleY)),
      nx: p.nx,
      ny: p.ny,
    };
  });
  return scaled;
}
