import { clamp, easeOutQuad, lerp, px } from '../../../lib/anim';
import {
  GOLGI_CISTERNAE_DEFAULTS,
  type GolgiCisternaePort,
  type GolgiCisternaePortMap,
  type GolgiCisternaeSpec,
} from './golgiCisternaeConfig';

export interface GolgiCisternaLayer {
  index: number;
  role: 'cis' | 'medial' | 'trans';
  outerPath: string;
  lumenPath: string;
  glossPath: string;
  waveIntensity: number;
  centerY: number;
}

export interface GolgiVesicleNode {
  x: number;
  y: number;
  r: number;
  kind: 'incoming' | 'tgn-left' | 'tgn-right' | 'secretory';
  coat: boolean;
}

export interface GolgiCisternaeGeometryData {
  scaleX: number;
  scaleY: number;
  layers: GolgiCisternaLayer[];
  vesicles: GolgiVesicleNode[];
  ports: GolgiCisternaePortMap;
}

function makePort(x: number, y: number, nx: number, ny: number): GolgiCisternaePort {
  const len = Math.hypot(nx, ny) || 1;
  return {
    x: Number(px(x)),
    y: Number(px(y)),
    nx: Number(px(nx / len, 3)),
    ny: Number(px(ny / len, 3)),
  };
}

/**
 * Builds an arched Golgi cisterna with characteristically bulbous swollen rims.
 */
function buildArchedCisterna(
  yMid: number,
  halfSpan: number,
  archDrop: number,
  waistHalfH: number,
  bulbR: number
): { outer: string; lumen: string; gloss: string } {
  const xL = -halfSpan;
  const xR = halfSpan;
  const yEnds = yMid + archDrop;
  const ctrlTopY = yMid - archDrop * 0.88 - waistHalfH;
  const ctrlBotY = yMid - archDrop * 0.88 + waistHalfH;

  const outer = [
    // Start top-left inner neck
    `M ${px(xL + 10)} ${px(yEnds - waistHalfH)}`,
    // Upper arched membrane
    `Q ${px(0)} ${px(ctrlTopY)}, ${px(xR - 10)} ${px(yEnds - waistHalfH)}`,
    // Right bulbous swollen rim
    `C ${px(xR + bulbR * 0.95)} ${px(yEnds - bulbR * 1.12)}, ${px(xR + bulbR * 1.15)} ${px(yEnds + bulbR * 1.12)}, ${px(xR - 10)} ${px(yEnds + waistHalfH)}`,
    // Lower arched membrane
    `Q ${px(0)} ${px(ctrlBotY)}, ${px(xL + 10)} ${px(yEnds + waistHalfH)}`,
    // Left bulbous swollen rim
    `C ${px(xL - bulbR * 1.15)} ${px(yEnds + bulbR * 1.12)}, ${px(xL - bulbR * 0.95)} ${px(yEnds - bulbR * 1.12)}, ${px(xL + 10)} ${px(yEnds - waistHalfH)} Z`,
  ].join(' ');

  const inH = Math.max(2.6, waistHalfH - 4);
  const inBulb = Math.max(4, bulbR - 4.5);
  const lumen = [
    `M ${px(xL + 14)} ${px(yEnds - inH)}`,
    `Q ${px(0)} ${px(ctrlTopY + 4)}, ${px(xR - 14)} ${px(yEnds - inH)}`,
    `C ${px(xR + inBulb * 0.6)} ${px(yEnds - inBulb * 0.78)}, ${px(xR + inBulb * 0.6)} ${px(yEnds + inBulb * 0.78)}, ${px(xR - 14)} ${px(yEnds + inH)}`,
    `Q ${px(0)} ${px(ctrlBotY - 4)}, ${px(xL + 14)} ${px(yEnds + inH)}`,
    `C ${px(xL - inBulb * 0.6)} ${px(yEnds + inBulb * 0.78)}, ${px(xL - inBulb * 0.6)} ${px(yEnds - inBulb * 0.78)}, ${px(xL + 14)} ${px(yEnds - inH)} Z`,
  ].join(' ');

  const gloss = `M ${px(xL + 28)} ${px(yEnds - waistHalfH - 1)} Q ${px(-18)} ${px(ctrlTopY + 2)}, ${px(34)} ${px(yMid - archDrop * 0.25 - waistHalfH)}`;
  return { outer, lumen, gloss };
}

