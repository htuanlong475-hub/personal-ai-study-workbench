import React from 'react';
import { C, FONT_CN, FONT_MONO, LW } from '../../theme';
import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuad,
  lerp,
  px,
} from '../../lib/anim';
import { mix, rgba, shade, tint } from '../../lib/color';
import {
  BauhausStage,
  Callout45,
  cueWindow,
  sub,
  useElasticTimeline,
  type ElasticTimelineSpec,
} from '../../stage';
import { FocusLens, ImpactRipple, XRayPeel } from '../../motion';
import {
  CellPanorama,
  MrnaStrand,
  Place,
  RibosomeCutaway,
  TrnaMolecule,
  getCellPanoramaPorts,
  getRibosomeCutawayPorts,
} from '../../packs/bio';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;
const HAIRLINE = rgba(C.ink, 0.22);
const MUTED = rgba(C.ink, 0.62);

/**
 * 极简成熟红细胞例外徽标（双凹圆盘截面 + 斜杠禁用标记）
 */
const RbcExceptionBadge: React.FC<{ x: number; y: number; opacity: number }> = ({
  x,
  y,
  opacity,
}) => (
  <g transform={`translate(${x}, ${y})`} opacity={px(opacity)}>
    <line x1={-120} y1={-66} x2={120} y2={-66} stroke={HAIRLINE} strokeWidth={1} />
    <line x1={-120} y1={72} x2={120} y2={72} stroke={HAIRLINE} strokeWidth={1} />
    <rect x={-120} y={-66} width={2} height={138} fill={C.red} />
    {/* 双凹圆盘侧面轮廓 */}
    <path
      d="M -64 -10 C -64 -34, -22 -34, 0 -18 C 22 -34, 64 -34, 64 -10 C 64 14, 22 14, 0 -2 C -22 14, -64 14, -64 -10 Z"
      fill={tint(C.red, 0.25)}
      stroke={C.ink}
      strokeWidth={LW.line}
      strokeLinejoin="round"
    />
    <path
      d="M -42 -12 C -24 -22, -10 -12, 0 -10 C 10 -12, 24 -22, 42 -12"
      fill="none"
      stroke={shade(C.red, 0.25)}
      strokeWidth={LW.thin}
      strokeLinecap="round"
    />
    {/* 禁用斜线 */}
    <circle cx={46} cy={-26} r={16} fill={C.paper} stroke={C.red} strokeWidth={2.5} />
    <line x1={36} y1={-16} x2={56} y2={-36} stroke={C.red} strokeWidth={2.5} />
    <text
      x={0}
      y={36}
      textAnchor="middle"
      fontFamily={FONT_CN}
      fontSize={20}
      fontWeight={800}
      fill={C.ink}
    >
      成熟红细胞例外
    </text>
    <text
      x={0}
      y={58}
      textAnchor="middle"
      fontFamily={FONT_MONO}
      fontSize={13}
      fontWeight={700}
      fill={C.red}
    >
      NO RIBOSOME
    </text>
  </g>
);

/**
 * 核糖体表面球形蛋白 + 伸入内部 rRNA 的肽链尾部（S09 / S10 用）
 */
const SurfaceProteinOverlay: React.FC<{
  globU: number;
  tailU: number;
  dim?: number;
}> = ({ globU, tailU, dim = 1 }) => {
  const proteins = [
    { gx: -165, gy: -115, tx: -88, ty: -62, r: 19 },
    { gx: -182, gy: -28, tx: -102, ty: -14, r: 17 },
    { gx: -125, gy: -165, tx: -58, ty: -92, r: 18 },
    { gx: 118, gy: -162, tx: 56, ty: -88, r: 19 },
    { gx: 178, gy: -92, tx: 96, ty: -46, r: 18 },
    { gx: 176, gy: 12, tx: 98, ty: 8, r: 16 },
    { gx: -138, gy: 112, tx: -72, ty: 76, r: 17 },
    { gx: 132, gy: 110, tx: 68, ty: 72, r: 17 },
  ];
  return (
    <g opacity={px(dim)}>
      {proteins.map((p, idx) => {
        const mx = lerp(p.gx, p.tx, tailU);
        const my = lerp(p.gy, p.ty, tailU);
        const ctrlX = (p.gx + p.tx) * 0.5 + (idx % 2 === 0 ? 18 : -18);
        const ctrlY = (p.gy + p.ty) * 0.5 - 12;
        return (
          <g key={idx}>
            {tailU > 0.02 && (
              <path
                d={`M ${p.gx} ${p.gy} Q ${px(ctrlX)} ${px(ctrlY)} ${px(mx)} ${px(my)}`}
                fill="none"
                stroke={C.purple}
                strokeWidth={4.2}
                strokeLinecap="round"
                opacity={px(0.88 * tailU)}
              />
            )}
            <circle
              cx={p.gx}
              cy={p.gy}
              r={px(p.r * lerp(0.82, 1.0, globU))}
              fill={tint(C.purple, 0.25)}
              stroke={C.ink}
              strokeWidth={LW.line}
              opacity={px(lerp(0.35, 1, globU))}
            />
            <circle
              cx={p.gx - p.r * 0.28}
              cy={p.gy - p.r * 0.28}
              r={p.r * 0.24}
              fill={tint(C.purple, 0.72)}
              opacity={px(globU)}
            />
          </g>
        );
      })}
    </g>
  );
};

