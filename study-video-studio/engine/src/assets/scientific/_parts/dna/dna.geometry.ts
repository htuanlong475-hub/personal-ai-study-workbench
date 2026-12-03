import type { Vec2, Vec3 } from '../../../../lib/geometry';
import {
  TAU,
  boundsOf,
  clamp01,
  lerp,
  length3,
  normalize3,
  project,
  sub3,
} from '../../../../lib/geometry';
import type {
  BaseLetter,
  BasePairKind,
  BaseShape,
  DNADrawable,
  DNAGeometry,
  DNAGeometryOptions,
  DNANode,
  DNAPairGeometry,
} from './dna.types';

/** 互补配对：A-T、G-C（同时覆盖反向互补的读取方向）。 */
export function complementBase(base: BaseLetter): BaseLetter {
  switch (base) {
    case 'A':
      return 'T';
    case 'T':
      return 'A';
    case 'G':
      return 'C';
    default:
      return 'G';
  }
}

/** 内置的确定性序列：包含四种碱基与全部四种配对方向，避免预览里全是 A-T。 */
const SEQUENCE_PATTERN: BaseLetter[] = [
  'A', 'T', 'G', 'C', 'G', 'C', 'A', 'T', 'T', 'A', 'C', 'G', 'A', 'G', 'T', 'C',
];

export function resolveSequence(count: number, custom?: string): BaseLetter[] {
  const cleaned = (custom ?? '').toUpperCase().replace(/[^ATGC]/g, '');
  const out: BaseLetter[] = [];
  for (let i = 0; i < count; i += 1) {
    const c = cleaned[i];
    out.push(c === 'A' || c === 'T' || c === 'G' || c === 'C' ? c : SEQUENCE_PATTERN[i % SEQUENCE_PATTERN.length]);
  }
  return out;
}

export function pairKind(a: BaseLetter): BasePairKind {
  return a === 'A' || a === 'T' ? 'AT' : 'GC';
}

export const isPurine = (letter: BaseLetter): boolean => letter === 'A' || letter === 'G';

/** 嘌呤 / 嘧啶的环尺寸占一个重复单元（A 至 B 距离）的比例。 */
const BASE_GEOMETRY = {
  purineLength: 0.4,
  pyrimidineLength: 0.32,
  purineWidth: 0.38,
  pyrimidineWidth: 0.3,
  /** 碱基环起点距离糖-磷酸骨架的距离比例 */
  inset: 0.08,
};

/**
 * 生成单个碱基的环轮廓（局部坐标）。
 * 嘧啶 = 一个六元环；嘌呤 = 六元环 + 五元环并合，并保留共用边，
 * 这样从骨架看过去能分辨“单环 / 双环”，而不是两块色块。
 */
export function createBaseShape(letter: BaseLetter, span: number): BaseShape {
  const purine = isPurine(letter);
  const len = (purine ? BASE_GEOMETRY.purineLength : BASE_GEOMETRY.pyrimidineLength) * span;
  const width = (purine ? BASE_GEOMETRY.purineWidth : BASE_GEOMETRY.pyrimidineWidth) * span;
  const h = width / 2;

  if (!purine) {
    const ring: Vec2[] = [
      { x: 0, y: 0 },
      { x: 0.22 * len, y: h },
      { x: 0.78 * len, y: h },
      { x: len, y: 0 },
      { x: 0.78 * len, y: -h },
      { x: 0.22 * len, y: -h },
    ];
    return { outline: ring, extendsTo: 1 };
  }

  // 并环：左侧六元环 + 右侧五元环，共用一条边形成“腰”
  const xs = 0.55 * len;
  const hs = 0.62 * h;
  const outline: Vec2[] = [
    { x: xs, y: -hs },
    { x: 0.3 * len, y: -h },
    { x: 0.08 * len, y: -0.46 * h },
    { x: 0, y: 0 },
    { x: 0.08 * len, y: 0.46 * h },
    { x: 0.3 * len, y: h },
    { x: xs, y: hs },
    { x: 0.8 * len, y: 0.8 * h },
    { x: len, y: 0 },
    { x: 0.8 * len, y: -0.8 * h },
  ];
  return {
    outline,
    innerEdge: [
      { x: xs, y: -hs },
      { x: xs, y: hs },
    ],
    extendsTo: 1,
  };
}

/** 碱基的环宽度（用于氢键排布）。 */
export function baseWidth(letter: BaseLetter, span: number): number {
  return (isPurine(letter) ? BASE_GEOMETRY.purineWidth : BASE_GEOMETRY.pyrimidineWidth) * span;
}

export function baseLength(letter: BaseLetter, span: number): number {
  return (isPurine(letter) ? BASE_GEOMETRY.purineLength : BASE_GEOMETRY.pyrimidineLength) * span;
}

export function baseInset(span: number): number {
  return BASE_GEOMETRY.inset * span;
}

export interface BackboneSegment {
  index: number;
  t: number;
  points: Vec3[];
  z: number;
}

export interface BuiltDNAGeometry extends DNAGeometry {
  segmentsA: BackboneSegment[];
  segmentsB: BackboneSegment[];
  radius: number;
}

