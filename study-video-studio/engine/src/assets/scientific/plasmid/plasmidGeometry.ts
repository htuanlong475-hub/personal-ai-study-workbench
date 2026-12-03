/**
 * BIO-PLASMID-001 · 程序化几何
 *
 * 关键设计：环不是"一条 2D 圆线"，而是一段按曲率参数化的闭合双链。
 *
 * 曲率参数化（opened 状态的科学依据）
 * ─────────────────────────────────
 * 一条曲率为 k 的曲线，以某点为切点（切线沿 +x、曲率中心在 +y 侧）：
 *
 *   θ(s) = k·s
 *   C(s) = ( sin θ / k , (1 − cos θ)/k )        中心线
 *   N(s) = (−sin θ , cos θ)                    单位法线（指向曲率中心）
 *
 *   k = 1/R  → C 是以 (0,R) 为心的圆，半径 R          ← 闭合环
 *   k → 0    → C → (s, 0)，一条直线                    ← 线性 DNA
 *
 * 所以「开环摊平」不是缩放动画，而是曲率从 1/R 连续降到 0 的几何过程：
 * 每一帧都是真实存在的一条曲线，两端长度守恒，周长不变。
 *
 * 双轨的做法：只算一条中心线，内外两条轨 = 中心线 ± (gap/2)·N(s)。
 * 这个偏移对任意 k 都精确 —— k=1/R 时得到两个同心圆（半径差正好 gap），
 * k=0 时得到两条平行直线。不需要分情况写两套。
 *
 * 连接线、功能位点、高光、缺口，全部通过同一个 pointAt(angle) 取得位置，
 * 因此它们会跟着环一起变形，不会出现"环摊平了但标记还飘在圆位置"的情况。
 */

import {clamp, lerp, px, rad} from '../../../lib/anim';
import {shade} from '../../../lib/color';
import {
  LIGHT_DX,
  LIGHT_DY,
  PLASMID_DEFAULTS,
  resolvePlasmidMorph,
  SEG_PER_PX,
  type FunctionalSite,
  type PlasmidSpec,
} from './plasmidConfig';

type Pt = {x: number; y: number};

export type RingSample = {
  /** 中心线上的点 */
  c: Pt;
  /** 单位法线，指向曲率中心 */
  n: Pt;
  /** 外侧轨上的点 */
  outer: Pt;
  /** 内侧轨上的点 */
  inner: Pt;
  /** 该角度是否落在缺口里 */
  cut: boolean;
};

export type SiteDraw = {
  site: FunctionalSite;
  /** 色弧的 path（沿中心线） */
  path: string;
  /** 标签锚点（环外） */
  labelAt: Pt;
  /** 引出线终点 */
  leaderAt: Pt;
  /** 文字对齐 */
  anchor: 'start' | 'middle' | 'end';
  /** 文字垂直对齐 */
  baseline: 'auto' | 'hanging' | 'middle';
  /** 是否缺失 */
  missing: boolean;
};

export type PlasmidScene = {
  outerPaths: string[];
  innerPaths: string[];
  /** 闭合填充（仅当环完整无缺口时给出） */
  fillPath: string | null;
  connections: {key: string; x1: number; y1: number; x2: number; y2: number}[];
  sites: SiteDraw[];
  /** 环上的高亮弧 */
  highlightPaths: string[];
  /** 左上高光弧 */
  glossPaths: string[];
  /** 右下内阴影弧 */
  innerShadowPaths: string[];
  /** 投影层路径（外轨偏移） */
  shadowPaths: string[];
  /** 居中用的变换 */
  transform: {tx: number; ty: number; scale: number};
  /** 局部坐标下的包围盒 */
  bbox: {x0: number; y0: number; x1: number; y1: number; w: number; h: number};
  /** 中心线半径 */
  radiusMid: number;
  /** 当前曲率 */
  curvature: number;
};

const norm = (a: number): number => ((a % 360) + 360) % 360;

/** 角度（0=12点，顺时针）→ SVG 弧度 */
const toSvgRad = (a: number): number => rad(a - 90);

/**
 * 把若干角度区间取补集，得到「实际存在的弧段」。
 * 缺口（opened 的开口、missing 的缺失位点）都通过它扣除。
 */
