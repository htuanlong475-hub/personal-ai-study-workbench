import { clamp, easeOutQuad, lerp, px } from '../../../lib/anim';
import {
  ER_CONTINUUM_DEFAULTS,
  type ErContinuumPort,
  type ErContinuumPortMap,
  type ErContinuumSpec,
} from './erContinuumConfig';

export interface ErRibosomeBump {
  x: number;
  y: number;
  nx: number;
  ny: number;
  angleDeg: number;
}

export interface ErContinuumGeometryData {
  scaleX: number;
  scaleY: number;
  nuclearInnerArc: string;
  nuclearOuterArc: string;
  nuclearFillPath: string;
  rerContinuousPath: string;
  rerInnerLumenPath: string;
  serTubulePaths: string[];
  budCenter: { x: number; y: number; r: number; neckOpen: number };
  ribosomes: ErRibosomeBump[];
  misfoldedSquiggles: string[];
  stressLevel: number;
  budFactor: number;
  ports: ErContinuumPortMap;
}

function makePort(x: number, y: number, nx: number, ny: number): ErContinuumPort {
  const len = Math.hypot(nx, ny) || 1;
  return {
    x: Number(px(x)),
    y: Number(px(y)),
    nx: Number(px(nx / len, 3)),
    ny: Number(px(ny / len, 3)),
  };
}

/**
 * Builds one continuous labyrinthine rER sheet silhouette that merges directly
 * with the outer nuclear membrane on the left and connects 3 folded cisternae
 * through continuous inter-cisternal lumen bridges.
 */
function buildRerContinuousPath(swell: number, breath: number): string {
  const s = swell * 5.5 + breath * 1.4;
  return [
    // Start at upper nuclear envelope junction
    `M ${px(-172)} ${px(-78)}`,
    // Upper neck into Cisterna 1 top wall
    `C ${px(-150)} ${px(-84 - s)}, ${px(-116)} ${px(-98 - s)}, ${px(-82)} ${px(-96 - s)}`,
    // Cisterna 1 right-curving fold down into Cisterna 2 bridge
    `C ${px(-46)} ${px(-94 - s)}, ${px(-34)} ${px(-70)}, ${px(-42)} ${px(-48)}`,
    // Bridge across to Cisterna 2 upper lobe
    `C ${px(-26)} ${px(-56)}, ${px(4)} ${px(-88 - s)}, ${px(34)} ${px(-84 - s)}`,
    `C ${px(64)} ${px(-80 - s)}, ${px(72)} ${px(-44)}, ${px(66)} ${px(-10)}`,
    // Transition neck on right toward sER
    `C ${px(78)} ${px(-8)}, ${px(88)} ${px(-4)}, ${px(90)} ${px(8)}`,
    `C ${px(88)} ${px(22)}, ${px(76)} ${px(26)}, ${px(64)} ${px(28)}`,
    // Cisterna 2 lower lobe curving down
    `C ${px(68)} ${px(64 + s)}, ${px(48)} ${px(96 + s)}, ${px(16)} ${px(92 + s)}`,
    `C ${px(-14)} ${px(88 + s)}, ${px(-26)} ${px(64)}, ${px(-34)} ${px(42)}`,
    // Lower lumen bridge back to Cisterna 1 lower lobe
    `C ${px(-48)} ${px(56)}, ${px(-72)} ${px(96 + s)}, ${px(-106)} ${px(94 + s)}`,
    `C ${px(-138)} ${px(92 + s)}, ${px(-154)} ${px(72)}, ${px(-172)} ${px(66)}`,
    // Return along nuclear outer envelope face
    `C ${px(-158)} ${px(34)}, ${px(-154)} ${px(-26)}, ${px(-172)} ${px(-78)} Z`,
  ].join(' ');
}