/**
 * Ch10-E01：核糖体——没有膜包裹的蛋白质合成工厂
 * 舒缓节奏定制：cueWindow span ∈ [0.58, 0.80]，平滑 easeOutCubic / easeInOutCubic，呼吸速率降为 0.4x
 */
export const Episode: React.FC = () => {
  const { shot, u, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;
  const slowIdle = idlePhase * 0.4;

  // ==================== S01–S02: 细胞全景定位核糖体、无膜标尺与游离/附着分类 ====================
  if (sid === 'S01' || sid === 'S02') {
    const enterU = sid === 'S01' ? sub(u, 0, 0.38, easeOutCubic) : 1;
    const scaleU =
      sid === 'S01' ? cueWindow(shot, u, 'scale', 0.68, easeOutCubic, 0.54) : 1;
    const nomemU =
      sid === 'S01' ? cueWindow(shot, u, 'nomem', 0.62, easeOutCubic, 0.78) : 1;

    const rbcU =
      sid === 'S02' ? cueWindow(shot, u, 'rbc', 0.66, easeOutCubic, 0.34) : 0;
    const freeU =
      sid === 'S02' ? cueWindow(shot, u, 'free', 0.62, easeOutCubic, 0.74) : 0;
    const boundU =
      sid === 'S02' ? cueWindow(shot, u, 'bound', 0.58, easeOutCubic, 0.86) : 0;

    const cellW = 860;
    const cellH = 628;
    const cellCx = sid === 'S01' ? 960 : lerp(960, 770, sub(u, 0, 0.45, easeInOutCubic));
    const cellCy = 472;
    const camScale = sid === 'S01' ? lerp(0.96, 1.02, enterU) : 1.0;

    const cellPorts = getCellPanoramaPorts({
      width: cellW,
      height: cellH,
      viewMode: 'cutaway',
      state: boundU > 0.05 ? 'focus-organelle' : 'overview',
      focusTarget: 'er',
      progress: boundU,
      idlePhase: slowIdle,
    });
    const erWorldX = cellCx + cellPorts.erCenter.x;
    const erWorldY = cellCy + cellPorts.erCenter.y;
    const freeRiboX = cellCx + 190;
    const freeRiboY = cellCy + 64;

    const cellElement = (
      <g transform={`translate(${px(cellCx)}, ${cellCy})`}>
        <CellPanorama
          width={cellW}
          height={cellH}
          viewMode="cutaway"
          state={boundU > 0.05 ? 'focus-organelle' : 'overview'}
          focusTarget="er"
          progress={boundU}
          idlePhase={slowIdle}
        />
        {/* 胞质游离核糖体颗粒群 */}
        {[
          [165, 45],
          [194, 62],
          [214, 42],
          [184, 88],
          [228, 76],
          [148, 78],
        ].map(([rx, ry], idx) => (
          <circle
            key={idx}
            cx={rx}
            cy={ry}
            r={idx === 1 ? 6.5 : 4.8}
            fill={freeU > 0.1 ? C.red : C.teal}
            stroke={C.ink}
            strokeWidth={1.5}
          />
        ))}
      </g>
    );

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(${px(cellCx)}, ${cellCy}) scale(${px(camScale, 4)}) translate(${px(-cellCx)}, ${-cellCy})`}
          opacity={px(sub(u, 0, 0.22, easeOutQuad))}
        >
          {cellElement}

          {/* S01: 聚焦游离核糖体放大镜 + 25-30 nm 标尺 + 无生物膜标注 */}
          {sid === 'S01' && (
            <g>
              <FocusLens
                progress={scaleU}
                x={freeRiboX}
                y={freeRiboY}
                r={126}
                dimOpacity={0.34}
                ringColor={C.teal}
                zoom={1.18}
              >
                {cellElement}
              </FocusLens>

              {/* 25-30 nm 标尺 */}
              <g
                transform={`translate(${freeRiboX + 220}, ${freeRiboY - 82})`}
                opacity={px(scaleU)}
              >
                <line x1={0} y1={0} x2={132} y2={0} stroke={C.ink} strokeWidth={2} />
                <line x1={0} y1={-8} x2={0} y2={8} stroke={C.ink} strokeWidth={2} />
                <line x1={132} y1={-8} x2={132} y2={8} stroke={C.ink} strokeWidth={2} />
                <text
                  x={66}
                  y={-14}
                  textAnchor="middle"
                  fontFamily={FONT_MONO}
                  fontSize={22}
                  fontWeight={800}
                  fill={C.blue}
                >
                  25–30 nm
                </text>
                <text
                  x={66}
                  y={24}
                  textAnchor="middle"
                  fontFamily={FONT_CN}
                  fontSize={16}
                  fontWeight={700}
                  fill={MUTED}
                >
                  核糖核蛋白颗粒
                </text>
              </g>

              <Callout45
                ax={freeRiboX + 94}
                ay={freeRiboY + 62}
                side="right"
                up={false}
                rise={46}
                run={82}
                label="无生物膜包裹"
                color={C.red}
                progress={nomemU}
              />
            </g>
          )}

          {/* S02: 右侧成熟红细胞例外徽标 + 依次高亮游离 & 附着核糖体 */}
          {sid === 'S02' && (
            <g>
              <RbcExceptionBadge x={1520} y={320} opacity={rbcU} />

              {freeU > 0.04 && (
                <g>
                  <ImpactRipple
                    progress={freeU}
                    x={freeRiboX}
                    y={freeRiboY}
                    radius={74}
                    color={C.red}
                    secondaryColor={C.yellow}
                  />
                  <Callout45
                    ax={freeRiboX + 22}
                    ay={freeRiboY + 12}
                    side="right"
                    up={false}
                    rise={54}
                    run={108}
                    label="游离核糖体"
                    color={C.red}
                    progress={freeU}
                  />
                </g>
              )}

              {boundU > 0.04 && (
                <g>
                  <ImpactRipple
                    progress={boundU}
                    x={erWorldX}
                    y={erWorldY}
                    radius={98}
                    color={C.blue}
                    secondaryColor={C.teal}
                  />
                  <Callout45
                    ax={erWorldX - 28}
                    ay={erWorldY - 40}
                    side="left"
                    rise={56}
                    run={88}
                    label="附着核糖体"
                    color={C.blue}
                    progress={boundU}
                  />
                </g>
              )}
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S03–S05: 原核 70S vs 真核 80S 双栏成分对照与拆分 ====================
  if (sid === 'S03' || sid === 'S04' || sid === 'S05') {
    const enterU = sid === 'S03' ? sub(u, 0, 0.42, easeOutCubic) : 1;
    const s70U =
      sid === 'S03' ? cueWindow(shot, u, 's70', 0.65, easeOutCubic, 0.6) : 1;
    const s80U =
      sid === 'S03' ? cueWindow(shot, u, 's80', 0.62, easeOutCubic, 0.84) : 1;

    const crossU =
      sid === 'S04' ? cueWindow(shot, u, 'cross', 0.62, easeOutCubic, 0.34) : 0;
    const split50U =
      sid === 'S04'
        ? cueWindow(shot, u, 'split50', 0.68, easeInOutCubic, 0.66)
        : sid === 'S05'
          ? 1
          : 0;
    const split30U =
      sid === 'S04'
        ? cueWindow(shot, u, 'split30', 0.62, easeOutCubic, 0.82)
        : sid === 'S05'
          ? 1
          : 0;

    const prok50U =
      sid === 'S05' ? cueWindow(shot, u, 'prok50', 0.62, easeOutCubic, 0.28) : 0;
    const prok30U =
      sid === 'S05' ? cueWindow(shot, u, 'prok30', 0.62, easeOutCubic, 0.5) : 0;
    const eukU =
      sid === 'S05' ? cueWindow(shot, u, 'euk', 0.66, easeOutCubic, 0.76) : 0;

    const leftX = 520;
    const rightX = 1400;
    const riboY = sid === 'S05' ? 356 : 460;

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          {/* 中央极细 1px 发丝分隔线 */}
          <line
            x1={960}
            y1={128}
            x2={960}
            y2={868}
            stroke={HAIRLINE}
            strokeWidth={1.2}
          />

          {/* 左侧：原核 70S */}
          <g opacity={px(lerp(0.32, 1, s70U))}>
            <rect x={230} y={136} width={2} height={52} fill={C.teal} />
            <text
              x={248}
              y={160}
              fontFamily={FONT_CN}
              fontSize={24}
              fontWeight={800}
              fill={C.ink}
            >
              原核细胞核糖体
            </text>
            <text
              x={248}
              y={184}
              fontFamily={FONT_MONO}
              fontSize={16}
              fontWeight={700}
              fill={C.teal}
            >
              70S · MW 2.5×10⁶
            </text>

            <g transform={`translate(${leftX}, ${riboY})`}>
              <RibosomeCutaway
                width={340}
                height={286}
                variant="70S"
                viewMode="cutaway"
                state={split50U > 0.05 ? 'dissociated' : 'assembled'}
                progress={split50U}
                idlePhase={slowIdle}
                showLabels={true}
              />
            </g>

            {/* S04 划掉 50+30=80 算术误区 */}
            {sid === 'S04' && (
              <g transform={`translate(${leftX}, 740)`} opacity={px(crossU)}>
                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  fontFamily={FONT_MONO}
                  fontSize={34}
                  fontWeight={800}
                  fill={MUTED}
                >
                  50S + 30S = 80S
                </text>
                <line
                  x1={-152}
                  y1={-10}
                  x2={px(lerp(-152, 152, crossU))}
                  y2={-10}
                  stroke={C.red}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <text
                  x={0}
                  y={38}
                  textAnchor="middle"
                  fontFamily={FONT_CN}
                  fontSize={20}
                  fontWeight={800}
                  fill={C.red}
                >
                  受质量与三维形状共同决定 → 70S
                </text>
              </g>
            )}

            {/* S04 50S / 30S 依次标注 */}
            {sid === 'S04' && (
              <g>
                <Callout45
                  ax={leftX + 128}
                  ay={riboY - 76}
                  side="right"
                  rise={36}
                  run={62}
                  label="50S 大亚基"
                  color={C.blue}
                  progress={split50U}
                />
                <Callout45
                  ax={leftX + 114}
                  ay={riboY + 96}
                  side="right"
                  up={false}
                  rise={34}
                  run={62}
                  label="30S 小亚基"
                  color={C.teal}
                  progress={split30U}
                />
              </g>
            )}

            {/* S05 原核化学组成清单（极简无框发丝线表） */}
            {sid === 'S05' && (
              <g transform="translate(230, 560)">
                <g opacity={px(prok50U)}>
                  <line x1={0} y1={0} x2={610} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                  <rect x={0} y={10} width={3} height={58} fill={C.blue} />
                  <text x={18} y={34} fontFamily={FONT_MONO} fontSize={22} fontWeight={800} fill={C.blue}>
                    50S 大亚基
                  </text>
                  <text x={18} y={62} fontFamily={FONT_CN} fontSize={20} fontWeight={700} fill={C.ink}>
                    5S + 23S rRNA · 34 种蛋白
                  </text>
                </g>
                <g transform="translate(0, 96)" opacity={px(prok30U)}>
                  <line x1={0} y1={0} x2={610} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                  <rect x={0} y={10} width={3} height={58} fill={C.teal} />
                  <text x={18} y={34} fontFamily={FONT_MONO} fontSize={22} fontWeight={800} fill={C.teal}>
                    30S 小亚基
                  </text>
                  <text x={18} y={62} fontFamily={FONT_CN} fontSize={20} fontWeight={700} fill={C.ink}>
                    16S rRNA · 21 种蛋白
                  </text>
                </g>
              </g>
            )}
          </g>

          {/* 右侧：真核 80S */}
          <g opacity={px(sid === 'S04' ? 0.35 : lerp(0.28, 1, s80U))}>
            <rect x={1080} y={136} width={2} height={52} fill={C.blue} />
            <text
              x={1098}
              y={160}
              fontFamily={FONT_CN}
              fontSize={24}
              fontWeight={800}
              fill={C.ink}
            >
              真核细胞核糖体
            </text>
            <text
              x={1098}
              y={184}
              fontFamily={FONT_MONO}
              fontSize={16}
              fontWeight={700}
              fill={C.blue}
            >
              80S · MW 4.2×10⁶
            </text>

            <g transform={`translate(${rightX}, ${riboY})`}>
              <RibosomeCutaway
                width={396}
                height={334}
                variant="80S"
                viewMode="cutaway"
                state={sid === 'S05' ? 'dissociated' : 'assembled'}
                progress={sid === 'S05' ? eukU : 0.4}
                idlePhase={slowIdle}
                showLabels={true}
              />
            </g>

            {/* S05 真核化学组成清单 */}
            {sid === 'S05' && (
              <g transform="translate(1080, 560)" opacity={px(eukU)}>
                <line x1={0} y1={0} x2={610} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                <rect x={0} y={10} width={3} height={58} fill={C.blue} />
                <text x={18} y={34} fontFamily={FONT_MONO} fontSize={22} fontWeight={800} fill={C.blue}>
                  60S 大亚基
                </text>
                <text x={18} y={62} fontFamily={FONT_CN} fontSize={20} fontWeight={700} fill={C.ink}>
                  5S + 28S + <tspan fill={C.red} fontWeight={800}>5.8S</tspan> rRNA · 约 49 种蛋白
                </text>

                <g transform="translate(0, 96)">
                  <line x1={0} y1={0} x2={610} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                  <rect x={0} y={10} width={3} height={58} fill={C.teal} />
                  <text x={18} y={34} fontFamily={FONT_MONO} fontSize={22} fontWeight={800} fill={C.teal}>
                    40S 小亚基
                  </text>
                  <text x={18} y={62} fontFamily={FONT_CN} fontSize={20} fontWeight={700} fill={C.ink}>
                    18S rRNA · 约 33 种蛋白
                  </text>
                </g>
              </g>
            )}
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S06–S08: 持久半剖核糖体舞台（聚散周期 + 4 RNA 结合位点 + A/P/E 依次点亮） ====================
  if (sid === 'S06' || sid === 'S07' || sid === 'S08') {
    const riboCx = 960;
    const riboCy = 468;
    const riboW = 620;
    const riboH = 522;

    const ssuU =
      sid === 'S06' ? cueWindow(shot, u, 'ssu', 0.62, easeInOutCubic, 0.34) : 1;
    const lsuU =
      sid === 'S06' ? cueWindow(shot, u, 'lsu', 0.64, easeInOutCubic, 0.64) : 1;
    const dissocU =
      sid === 'S06' ? cueWindow(shot, u, 'dissoc', 0.56, easeOutCubic, 0.88) : 0;

    const mrnaU =
      sid === 'S07' ? cueWindow(shot, u, 'mrna', 0.64, easeOutCubic, 0.48) : sid === 'S08' ? 1 : 0;
    const trna3U =
      sid === 'S07' ? cueWindow(shot, u, 'trna3', 0.64, easeOutCubic, 0.78) : sid === 'S08' ? 1 : 0;

    const siteAU =
      sid === 'S08' ? cueWindow(shot, u, 'siteA', 0.62, easeOutCubic, 0.34) : 0;
    const sitePU =
      sid === 'S08' ? cueWindow(shot, u, 'siteP', 0.62, easeOutCubic, 0.6) : 0;
    const siteEU =
      sid === 'S08' ? cueWindow(shot, u, 'siteE', 0.62, easeOutCubic, 0.84) : 0;

    const camScale =
      sid === 'S06'
        ? lerp(0.94, 1.0, sub(u, 0, 0.45, easeOutCubic))
        : sid === 'S07'
          ? lerp(1.0, 1.06, sub(u, 0, 0.55, easeInOutCubic))
          : 1.06;

    // S06 亚基聚散进度：0 游离 -> 1 装配完成 -> 末段轻微张开示意解离
    const s06DissocProgress =
      sid === 'S06' ? clamp(1 - lsuU + dissocU * 0.42, 0, 1) : 0;
    const riboState =
      sid === 'S06' && s06DissocProgress > 0.04 ? 'dissociated' : 'assembled';

    const ports = getRibosomeCutawayPorts({
      width: riboW,
      height: riboH,
      variant: '70S',
      viewMode: 'cutaway',
      state: riboState,
      progress: s06DissocProgress,
      idlePhase: slowIdle,
    });

    const aX = riboCx + ports.siteA.x;
    const aY = riboCy + ports.siteA.y;
    const pX = riboCx + ports.siteP.x;
    const pY = riboCy + ports.siteP.y;
    const eX = riboCx + ports.siteE.x;
    const eY = riboCy + ports.siteE.y;
    const mrnaY = riboCy + (ports.mrnaEntry.y + ports.mrnaExit.y) * 0.5;

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(${riboCx}, ${riboCy}) scale(${px(camScale, 4)}) translate(${-riboCx}, ${-riboCy})`}
        >
          {/* 横向 mRNA 轨道 */}
          <g opacity={px(sid === 'S06' ? lerp(0.25, 1, ssuU) : 1)}>
            <Place x={riboCx} y={mrnaY + 12} scale={0.72}>
              <MrnaStrand
                state={mrnaU > 0.2 && sid === 'S07' ? 'highlighted' : 'idle'}
                progress={mrnaU}
                codons={['5\'', 'AUG', 'UUU', 'GCA', 'UGA', '3\'']}
                showDirection={true}
                showCodonGrid={false}
              />
            </Place>
          </g>

          {/* 居中大比例半剖核糖体 */}
          <g transform={`translate(${riboCx}, ${riboCy})`}>
            <RibosomeCutaway
              width={riboW}
              height={riboH}
              variant="70S"
              viewMode="cutaway"
              state={riboState}
              progress={s06DissocProgress}
              idlePhase={slowIdle}
              showLabels={true}
            />
          </g>

          {/* S06 聚散周期标注 */}
          {sid === 'S06' && (
            <g>
              <Callout45
                ax={riboCx - 170}
                ay={riboCy + 115}
                side="left"
                up={false}
                rise={40}
                run={86}
                label="小亚基先结合"
                color={C.teal}
                progress={ssuU}
              />
              <Callout45
                ax={riboCx + 190}
                ay={riboCy - 110}
                side="right"
                rise={40}
                run={86}
                label="大亚基随后装配"
                color={C.blue}
                progress={lsuU}
              />
              {dissocU > 0.05 && (
                <Callout45
                  ax={riboCx + 165}
                  ay={riboCy + 118}
                  side="right"
                  up={false}
                  rise={42}
                  run={86}
                  label="终止后解离"
                  color={C.red}
                  progress={dissocU}
                />
              )}
            </g>
          )}

          {/* S07 四个 RNA 结合位点总览 */}
          {sid === 'S07' && (
            <g>
              {/* mRNA 结合通道高亮线 */}
              <line
                x1={riboCx - 260}
                y1={mrnaY}
                x2={riboCx + 260}
                y2={mrnaY}
                stroke={C.yellow}
                strokeWidth={8}
                strokeLinecap="round"
                opacity={px(mrnaU * 0.55)}
              />
              <Callout45
                ax={riboCx - 190}
                ay={mrnaY + 12}
                side="left"
                up={false}
                rise={48}
                run={88}
                label="mRNA 结合位点"
                color={C.yellow}
                progress={mrnaU}
              />

              {/* 上方 A/P/E 三工位轮廓高亮圆 */}
              {[
                { x: eX, y: eY, label: 'E', col: C.teal },
                { x: pX, y: pY, label: 'P', col: C.yellow },
                { x: aX, y: aY, label: 'A', col: C.purple },
              ].map((s) => (
                <g key={s.label} opacity={px(trna3U)}>
                  <circle
                    cx={s.x}
                    cy={s.y}
                    r={44}
                    fill={rgba(s.col, 0.16)}
                    stroke={s.col}
                    strokeWidth={3}
                    strokeDasharray="7 5"
                  />
                </g>
              ))}
              <Callout45
                ax={aX + 36}
                ay={aY - 36}
                side="right"
                rise={52}
                run={92}
                label="3 个 tRNA 工位"
                color={C.purple}
                progress={trna3U}
              />
            </g>
          )}

          {/* S08 严格按口播顺序依次点亮 A -> P -> E 三工位与 tRNA */}
          {sid === 'S08' && (
            <g>
              {/* 1. A 位点：新氨酰 tRNA 缓慢入位 */}
              <g opacity={px(siteAU)}>
                <Place
                  x={aX}
                  y={lerp(aY - 96, aY - 12, siteAU)}
                  scale={0.27}
                >
                  <TrnaMolecule
                    state="aminoacyl"
                    progress={siteAU}
                    anticodon="AAA"
                    aminoAcidLabel="Phe"
                    aminoAcidColor={C.purple}
                  />
                </Place>
                <ImpactRipple
                  progress={siteAU}
                  x={aX}
                  y={aY}
                  radius={62}
                  color={C.purple}
                  secondaryColor={C.yellow}
                />
                <Callout45
                  ax={aX + 32}
                  ay={aY - 46}
                  side="right"
                  rise={58}
                  run={94}
                  label="A 位点·进新氨酰"
                  color={C.purple}
                  progress={siteAU}
                />
              </g>

              {/* 2. P 位点：延伸中肽酰 tRNA */}
              <g opacity={px(sitePU)}>
                <Place x={pX} y={pY - 14} scale={0.27}>
                  <TrnaMolecule
                    state="peptidyl"
                    progress={sitePU}
                    anticodon="UAC"
                    peptideCount={4}
                    aminoAcidColor={C.yellow}
                  />
                </Place>
                <ImpactRipple
                  progress={sitePU}
                  x={pX}
                  y={pY}
                  radius={64}
                  color={C.yellow}
                  secondaryColor={C.red}
                />
                <Callout45
                  ax={pX}
                  ay={pY - 102}
                  side="right"
                  rise={52}
                  run={110}
                  label="P 位点·挂延伸肽链"
                  color={C.blue}
                  progress={sitePU}
                />
              </g>

              {/* 3. E 位点：脱氨酰空 tRNA 缓慢退出 */}
              <g opacity={px(siteEU)}>
                <Place
                  x={lerp(eX, eX - 42, sub(u, 0.86, 1.0, easeOutCubic))}
                  y={lerp(eY - 12, eY - 68, sub(u, 0.86, 1.0, easeOutCubic))}
                  scale={0.27}
                >
                  <TrnaMolecule
                    state="deacylated"
                    progress={siteEU}
                    anticodon="GCA"
                  />
                </Place>
                <ImpactRipple
                  progress={siteEU}
                  x={eX}
                  y={eY}
                  radius={58}
                  color={C.teal}
                  secondaryColor={C.blue}
                />
                <Callout45
                  ax={eX - 34}
                  ay={eY - 36}
                  side="left"
                  rise={54}
                  run={92}
                  label="E 位点·送走空 tRNA"
                  color={C.teal}
                  progress={siteEU}
                />
              </g>
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S09: X 光剥层剖视（结合面无蛋白 + 表面球形域 + 内部伸展尾） ====================
  if (sid === 'S09') {
    const noproU = cueWindow(shot, u, 'nopro', 0.68, easeInOutCubic, 0.32);
    const globU = cueWindow(shot, u, 'glob', 0.62, easeOutCubic, 0.62);
    const tailU = cueWindow(shot, u, 'tail', 0.62, easeOutCubic, 0.82);

    const cx = 960;
    const cy = 468;

    return (
      <BauhausStage timeline={timeline}>
        <g>
          <XRayPeel
            progress={noproU}
            easing="linear"
            x={cx - 340}
            y={cy - 280}
            width={680}
            height={560}
            direction="right"
            scanColor={C.teal}
            outer={
              <g transform={`translate(${cx}, ${cy})`}>
                <RibosomeCutaway
                  width={620}
                  height={522}
                  variant="70S"
                  viewMode="iconic"
                  state="assembled"
                  idlePhase={slowIdle}
                />
              </g>
            }
            inner={
              <g transform={`translate(${cx}, ${cy})`}>
                <RibosomeCutaway
                  width={620}
                  height={522}
                  variant="70S"
                  viewMode="cutaway"
                  state="assembled"
                  idlePhase={slowIdle}
                />
                {/* 内部折叠 rRNA 骨架示意曲线 */}
                <path
                  d="M -115 -56 C -80 -108, 72 -112, 114 -52 C 138 2, 82 54, 0 42 C -82 54, -138 0, -115 -56 Z"
                  fill={rgba(C.yellow, 0.16)}
                  stroke={C.red}
                  strokeWidth={3}
                  strokeDasharray="8 6"
                />
              </g>
            }
          />

          {/* 表面球形蛋白域 + 伸展尾部 */}
          <g transform={`translate(${cx}, ${cy})`}>
            <SurfaceProteinOverlay globU={globU} tailU={tailU} />
          </g>

          <Callout45
            ax={cx}
            ay={cy - 18}
            side="left"
            rise={120}
            run={130}
            label="结合面无蛋白"
            color={C.red}
            progress={noproU}
          />
          <Callout45
            ax={cx + 178}
            ay={cy - 92}
            side="right"
            rise={48}
            run={88}
            label="表面球形域"
            color={C.purple}
            progress={globU}
          />
          <Callout45
            ax={cx + 106}
            ay={cy + 8}
            side="right"
            up={false}
            rise={54}
            run={118}
            label="伸展尾部入 rRNA"
            color={C.purple}
            progress={tailU}
          />
        </g>
      </BauhausStage>
    );
  }

  // ==================== S10: 左右功能分工对照（rRNA 核心 vs r 蛋白辅助） ====================
  if (sid === 'S10') {
    const enterU = sub(u, 0, 0.36, easeOutCubic);
    const rrnaU = cueWindow(shot, u, 'rrna', 0.66, easeOutCubic, 0.42);
    const rproU = cueWindow(shot, u, 'rpro', 0.66, easeOutCubic, 0.72);

    return (
      <BauhausStage timeline={timeline}>
        <g opacity={px(enterU)}>
          <line x1={960} y1={132} x2={960} y2={856} stroke={HAIRLINE} strokeWidth={1.2} />

          {/* 左栏：rRNA（主催化与结合） */}
          <g transform="translate(210, 170)" opacity={px(lerp(0.32, 1, rrnaU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.red} />
            <text x={20} y={26} fontFamily={FONT_MONO} fontSize={28} fontWeight={800} fill={C.red}>
              rRNA 核心
            </text>
            <text x={20} y={54} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
              起主要作用的结构与催化成分
            </text>

            {/* 抽象折叠 rRNA 几何主徽 */}
            <g transform="translate(310, 235)">
              <circle cx={0} cy={0} r={116} fill={rgba(C.red, 0.08)} stroke={C.red} strokeWidth={2} />
              <path
                d="M -68 -18 C -58 -72, 54 -76, 68 -16 C 82 44, -22 76, -54 38 C -72 18, -32 -28, 12 -18 C 46 -10, 38 36, -6 28"
                fill="none"
                stroke={C.red}
                strokeWidth={7}
                strokeLinecap="round"
              />
              <circle cx={6} cy={4} r={14} fill={C.yellow} stroke={C.ink} strokeWidth={2.5} />
            </g>

            {/* 3 条极简关键词条目 */}
            {[
              '肽酰转移酶催化活性',
              '提供 tRNA 与合成因子位点',
              '起始与延伸中结合 mRNA',
            ].map((item, idx) => (
              <g key={item} transform={`translate(0, ${410 + idx * 62})`}>
                <line x1={0} y1={0} x2={620} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                <circle cx={10} cy={32} r={4.5} fill={C.red} />
                <text x={28} y={39} fontFamily={FONT_CN} fontSize={22} fontWeight={800} fill={C.ink}>
                  {item}
                </text>
              </g>
            ))}
          </g>

          {/* 右栏：r 蛋白（辅助折叠与微调） */}
          <g transform="translate(1070, 170)" opacity={px(lerp(0.28, 1, rproU))}>
            <rect x={0} y={0} width={3} height={58} fill={C.purple} />
            <text x={20} y={26} fontFamily={FONT_CN} fontSize={28} fontWeight={800} fill={C.purple}>
              核糖体蛋白
            </text>
            <text x={20} y={54} fontFamily={FONT_CN} fontSize={18} fontWeight={700} fill={MUTED}>
              外围维稳与精细调节助手
            </text>

            {/* 表面球形域+伸展尾几何主徽 */}
            <g transform="translate(310, 235)">
              <circle
                cx={0}
                cy={0}
                r={116}
                fill={rgba(C.purple, 0.06)}
                stroke={C.purple}
                strokeWidth={2}
                strokeDasharray="6 6"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const gx = Math.cos(rad) * 96;
                const gy = Math.sin(rad) * 96;
                const tx = Math.cos(rad) * 44;
                const ty = Math.sin(rad) * 44;
                return (
                  <g key={deg}>
                    <line
                      x1={px(gx)}
                      y1={px(gy)}
                      x2={px(tx)}
                      y2={px(ty)}
                      stroke={C.purple}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={px(gx)}
                      cy={px(gy)}
                      r={18}
                      fill={tint(C.purple, 0.28)}
                      stroke={C.ink}
                      strokeWidth={LW.line}
                    />
                  </g>
                );
              })}
            </g>

            {[
              '辅助 rRNA 折叠三维结构',
              '合成中微调核糖体构象',
            ].map((item, idx) => (
              <g key={item} transform={`translate(0, ${410 + idx * 62})`}>
                <line x1={0} y1={0} x2={620} y2={0} stroke={HAIRLINE} strokeWidth={1} />
                <circle cx={10} cy={32} r={4.5} fill={C.purple} />
                <text x={28} y={39} fontFamily={FONT_CN} fontSize={22} fontWeight={800} fill={C.ink}>
                  {item}
                </text>
              </g>
            ))}
          </g>
        </g>
      </BauhausStage>
    );
  }

  // ==================== S11: 片尾定格（催化核心高亮 + 核酶定性 + 三行极简金句） ====================
  const coreU = cueWindow(shot, u, 'core', 0.68, easeOutCubic, 0.52);
  const ribozymeU = cueWindow(shot, u, 'ribozyme', 0.66, easeOutCubic, 0.82);
  const cx = 680;
  const cy = 468;

  return (
    <BauhausStage timeline={timeline}>
      <g>
        {/* 左侧半剖核糖体定格，外围退暗，中央 rRNA 核酶核心发光 */}
        <g transform={`translate(${cx}, ${cy})`}>
          <g opacity={px(lerp(0.95, 0.48, coreU))}>
            <RibosomeCutaway
              width={560}
              height={472}
              variant="70S"
              viewMode="cutaway"
              state="assembled"
              idlePhase={slowIdle}
            />
          </g>
          <SurfaceProteinOverlay globU={1} tailU={1} dim={lerp(0.7, 0.22, coreU)} />

          {/* 暖金与红催化核心光晕 */}
          <circle
            cx={0}
            cy={-16}
            r={px(lerp(24, 92, coreU))}
            fill={rgba(C.yellow, 0.32 * coreU)}
            stroke={C.red}
            strokeWidth={3.5}
            opacity={px(coreU)}
          />
          <circle
            cx={0}
            cy={-16}
            r={px(lerp(10, 44, ribozymeU))}
            fill={mix(C.red, C.yellow, 0.35)}
            stroke={C.ink}
            strokeWidth={LW.line}
            opacity={px(coreU)}
          />
          <text
            x={0}
            y={-9}
            textAnchor="middle"
            fontFamily={FONT_MONO}
            fontSize={18}
            fontWeight={800}
            fill={C.paper}
            opacity={px(ribozymeU)}
          >
            rRNA
          </text>
        </g>

        {/* 右侧极简三行收束金句（无框发丝线 + 2px 色条） */}
        <g transform="translate(1100, 290)">
          <rect x={0} y={0} width={3} height={330} fill={C.red} opacity={px(sub(u, 0.1, 0.5, easeOutCubic))} />
          {[
            { k: '无膜核糖核蛋白颗粒', sub: '25–30 nm · 70S / 80S 动态聚散', col: C.teal, p: sub(u, 0.12, 0.48, easeOutCubic) },
            { k: 'A · P · E 三大工位', sub: '进氨酰 · 挂肽链 · 退空 tRNA', col: C.blue, p: coreU },
            { k: '实质是核酶', sub: 'rRNA 直接承担核心催化', col: C.red, p: ribozymeU },
          ].map((row, idx) => (
            <g
              key={row.k}
              transform={`translate(28, ${idx * 120})`}
              opacity={px(row.p)}
            >
              <text
                x={0}
                y={34}
                fontFamily={FONT_CN}
                fontSize={36}
                fontWeight={800}
                fill={row.col}
              >
                {row.k}
              </text>
              <text
                x={0}
                y={68}
                fontFamily={FONT_CN}
                fontSize={20}
                fontWeight={600}
                fill={MUTED}
              >
                {row.sub}
              </text>
              {idx < 2 && (
                <line x1={0} y1={94} x2={540} y2={94} stroke={HAIRLINE} strokeWidth={1} />
              )}
            </g>
          ))}
        </g>
      </g>
    </BauhausStage>
  );
};