export function buildGolgiCisternaeGeometry(spec: GolgiCisternaeSpec = {}): GolgiCisternaeGeometryData {
  const width = spec.width ?? GOLGI_CISTERNAE_DEFAULTS.width;
  const height = spec.height ?? GOLGI_CISTERNAE_DEFAULTS.height;
  const state = spec.state ?? GOLGI_CISTERNAE_DEFAULTS.state;
  const progress = clamp(spec.progress ?? GOLGI_CISTERNAE_DEFAULTS.progress, 0, 1);
  const idlePhase = spec.idlePhase ?? GOLGI_CISTERNAE_DEFAULTS.idlePhase;

  const scaleX = width / GOLGI_CISTERNAE_DEFAULTS.width;
  const scaleY = height / GOLGI_CISTERNAE_DEFAULTS.height;
  const phase = idlePhase * Math.PI * 2;
  const sortT = state === 'tgn-sorting' ? easeOutQuad(progress) : 0.28;

  const configs: Array<{
    role: 'cis' | 'medial' | 'trans';
    yMid: number;
    halfSpan: number;
    archDrop: number;
    waistHalfH: number;
    bulbR: number;
  }> = [
    { role: 'cis', yMid: -68, halfSpan: 112, archDrop: 24, waistHalfH: 8.5, bulbR: 15 },
    { role: 'cis', yMid: -34, halfSpan: 128, archDrop: 26, waistHalfH: 9, bulbR: 16 },
    { role: 'medial', yMid: 2, halfSpan: 138, archDrop: 27, waistHalfH: 9.2, bulbR: 17 },
    { role: 'trans', yMid: 38, halfSpan: 126, archDrop: 25, waistHalfH: 8.8, bulbR: 16.5 },
    { role: 'trans', yMid: 74, halfSpan: 102, archDrop: 20, waistHalfH: 8.2, bulbR: 16 },
  ];

  const layers: GolgiCisternaLayer[] = configs.map((cfg, idx) => {
    const breath = Math.sin(phase - idx * 0.65) * 1.4;
    const geom = buildArchedCisterna(
      cfg.yMid + breath,
      cfg.halfSpan,
      cfg.archDrop,
      cfg.waistHalfH,
      cfg.bulbR
    );
    let waveIntensity = 0;
    if (state === 'cis-to-trans-wave') {
      const waveCenter = progress * 4.4 - 0.2;
      const dist = Math.abs(idx - waveCenter);
      waveIntensity = clamp(1 - dist * 0.85, 0, 1);
    } else if (state === 'tgn-sorting' && cfg.role === 'trans') {
      waveIntensity = 0.65 * sortT;
    }
    return {
      index: idx,
      role: cfg.role,
      outerPath: geom.outer,
      lumenPath: geom.lumen,
      glossPath: geom.gloss,
      waveIntensity,
      centerY: cfg.yMid,
    };
  });

  const leftBudX = lerp(-124, -148, sortT);
  const leftBudY = lerp(94, 108, sortT);
  const rightBudX = lerp(124, 152, sortT);
  const rightBudY = lerp(94, 108, sortT);

  const vesicles: GolgiVesicleNode[] = [
    // Incoming COPII vesicle at cis face
    {
      x: Number(px(-14 + Math.sin(phase) * 4)),
      y: Number(px(-108 + (state === 'cis-to-trans-wave' ? progress * 14 : 0))),
      r: 11,
      kind: 'incoming',
      coat: false,
    },
    // Left TGN sorting vesicle (lysosomal)
    {
      x: Number(px(leftBudX)),
      y: Number(px(leftBudY)),
      r: Number(px(lerp(11, 14.5, sortT))),
      kind: 'tgn-left',
      coat: state === 'tgn-sorting',
    },
    // Right TGN sorting vesicle (secretory)
    {
      x: Number(px(rightBudX)),
      y: Number(px(rightBudY)),
      r: Number(px(lerp(11.5, 15, sortT))),
      kind: 'tgn-right',
      coat: state === 'tgn-sorting',
    },
    // Free secretory vesicle below trans face
    {
      x: Number(px(22 + Math.cos(phase) * 3)),
      y: Number(px(lerp(106, 118, sortT))),
      r: 9.5,
      kind: 'secretory',
      coat: false,
    },
  ];

  const ports: GolgiCisternaePortMap = {
    cisEntry: makePort(0, -88, 0, -1),
    medialCore: makePort(0, -10, 0, -1),
    transCore: makePort(0, 66, 0, 1),
    tgnBudLeft: makePort(leftBudX - 14, leftBudY + 6, -0.85, 0.52),
    tgnBudRight: makePort(rightBudX + 14, rightBudY + 6, 0.85, 0.52),
  };

  return {
    scaleX,
    scaleY,
    layers,
    vesicles,
    ports,
  };
}

export function getGolgiCisternaePorts(spec: GolgiCisternaeSpec = {}): GolgiCisternaePortMap {
  const geo = buildGolgiCisternaeGeometry(spec);
  const { scaleX, scaleY } = geo;
  if (scaleX === 1 && scaleY === 1) return geo.ports;
  const scaled = {} as GolgiCisternaePortMap;
  (Object.keys(geo.ports) as Array<keyof GolgiCisternaePortMap>).forEach((k) => {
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