export const complementArcs = (cuts: [number, number][]): [number, number][] => {
  if (cuts.length === 0) return [[0, 360]];

  const segs: [number, number][] = [];
  for (const [a, b] of cuts) {
    const len = Math.abs(b - a);
    if (len <= 0.0001) continue;
    const s = norm(Math.min(a, b));
    const e = s + len;
    if (e <= 360) segs.push([s, e]);
    else {
      segs.push([s, 360]);
      segs.push([0, e - 360]);
    }
  }
  if (segs.length === 0) return [[0, 360]];

  segs.sort((p, q) => p[0] - q[0]);
  const merged: [number, number][] = [];
  for (const [s, e] of segs) {
    const last = merged[merged.length - 1];
    if (last && s <= last[1] + 0.001) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }

  const out: [number, number][] = [];
  let cursor = 0;
  for (const [s, e] of merged) {
    if (s > cursor + 0.001) out.push([cursor, s]);
    cursor = Math.max(cursor, e);
  }
  if (cursor < 360 - 0.001) out.push([cursor, 360]);
  return out.filter(([s, e]) => e - s > 0.001);
};

/**
 * 曲率 k 下的中心线点与法线。
 * 保留作为 reference：sampleAt 现在用线性插值（见那里的说明），
 * 这个严格解在"要按真实等曲率变形"的镜头里可以直接换回去。
 */
export const curveAt = (s: number, k: number): {c: Pt; n: Pt; theta: number} => {
  if (Math.abs(k) < 1e-7) {
    return {c: {x: s, y: 0}, n: {x: 0, y: 1}, theta: 0};
  }
  const th = k * s;
  const sin = Math.sin(th);
  const cos = Math.cos(th);
  return {
    c: {x: sin / k, y: (1 - cos) / k},
    n: {x: -sin, y: cos},
    theta: th,
  };
};