function buildRerInnerLumenPath(swell: number, breath: number): string {
  const s = swell * 4.2 + breath * 1.1;
  return [
    `M ${px(-156)} ${px(-60)}`,
    `C ${px(-132)} ${px(-74 - s)}, ${px(-98)} ${px(-82 - s)}, ${px(-76)} ${px(-78 - s)}`,
    `C ${px(-56)} ${px(-74 - s)}, ${px(-52)} ${px(-40)}, ${px(-56)} ${px(-18)}`,
    `C ${px(-32)} ${px(-24)}, ${px(2)} ${px(-70 - s)}, ${px(28)} ${px(-66 - s)}`,
    `C ${px(48)} ${px(-62 - s)}, ${px(52)} ${px(-16)}, ${px(50)} ${px(12)}`,
    `C ${px(52)} ${px(48 + s)}, ${px(38)} ${px(74 + s)}, ${px(14)} ${px(72 + s)}`,
    `C ${px(-10)} ${px(70 + s)}, ${px(-22)} ${px(38)}, ${px(-36)} ${px(18)}`,
    `C ${px(-54)} ${px(32)}, ${px(-74)} ${px(76 + s)}, ${px(-102)} ${px(74 + s)}`,
    `C ${px(-128)} ${px(72 + s)}, ${px(-142)} ${px(50)}, ${px(-152)} ${px(44)}`,
    `C ${px(-142)} ${px(16)}, ${px(-142)} ${px(-24)}, ${px(-156)} ${px(-60)} Z`,
  ].join(' ');
}

