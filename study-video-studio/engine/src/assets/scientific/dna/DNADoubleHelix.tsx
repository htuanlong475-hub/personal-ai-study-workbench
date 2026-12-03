import React from 'react';
import {buildDNA} from './dnaGeometry';
import {DNA_DEFAULTS, type DNASpec} from './dnaConfig';

/**
 * BIO-DNA-001 · DNA_DoubleHelix
 *
 * 用法（只传你想改的参数，其余走默认值）：
 *   <DNADoubleHelix width={600} height={720} turns={2.5} state="idle" />
 *
 * 铁律：本组件内部不调用 useCurrentFrame，也不读任何全局时间。
 * 所有形态由 state + progress + spin + draw 四个参数决定，
 * 因此同一组参数在任意帧、任意渲染器里都得到逐像素相同的结果。
 *
 * 刻意不做 useMemo：buildDNA 是几十微秒级的纯计算，
 * 在 Remotion 的逐帧渲染里缓存反而会引入「同一帧不同结果」的风险。
 */

export type DNADoubleHelixProps = Partial<DNASpec> & {
  className?: string;
  style?: React.CSSProperties;
};

const num = (v: number): string => String(Math.round(v * 100) / 100);

export const DNADoubleHelix: React.FC<DNADoubleHelixProps> = ({
  className,
  style,
  ...overrides
}) => {
  const spec: DNASpec = {...DNA_DEFAULTS, ...overrides};
  const scene = buildDNA(spec);

  const vbW = spec.width;
  const vbH = spec.height;

  return (
    <svg
      className={className}
      width={vbW}
      height={vbH}
      viewBox={`${num(-vbW / 2)} ${num(-vbH / 2)} ${num(vbW)} ${num(vbH)}`}
      style={{overflow: 'visible', display: 'block', ...style}}
      role="img"
      aria-label={`DNA 双螺旋 ${spec.turns} 圈 ${spec.basePairCount} 个碱基对`}
    >
      <g opacity={spec.opacity}>
        {/* 投影层：永远压在所有结构之下，光从左上来 */}
        {scene.shadows.map((u) => (
          <path
            key={u.key}
            d={u.d}
            fill="none"
            stroke={u.color}
            strokeWidth={u.width}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={u.opacity}
          />
        ))}

        {/* 主结构：已按深度 z 升序排好，背面先画、正面后画 */}
        {scene.units.map((u) => {
          if (u.kind === 'basepair') {
            return (
              <line
                key={u.key}
                x1={num(u.x1)}
                y1={num(u.y1)}
                x2={num(u.x2)}
                y2={num(u.y2)}
                stroke={u.color}
                strokeWidth={u.width}
                strokeLinecap="round"
                opacity={u.opacity}
                data-bp={u.index}
              />
            );
          }
          return (
            <path
              key={u.key}
              d={u.d}
              fill="none"
              stroke={u.color}
              strokeWidth={u.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={u.opacity}
            />
          );
        })}
      </g>
    </svg>
  );
};

/** 供外部布局用的固有尺寸 */
export const DNA_INTRINSIC = {width: DNA_DEFAULTS.width, height: DNA_DEFAULTS.height};