/**
 * 参数化生成整条双螺旋。
 *
 * 坐标系：SAT 屏幕坐标（y 向下），原点在结构中心；z 正方向朝向观察者。
 * - 轴向：y = (t - 0.5) * height
 * - 螺旋：x = R cos(theta), z = R sin(theta)
 * - 两条链相位差 strandAngle（B-DNA 为 π）
 * - unfold 让每一点的螺旋角向“展开目标角”线性收敛，并且展开目标与相位无关（0 / π），
 *   因此展开终点一定是 x 轴上的两条平行直线，过程连续且不会突然翻转。
 */
export function buildDNAGeometry(o: DNAGeometryOptions): BuiltDNAGeometry {
  const n = Math.max(2, Math.round(o.basePairCount));
  const height = o.turns * o.pitchRatio * 2 * o.radius;
  const radius = o.radius * (1 + o.separate * o.separateGain);
  const unfold = clamp01(o.unfold);
  const samples = Math.max(2, Math.round(o.samplesPerSegment));

  const thetaAt = (t: number, offset: number): number => {
    const raw = o.phase + t * o.turns * TAU + offset;
    return lerp(raw, offset, unfold);
  };

  const posAt = (t: number, offset: number): Vec3 => {
    const theta = thetaAt(t, offset);
    return {
      x: radius * Math.cos(theta),
      y: (t - 0.5) * height,
      z: radius * Math.sin(theta),
    };
  };

  const nodesA: DNANode[] = [];
  const nodesB: DNANode[] = [];
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    nodesA.push({ index: i, t, theta: thetaAt(t, 0), pos: posAt(t, 0) });
    nodesB.push({ index: i, t, theta: thetaAt(t, o.strandAngle), pos: posAt(t, o.strandAngle) });
  }

  const pairs: DNAPairGeometry[] = [];
  const cosT = Math.cos(o.basePairTilt);
  const sinT = Math.sin(o.basePairTilt);
  for (let i = 0; i < n; i += 1) {
    const a = nodesA[i];
    const b = nodesB[i];
    const u = normalize3(sub3(a.pos, b.pos));
    // w：环平面内的宽度方向。u 在水平面内，w 与之垂直并绕 u 抬起 basePairTilt。
    const w: Vec3 = { x: -u.z * cosT, y: -sinT, z: u.x * cosT };
    const letterA = o.sequence[i] ?? 'A';
    const letterB = complementBase(letterA);
    pairs.push({
      index: i,
      t: a.t,
      kind: pairKind(letterA),
      letters: [letterA, letterB],
      a,
      b,
      u,
      w,
      span: length3(sub3(a.pos, b.pos)),
    });
  }

  const makeSegments = (offset: number): BackboneSegment[] => {
    const segs: BackboneSegment[] = [];
    for (let i = 0; i < n - 1; i += 1) {
      const points: Vec3[] = [];
      for (let s = 0; s <= samples; s += 1) {
        const t = (i + s / samples) / (n - 1);
        points.push(posAt(t, offset));
      }
      let zSum = 0;
      for (const p of points) zSum += p.z;
      segs.push({ index: i, t: (i + 0.5) / (n - 1), points, z: zSum / points.length });
    }
    return segs;
  };

  const allScreen: Vec2[] = [];
  for (const node of nodesA) allScreen.push(project(node.pos));
  for (const node of nodesB) allScreen.push(project(node.pos));
  const b = boundsOf(allScreen);

  return {
    height,
    width: radius * 2,
    nodesA,
    nodesB,
    pairs,
    segmentsA: makeSegments(0),
    segmentsB: makeSegments(o.strandAngle),
    radius,
    contentBounds: { width: b.width, height: b.height },
  };
}

export interface DrawableBuildOptions {
  strandThickness: number;
  showBackbone: boolean;
  showBasePairs: boolean;
  showHydrogenBonds: boolean;
  showNucleotides: boolean;
}

const depthOf = (z: number, radius: number): number => clamp01((z + radius) / (2 * radius));

/** 把局部形状（a 沿 u，b 沿 w）投影到屏幕。 */
function placeShape(shape: Vec2[], origin: Vector3Like, dir: 1 | -1, u: Vec3, w: Vec3): Vec2[] {
  const ox = origin.x;
  const oy = origin.y;
  return shape.map((p) => {
    const a = p.x * dir;
    return {
      x: ox + u.x * a + w.x * p.y,
      y: oy + u.y * a + w.y * p.y,
    };
  });
}

interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * 展开成按深度排序的可绘制图元。
 * 骨架按段、碱基按个、氢键成组，全部带 z 值，由调用方统一 painter's algorithm 排序，
 * 这样螺旋前后交叉处的遮挡才是正确的。
 */