export function buildErContinuumGeometry(spec: ErContinuumSpec = {}): ErContinuumGeometryData {
  const width = spec.width ?? ER_CONTINUUM_DEFAULTS.width;
  const height = spec.height ?? ER_CONTINUUM_DEFAULTS.height;
  const state = spec.state ?? ER_CONTINUUM_DEFAULTS.state;
  const progress = clamp(spec.progress ?? ER_CONTINUUM_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? ER_CONTINUUM_DEFAULTS.idlePhase;

  const scaleX = width / ER_CONTINUUM_DEFAULTS.width;
  const scaleY = height / ER_CONTINUUM_DEFAULTS.height;
  const phase = idlePhase * Math.PI * 2;
  const breath = Math.sin(phase);

  const stressLevel = state === 'stressed' ? easeOutQuad(progress) : 0;
  const budFactor = state === 'budding' ? easeOutQuad(progress) : 0.35;

  // Left nuclear envelope double arc
  const nuclearOuterArc = `M ${px(-198)} ${px(-118)} Q ${px(-150)} ${px(0)}, ${px(-198)} ${px(118)}`;
  const nuclearInnerArc = `M ${px(-212)} ${px(-118)} Q ${px(-166)} ${px(0)}, ${px(-212)} ${px(118)}`;
  const nuclearFillPath = `M ${px(-232)} ${px(-118)} L ${px(-212)} ${px(-118)} Q ${px(-166)} ${px(0)}, ${px(-212)} ${px(118)} L ${px(-232)} ${px(118)} Z`;

  const rerContinuousPath = buildRerContinuousPath(stressLevel, breath);
  const rerInnerLumenPath = buildRerInnerLumenPath(stressLevel, breath);

  // Right anastomosing smooth ER (sER) tubular lattice branching seamlessly from rER
  const wShift = Math.sin(phase * 1.2) * 2.2;
  const serTubulePaths = [
    // Main upper branch
    `M ${px(66)} ${px(-12)} C ${px(102)} ${px(-26)}, ${px(126)} ${px(-68 + wShift)}, ${px(164)} ${px(-62)} C ${px(184)} ${px(-58)}, ${px(196)} ${px(-34)}, ${px(186)} ${px(-12)}`,
    // Main central trunk to budding exit site
    `M ${px(68)} ${px(10)} C ${px(106)} ${px(8)}, ${px(138)} ${px(16 - wShift)}, ${px(182)} ${px(4)}`,
    // Lower branch
    `M ${px(62)} ${px(26)} C ${px(96)} ${px(46)}, ${px(122)} ${px(84 + wShift)}, ${px(162)} ${px(72)} C ${px(182)} ${px(66)}, ${px(188)} ${px(38)}, ${px(172)} ${px(18)}`,
    // Cross-anastomosis vertical bridge 1
    `M ${px(118)} ${px(-38)} C ${px(126)} ${px(-8)}, ${px(124)} ${px(24)}, ${px(116)} ${px(54)}`,
    // Cross-anastomosis vertical bridge 2
    `M ${px(156)} ${px(-56)} C ${px(148)} ${px(-22)}, ${px(154)} ${px(28)}, ${px(154)} ${px(66)}`,
  ];

  // Budding vesicle at right ERES tip
  const budX = lerp(192, 212, budFactor);
  const budY = 2;
  const budR = lerp(10, 17, budFactor);

  // Ribosome two-subunit bumps studded along rER cytosolic margins
  const rawRiboPts: Array<{ x: number; y: number; nx: number; ny: number }> = [
    { x: -136, y: -88, nx: -0.2, ny: -1 },
    { x: -102, y: -96, nx: 0, ny: -1 },
    { x: -64, y: -92, nx: 0.3, ny: -0.95 },
    { x: 6, y: -82, nx: -0.1, ny: -1 },
    { x: 40, y: -80, nx: 0.35, ny: -0.94 },
    { x: 64, y: -44, nx: 0.96, ny: -0.25 },
    { x: 58, y: 66, nx: 0.72, ny: 0.7 },
    { x: 24, y: 94, nx: 0.1, ny: 1 },
    { x: -84, y: 94, nx: 0, ny: 1 },
    { x: -124, y: 90, nx: -0.3, ny: 0.95 },
  ];
  const ribosomes: ErRibosomeBump[] = rawRiboPts.map((pt) => {
    const len = Math.hypot(pt.nx, pt.ny) || 1;
    const nx = pt.nx / len;
    const ny = pt.ny / len;
    return {
      x: Number(px(pt.x + nx * (stressLevel * 4))),
      y: Number(px(pt.y + ny * (stressLevel * 4))),
      nx: Number(px(nx, 3)),
      ny: Number(px(ny, 3)),
      angleDeg: Number(px((Math.atan2(ny, nx) * 180) / Math.PI + 90)),
    };
  });

  // Misfolded protein squiggles for stressed UPR state
  const misfoldedSquiggles = [
    `M ${px(-112)} ${px(-42)} q 7 -9 14 0 t 14 0 t 12 -6`,
    `M ${px(-18)} ${px(-14)} q 8 10 16 0 t 16 0 t 10 8`,
    `M ${px(-96)} ${px(48)} q 9 -8 18 0 t 14 4`,
  ];

  const ports: ErContinuumPortMap = {
    nuclearJunction: makePort(-170, 0, -1, 0),
    rerDock1: makePort(ribosomes[1].x, ribosomes[1].y - 6, 0, -1),
    rerDock2: makePort(ribosomes[4].x, ribosomes[4].y - 6, 0.3, -0.95),
    rerDock3: makePort(ribosomes[7].x, ribosomes[7].y + 6, 0.1, 1),
    rerLumenCenter: makePort(-36, 4, 0, 1),
    serTubuleTip: makePort(174, -56, 0.7, -0.7),
    vesicleBudPort: makePort(budX + budR, budY, 1, 0),
  };

  return {
    scaleX,
    scaleY,
    nuclearInnerArc,
    nuclearOuterArc,
    nuclearFillPath,
    rerContinuousPath,
    rerInnerLumenPath,
    serTubulePaths,
    budCenter: { x: Number(px(budX)), y: budY, r: Number(px(budR)), neckOpen: 1 - budFactor },
    ribosomes,
    misfoldedSquiggles,
    stressLevel,
    budFactor,
    ports,
  };
}

export function getErContinuumPorts(spec: ErContinuumSpec = {}): ErContinuumPortMap {
  const geo = buildErContinuumGeometry(spec);
  const { scaleX, scaleY } = geo;
  if (scaleX === 1 && scaleY === 1) return geo.ports;
  const scaled = {} as ErContinuumPortMap;
  (Object.keys(geo.ports) as Array<keyof ErContinuumPortMap>).forEach((k) => {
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
