import React from 'react';
import {C, FONT_CN, LW, OP} from '../../../theme';
import {clamp} from '../../../lib/anim';
import {rgba, tint} from '../../../lib/color';
import {buildPlasmid, plasmidShadowColor} from './plasmidGeometry';
import {PLASMID_DEFAULTS, resolvePlasmidMorph, type PlasmidSpec} from './plasmidConfig';

/**
 * BIO-PLASMID-001 · PlasmidCircular
 *
 *   <PlasmidCircular size={480} mode="molecular" state="idle" />
 *   <PlasmidCircular size={480} mode="functional" functionalSites={sites} />
 *
 * 同样不读 useCurrentFrame：形态只由 state + progress + spin + draw 决定。
 *
 * 两种模式的区别只在于「环上画什么」：
 *   molecular  —— 双轨 + 螺旋连接线，回答"它是一条闭合的双链 DNA"；
 *   functional —— 双轨 + 嵌进环里的功能位点色弧 + 标签，回答"它的哪一段是 ARS/CEN/TEL"。
 * 两者共用同一条中心线和同一套曲率变形，所以同一角度的位点在两种模式下位置完全一致。
 */

export type PlasmidCircularProps = Partial<PlasmidSpec> & {
  className?: string;
  style?: React.CSSProperties;
};

const num = (v: number): string => String(Math.round(v * 100) / 100);