export function buildDNADrawables(g: BuiltDNAGeometry, opts: DrawableBuildOptions): DNADrawable[] {
  const items: DNADrawable[] = [];
  const r = g.radius;

  if (opts.showBackbone) {
    const pushSegments = (segs: BackboneSegment[], strand: 'A' | 'B'): void => {
      for (const seg of segs) {
        items.push({
          kind: 'backbone',
          id: `${strand}-bb-${seg.index}`,
          strand,
          bpIndex: seg.index,
          z: seg.z,
          depth: depthOf(seg.z, r),
          points: seg.points,
        });
        if (opts.showNucleotides) {
          const p = seg.points[0];
          items.push({
            kind: 'nucleotide',
            id: `${strand}-nt-${seg.index}`,
            strand,
            bpIndex: seg.index,
            z: p.z,
            depth: depthOf(p.z, r),
            position: p,
          });
        }
      }
    };
    pushSegments(g.segmentsA, 'A');
    pushSegments(g.segmentsB, 'B');
  }

  if (opts.showBasePairs) {
    for (const pair of g.pairs) {
      const shapeA = createBaseShape(pair.letters[0], pair.span);
      const shapeB = createBaseShape(pair.letters[1], pair.span);
      const inset = baseInset(pair.span);

      const originA: Vector3Like = {
        x: pair.a.pos.x + pair.u.x * -inset,
        y: pair.a.pos.y + pair.u.y * -inset,
        z: pair.a.pos.z + pair.u.z * -inset,
      };
      const originB: Vector3Like = {
        x: pair.b.pos.x + pair.u.x * inset,
        y: pair.b.pos.y + pair.u.y * inset,
        z: pair.b.pos.z + pair.u.z * inset,
      };

      // A 侧碱基沿 -u 延伸；B 侧沿 +u 延伸。碱基 z 略向轴心收拢，使骨架压在碱基之上。
      items.push({
        kind: 'base',
        id: `A-base-${pair.index}`,
        strand: 'A',
        bpIndex: pair.index,
        letter: pair.letters[0],
        z: pair.a.pos.z * 0.92,
        depth: depthOf(pair.a.pos.z * 0.92, r),
        points: placeShape(shapeA.outline, originA, -1, pair.u, pair.w),
        innerEdge: shapeA.innerEdge
          ? (placeShape(shapeA.innerEdge, originA, -1, pair.u, pair.w) as [Vec2, Vec2])
          : undefined,
      });
      items.push({
        kind: 'base',
        id: `B-base-${pair.index}`,
        strand: 'B',
        bpIndex: pair.index,
        letter: pair.letters[1],
        z: pair.b.pos.z * 0.92,
        depth: depthOf(pair.b.pos.z * 0.92, r),
        points: placeShape(shapeB.outline, originB, 1, pair.u, pair.w),
        innerEdge: shapeB.innerEdge
          ? (placeShape(shapeB.innerEdge, originB, 1, pair.u, pair.w) as [Vec2, Vec2])
          : undefined,
      });

      if (opts.showHydrogenBonds) {
        const lenA = baseLength(pair.letters[0], pair.span);
        const lenB = baseLength(pair.letters[1], pair.span);
        // 以 A 为原点，a 沿 -u：A 碱基占 [-(inset+lenA), -inset]
        const aEdge = -(inset + lenA);
        // B 在 a = -span，B 碱基占 [-span+inset, -span+inset+lenB]
        const bEdge = -pair.span + inset + lenB;
        const gapStart = Math.min(aEdge, bEdge) + 1.5;
        const gapEnd = Math.max(aEdge, bEdge) - 1.5;
        const count = pair.kind === 'AT' ? 2 : 3;
        const hw = Math.min(baseWidth(pair.letters[0], pair.span), baseWidth(pair.letters[1], pair.span)) / 2;
        const segments: [Vec2, Vec2][] = [];
        for (let k = 0; k < count; k += 1) {
          const spread = count === 2 ? 0.42 : 0.5;
          const bOff = (k / (count - 1) - 0.5) * 2 * hw * spread;
          const from = {
            x: pair.a.pos.x + pair.u.x * gapStart + pair.w.x * bOff,
            y: pair.a.pos.y + pair.u.y * gapStart + pair.w.y * bOff,
          };
          const to = {
            x: pair.a.pos.x + pair.u.x * gapEnd + pair.w.x * bOff,
            y: pair.a.pos.y + pair.u.y * gapEnd + pair.w.y * bOff,
          };
          segments.push([from, to]);
        }
        items.push({
          kind: 'bond',
          id: `bond-${pair.index}`,
          bpIndex: pair.index,
          kindLetter: pair.kind,
          z: 0,
          depth: 0.5,
          segments,
        });
      }
    }
  }

  // 同深度时让骨架压在碱基上：骨架是外层结构。
  items.sort((p, q) => {
    const dz = p.z - q.z;
    if (Math.abs(dz) > 1e-6) return dz;
    const rank = (it: DNADrawable): number => (it.kind === 'bond' ? 0 : it.kind === 'backbone' || it.kind === 'nucleotide' ? 2 : 1);
    return rank(p) - rank(q);
  });

  return items;
}

export const dnaGeometryConstants = {
  ...BASE_GEOMETRY,
  sequencePattern: SEQUENCE_PATTERN,
};