/** 单段弧 → polyline path */
const polyline = (pts: Pt[]): string => {
  if (pts.length === 0) return '';
  let d = `M ${px(pts[0].x)} ${px(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) d += ` L ${px(pts[i].x)} ${px(pts[i].y)}`;
  return d;
};

export const buildPlasmid = (spec: PlasmidSpec): PlasmidScene => {
  const morph = resolvePlasmidMorph(spec.state, spec.progress);

  const pad = spec.trackWidth / 2 + 8;
  const radiusOuter = Math.max(40, spec.size / 2 - pad);
  const radiusMid = radiusOuter - spec.trackGap / 2;
  const half = spec.trackGap / 2;

  // 曲率：progress=0 时是 1/R（正圆），progress=1 时是 0（直线）
  const curvature = (1 - morph.open) / radiusMid;

  // 缺口判定只能由「是否真的处于 opened」决定。
  // 早先写成 spec.openSpan > 0，会让 idle 状态的角度系整体偏移 openAngle+openSpan/2，
  // 结果所有功能位点转到错误方位 —— 一个字符就让全图错位的坑，记下来。
  const isOpening = morph.open > 0.0001 || spec.state === 'opened';

  // 起点：开口的右侧端点；没有开口时从 0° 起（0° = 12 点方向，顺时针）
  const startAngle = isOpening ? spec.openAngle + spec.openSpan / 2 : 0;

  // ── 缺口 ────────────────────────────────────────────────────
  const cuts: [number, number][] = [];
  if (isOpening) {
    cuts.push([spec.openAngle - spec.openSpan / 2, spec.openAngle + spec.openSpan / 2]);
  }
  const missingSet = new Set(spec.state === 'missing' ? spec.missingIds : []);
  for (const site of spec.functionalSites) {
    if (missingSet.has(site.id)) {
      cuts.push([site.angle - site.span / 2, site.angle + site.span / 2]);
    }
  }
  const arcs = complementArcs(cuts);
  const closed = arcs.length === 1 && arcs[0][1] - arcs[0][0] >= 359.999;

  // ── 采样 ────────────────────────────────────────────────────
  const circumference = Math.PI * 2 * radiusMid;
  const nTotal = clamp(Math.round(circumference * SEG_PER_PX), 180, 520);

  const inCut = (a: number): boolean => {
    const v = norm(a);
    return cuts.some(([s, e]) => {
      const ss = norm(Math.min(s, e));
      const len = Math.abs(e - s);
      const rel = norm(v - ss);
      return rel <= len;
    });
  };

  /**
   * 环上一点。opened 状态下，圆的点与直线的点做线性插值：
   *   圆：  (R·sin t , R·(1−cos t))        以缺口切点起算的圆弧
   *   直线： (R·t , 0)                      同样的弧长，摊平在 x 轴上
   * 插值参数就是 morph.open。
   *
   * 为什么不用「曲率 1/R → 0」那套严格写法：那样中间状态是一段大半径的弧，
   * bbox 居中后整条线是斜的，看起来像一根歪掉的面条。线性插值保证
   * progress=1 时正好是水平直线，中间状态是"被压扁的环"，视觉方向可控。
   * 代价是周长在中间态不完全守恒 —— 教学镜头里看不出来，但要在文档里写明。
   */
  const sampleAt = (angleDeg: number): RingSample => {
    const t = rad(angleDeg - startAngle);
    const open = morph.open;

    // 圆上的点（以切点为原点，圆心在 +y）
    const cx = radiusMid * Math.sin(t);
    const cy = radiusMid * (1 - Math.cos(t));
    // 同弧长摊平后的点
    const lx = radiusMid * t;
    const ly = 0;

    const c: Pt = {x: lerp(cx, lx, open), y: lerp(cy, ly, open)};

    // 法线：圆的法线 → 直线的法线 (0,1)，插值后归一化
    const nx = lerp(-Math.sin(t), 0, open);
    const ny = lerp(Math.cos(t), 1, open);
    const nlen = Math.hypot(nx, ny) || 1;
    const n: Pt = {x: nx / nlen, y: ny / nlen};

    return {
      c,
      n,
      outer: {x: c.x - half * n.x, y: c.y - half * n.y},
      inner: {x: c.x + half * n.x, y: c.y + half * n.y},
      cut: inCut(angleDeg),
    };
  };

  // ── 轨道 ────────────────────────────────────────────────────
  const outerPaths: string[] = [];
  const innerPaths: string[] = [];
  const outline: Pt[] = [];
  const inlines: Pt[] = [];

  const drawLimit = 360 * clamp(spec.draw);

  for (const [a0, a1] of arcs) {
    const span = Math.min(a1 - a0, drawLimit - (a0 - 0));
    if (span <= 0.2) continue;
    const nSeg = Math.max(6, Math.round((nTotal * span) / 360));
    const outs: Pt[] = [];
    const ins: Pt[] = [];
    for (let i = 0; i <= nSeg; i++) {
      const a = a0 + (span * i) / nSeg;
      const sm = sampleAt(a);
      outs.push(sm.outer);
      ins.push(sm.inner);
    }
    outerPaths.push(polyline(outs));
    innerPaths.push(polyline(ins));
    if (closed) {
      outline.push(...outs);
      inlines.push(...ins);
    }
  }

  // ── 填充（闭合时的薄膜层，给"带状"一点体积）────────────────
  let fillPath: string | null = null;
  if (closed && outline.length > 2) {
    fillPath =
      polyline(outline) +
      ' Z ' +
      polyline([...inlines].reverse()) +
      ' Z';
  }

  // ── 连接线 ──────────────────────────────────────────────────
  const connections: PlasmidScene['connections'] = [];
  const stepDeg = 360 / Math.max(0, spec.connectionCount);
  if (spec.connectionCount > 0 && spec.trackGap > 2) {
    for (let i = 0; i < spec.connectionCount; i++) {
      const a = i * stepDeg;
      if (a > drawLimit) break;
      if (inCut(a) || inCut(a + spec.twist * stepDeg)) continue;
      // 斜跨：从内侧一点到外侧偏前一点，暗示螺旋走向
      const s0 = sampleAt(a);
      const s1 = sampleAt(a + spec.twist * stepDeg);
      connections.push({
        key: `cn-${i}`,
        x1: s0.inner.x,
        y1: s0.inner.y,
        x2: s1.outer.x,
        y2: s1.outer.y,
      });
    }
  }

  // ── 功能位点 ────────────────────────────────────────────────
  const sites: SiteDraw[] = [];
  if (spec.mode === 'functional') {
    for (const site of spec.functionalSites) {
      const missing = missingSet.has(site.id);
      const a0 = site.angle - site.span / 2;
      const a1 = site.angle + site.span / 2;
      const nSeg = Math.max(4, Math.round((site.span / 360) * nTotal));
      const pts: Pt[] = [];
      for (let i = 0; i <= nSeg; i++) {
        pts.push(sampleAt(a0 + ((a1 - a0) * i) / nSeg).c);
      }
      const mid = sampleAt(site.angle);
      const outDir = {x: -mid.n.x, y: -mid.n.y};
      const leaderEnd = {
        x: mid.c.x + outDir.x * (half + 26),
        y: mid.c.y + outDir.y * (half + 26),
      };
      const labelAt = {
        x: mid.c.x + outDir.x * (half + 52),
        y: mid.c.y + outDir.y * (half + 52),
      };
      const cosA = Math.cos(toSvgRad(site.angle));
      const sinA = Math.sin(toSvgRad(site.angle));
      const anchor: SiteDraw['anchor'] = cosA > 0.35 ? 'start' : cosA < -0.35 ? 'end' : 'middle';
      const baseline: SiteDraw['baseline'] = sinA > 0.35 ? 'hanging' : sinA < -0.35 ? 'auto' : 'middle';

      sites.push({
        site,
        path: polyline(pts),
        labelAt,
        leaderAt: leaderEnd,
        anchor,
        baseline,
        missing,
      });
    }
  }

  // ── 高亮 ────────────────────────────────────────────────────
  // 不用「加粗一段色弧」的办法：那样会盖住功能位点自身的颜色（黄压青 = 绿），
  // 高亮反而让位点变色。这里改成在环带内外各画一条细弧，把这段"圈"起来。
  const highlightPaths: string[] = [];
  if (morph.highlight > 0.001) {
    const a0 = spec.highlightAngle - spec.highlightSpan / 2;
    const a1 = spec.highlightAngle + spec.highlightSpan / 2;
    const nSeg = Math.max(8, Math.round((spec.highlightSpan / 360) * nTotal));
    const out: Pt[] = [];
    const ins: Pt[] = [];
    const gap = half + spec.trackWidth / 2 + 6;
    for (let i = 0; i <= nSeg; i++) {
      const sm = sampleAt(a0 + ((a1 - a0) * i) / nSeg);
      out.push({x: sm.c.x - sm.n.x * gap, y: sm.c.y - sm.n.y * gap});
      ins.push({x: sm.c.x + sm.n.x * gap, y: sm.c.y + sm.n.y * gap});
    }
    highlightPaths.push(polyline(out), polyline(ins));
  }

  // ── 高光与内阴影（Flat3D 固定光向：左上打光）────────────────
  const glossPaths: string[] = [];
  const innerShadowPaths: string[] = [];
  if (spec.depth3d) {
    const arcSeg = (fromDeg: number, toDeg: number, radiusOffset: number): string => {
      const nSeg = 24;
      const pts: Pt[] = [];
      for (let i = 0; i <= nSeg; i++) {
        const sm = sampleAt(fromDeg + ((toDeg - fromDeg) * i) / nSeg);
        pts.push({
          x: sm.c.x + sm.n.x * radiusOffset,
          y: sm.c.y + sm.n.y * radiusOffset,
        });
      }
      return polyline(pts);
    };
    // 左上 210°–255° 一段高光
    glossPaths.push(arcSeg(215, 262, -half - 2));
    // 右下 20°–70° 一段内阴影
    innerShadowPaths.push(arcSeg(18, 72, +half - 3));
  }

  // ── 包围盒 ──────────────────────────────────────────────────
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const consider = (p: Pt) => {
    if (p.x < x0) x0 = p.x;
    if (p.y < y0) y0 = p.y;
    if (p.x > x1) x1 = p.x;
    if (p.y > y1) y1 = p.y;
  };
  for (const [a0, a1] of arcs) {
    const nSeg = 32;
    for (let i = 0; i <= nSeg; i++) {
      const sm = sampleAt(a0 + ((a1 - a0) * i) / nSeg);
      consider(sm.outer);
      consider(sm.inner);
    }
  }
  if (!isFinite(x0)) {
    x0 = -radiusMid;
    y0 = -radiusMid;
    x1 = radiusMid;
    y1 = radiusMid;
  }
  const w = x1 - x0;
  const h = y1 - y0;

  // 单份时按 size 归一（展开后会变长，自动缩小以装进 size）
  const scale = 1; // 不自动缩小：opened 展开后会真实变长，由调用方预留横向空间
  const tx = -(x0 + w / 2) * scale;
  const ty = -(y0 + h / 2) * scale;

  // ── 投影 ────────────────────────────────────────────────────
  const shadowPaths: string[] = [];
  if (spec.shadow) {
    for (const [a0, a1] of arcs) {
      const nSeg = Math.max(6, Math.round((nTotal * (a1 - a0)) / 360));
      const pts: Pt[] = [];
      for (let i = 0; i <= nSeg; i++) {
        const sm = sampleAt(a0 + ((a1 - a0) * i) / nSeg);
        pts.push({x: sm.c.x + LIGHT_DX, y: sm.c.y + LIGHT_DY});
      }
      shadowPaths.push(polyline(pts));
    }
  }

  return {
    outerPaths,
    innerPaths,
    fillPath,
    connections,
    sites,
    highlightPaths,
    glossPaths,
    innerShadowPaths,
    shadowPaths,
    transform: {tx, ty, scale},
    bbox: {x0, y0, x1, y1, w, h},
    radiusMid,
    curvature,
  };
};

/** 阴影颜色：从主体色算，不额外引入新色 */
export const plasmidShadowColor = (color: string): string => shade(color, 0.66);