export const PlasmidCircular: React.FC<PlasmidCircularProps> = ({
  className,
  style,
  ...overrides
}) => {
  const spec: PlasmidSpec = {...PLASMID_DEFAULTS, ...overrides};
  const scene = buildPlasmid(spec);
  const morph = resolvePlasmidMorph(spec.state, spec.progress);

  const shadowColor = plasmidShadowColor(spec.color);
  const fillColor = rgba(spec.color, 0.18);
  const glossColor = tint(spec.color, 0.72);

  const inner = (
    <>
      {/* 投影：整体往右下偏，压在所有结构之下 */}
      {spec.shadow &&
        scene.shadowPaths.map((d, i) => (
          <path
            key={`sh-${i}`}
            d={d}
            fill="none"
            stroke={shadowColor}
            strokeWidth={spec.trackWidth + 5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.16}
          />
        ))}

      {/* 带状填充：只在环完整闭合时出现，缺口时不填，避免把断口糊住 */}
      {scene.fillPath && <path d={scene.fillPath} fill={fillColor} stroke="none" fillRule="evenodd" />}

      {/* 双轨主体 */}
      {scene.outerPaths.map((d, i) => (
        <path
          key={`o-${i}`}
          d={d}
          fill="none"
          stroke={spec.color}
          strokeWidth={spec.trackWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {scene.innerPaths.map((d, i) => (
        <path
          key={`i-${i}`}
          d={d}
          fill="none"
          stroke={spec.color}
          strokeWidth={spec.trackWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* 连接线：双轨之间的横档，暗示这是两条链而不是一根粗管 */}
      {spec.mode === 'molecular' &&
        scene.connections.map((c) => (
          <line
            key={c.key}
            x1={num(c.x1)}
            y1={num(c.y1)}
            x2={num(c.x2)}
            y2={num(c.y2)}
            stroke={spec.color}
            strokeWidth={Math.max(2, spec.trackWidth * 0.3)}
            strokeLinecap="round"
            opacity={spec.connectionOpacity}
          />
        ))}

      {/* 功能位点：直接替换掉那一段 DNA 的颜色，而不是贴在环外面 */}
      {scene.sites.map((s) =>
        s.missing ? null : (
          <g key={`site-${s.site.id}`}>
            <path
              d={s.path}
              fill="none"
              stroke={s.site.color}
              strokeWidth={spec.trackGap + spec.trackWidth}
              strokeLinecap="round"
              strokeOpacity={1}
            />
            {/* 位点两端各加一枚小圆头，读作"这一段序列"而不是"涂了一段色" */}
            <path
              d={s.path}
              fill="none"
              stroke={rgba(s.site.color, 0.0)}
              strokeWidth={0}
            />
          </g>
        ),
      )}

      {/* 局部高亮：套在位点外面的亮圈 */}
      {morph.highlight > 0.001 &&
        scene.highlightPaths.map((d, i) => (
          <path
            key={`hl-${i}`}
            d={d}
            fill="none"
            stroke={spec.highlightColor}
            strokeWidth={LW.thin}
            strokeLinecap="round"
            opacity={0.85 * morph.highlight}
          />
        ))}

      {/* 左上高光 + 右下内阴影：让环有纸面厚度，但仍然平铺不夸张透视 */}
      {spec.depth3d &&
        scene.glossPaths.map((d, i) => (
          <path
            key={`gl-${i}`}
            d={d}
            fill="none"
            stroke={glossColor}
            strokeWidth={LW.thin}
            strokeLinecap="round"
            opacity={0.55}
          />
        ))}
      {spec.depth3d &&
        scene.innerShadowPaths.map((d, i) => (
          <path
            key={`is-${i}`}
            d={d}
            fill="none"
            stroke={shadowColor}
            strokeWidth={LW.line}
            strokeLinecap="round"
            opacity={0.2}
          />
        ))}

      {/* 标签与引出线：始终和环上的位点对齐 */}
      {spec.showLabels &&
        scene.sites.map((s) => {
          if (s.missing) {
            return (
              <g key={`lb-${s.site.id}`}>
                <text
                  x={num(s.labelAt.x)}
                  y={num(s.labelAt.y)}
                  textAnchor={s.anchor}
                  dominantBaseline={s.baseline}
                  fontFamily={FONT_CN}
                  fontSize={24}
                  fill={C.ink}
                  opacity={OP.faint}
                  style={{letterSpacing: '0.04em'}}
                >
                  {s.site.label}
                </text>
              </g>
            );
          }
          const ox = s.leaderAt.x - s.labelAt.x;
          const oy = s.leaderAt.y - s.labelAt.y;
          const len = Math.hypot(ox, oy) || 1;
          const ux = ox / len;
          const uy = oy / len;
          const textAt = {x: s.labelAt.x - ux * 8, y: s.labelAt.y - uy * 8};
          return (
            <g key={`lb-${s.site.id}`}>
              <line
                x1={num(s.leaderAt.x - ux * 16)}
                y1={num(s.leaderAt.y - uy * 16)}
                x2={num(s.leaderAt.x)}
                y2={num(s.leaderAt.y)}
                stroke={s.site.color}
                strokeWidth={LW.thin}
                strokeLinecap="round"
                opacity={0.75}
              />
              <circle cx={num(s.leaderAt.x)} cy={num(s.leaderAt.y)} r={3} fill={s.site.color} />
              <text
                x={num(textAt.x)}
                y={num(textAt.y)}
                textAnchor={s.anchor}
                dominantBaseline={s.baseline}
                fontFamily={FONT_CN}
                fontSize={26}
                fontWeight={600}
                fill={s.site.color}
                style={{letterSpacing: '0.02em'}}
              >
                {s.site.label}
              </text>
            </g>
          );
        })}
    </>
  );

  const one = (key: string, tx: number, ty: number, sc: number, op: number) => (
    <g key={key} transform={`translate(${num(tx)} ${num(ty)}) scale(${num(sc)})`} opacity={op}>
      <g transform={`translate(${num(scene.transform.tx)} ${num(scene.transform.ty)}) scale(${num(scene.transform.scale)})`}>
        {inner}
      </g>
    </g>
  );

  const dup = spec.state === 'duplicated' && morph.duplicate > 0.001;
  const gap = spec.duplicateGap;
  const eachScale = dup ? 1 / (1 + gap * 2) : 1;
  const spread = spec.size * 0.5 * gap * 0.9 * clamp(morph.duplicate);

  return (
    <svg
      className={className}
      width={spec.size}
      height={spec.size}
      viewBox={`${num(-spec.size / 2)} ${num(-spec.size / 2)} ${num(spec.size)} ${num(spec.size)}`}
      style={{overflow: 'visible', display: 'block', ...style}}
      role="img"
      aria-label={`环状质粒 ${spec.mode === 'molecular' ? '分子形态' : '功能图谱'}`}
    >
      <g opacity={spec.opacity}>
        {/* spin 是整体绕中心的视觉旋转：缺口、位点、标签一起转，
            不参与几何计算，所以不会让"角度定义"和"看到的位置"脱节 */}
        <g transform={`rotate(${num(spec.spin)})`}>
          {dup ? (
            <>
              {one('p-left', -spread, 0, eachScale, 1 - 0.15 * morph.duplicate)}
              {one('p-right', spread, 0, eachScale, 0.4 + 0.6 * morph.duplicate)}
            </>
          ) : (
            one('p-main', 0, 0, 1, 1)
          )}
        </g>
      </g>
    </svg>
  );
};

/** 供外部布局用 */
export const PLASMID_INTRINSIC = {size: PLASMID_DEFAULTS.size, radius: PLASMID_DEFAULTS.size / 2};
