import React from 'react';
import { clamp, easeOutCubic, px } from '../../lib/anim';
import { PSYCH_C, PSYCH_FONT } from './theme';

export interface StatBarItem {
  label: string;
  sublabel?: string;
  value: number;
  error?: number;
  color: string;
}

export interface GroupStatPlotProps {
  width?: number;
  height?: number;
  title?: string;
  unit?: string;
  yMax?: number;
  chanceLine?: { value: number; label: string };
  significance?: { fromIndex: number; toIndex: number; label: string };
  items: StatBarItem[];
  progress?: number;
}

/**
 * Nature / Booktabs 风格无框分组统计柱状图：
 * - 零外框圆角盒：1.5px 顶底 Booktabs 规则线 + 清晰等宽数字 + 精致显著性括号
 */
export const GroupStatPlot: React.FC<GroupStatPlotProps> = ({
  width = 760,
  height = 460,
  title,
  unit = '%',
  yMax = 100,
  chanceLine,
  significance,
  items,
  progress = 1,
}) => {
  const p = easeOutCubic(clamp(progress, 0, 1));
  const pad = { left: 68, right: 28, top: title ? 92 : 60, bottom: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const mapY = (v: number) => pad.top + (1 - clamp(v / yMax, 0, 1)) * plotH;
  const colW = plotW / Math.max(1, items.length);
  const barW = Math.min(86, colW * 0.44);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width: '100%', height: '100%' }}>
      {title ? (
        <g>
          <text x={12} y={30} fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.serif} fontSize={19} fontWeight={800}>
            {title}
          </text>
          <line x1={12} y1={44} x2={width - 12} y2={44} stroke={PSYCH_C.ink} strokeOpacity={0.78} strokeWidth={1.5} />
        </g>
      ) : (
        <line x1={pad.left} y1={pad.top} x2={pad.left + plotW} y2={pad.top} stroke={PSYCH_C.ink} strokeOpacity={0.65} strokeWidth={1.2} />
      )}

      {/* 极细水平参考刻度 */}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const val = Math.round(yMax * t);
        const y = mapY(val);
        const isEdge = i === 0 || i === 4;
        return (
          <g key={i}>
            {!isEdge ? (
              <line x1={pad.left} y1={px(y)} x2={pad.left + plotW} y2={px(y)} stroke={PSYCH_C.hairline} strokeWidth={1} />
            ) : null}
            {i === 4 ? (
              <line x1={pad.left} y1={px(y)} x2={pad.left + plotW} y2={px(y)} stroke={PSYCH_C.ink} strokeOpacity={0.22} strokeWidth={1} />
            ) : null}
            <text
              x={pad.left - 12}
              y={px(y + 4)}
              textAnchor="end"
              fill={PSYCH_C.muted}
              fontFamily={PSYCH_FONT.mono}
              fontSize={12.5}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {val}
              {unit}
            </text>
          </g>
        );
      })}

      {/* 随机猜测基线（深赭石色保证暖纸高对比 >= 4.5:1） */}
      {chanceLine ? (
        <g>
          <line
            x1={pad.left}
            y1={px(mapY(chanceLine.value))}
            x2={pad.left + plotW}
            y2={px(mapY(chanceLine.value))}
            stroke="#8F5108"
            strokeWidth={1.8}
            strokeDasharray="6 5"
          />
          <text
            x={pad.left + plotW - 4}
            y={px(mapY(chanceLine.value) - 8)}
            textAnchor="end"
            fill="#8F5108"
            stroke={PSYCH_C.bg}
            strokeWidth={4}
            paintOrder="stroke"
            fontFamily={PSYCH_FONT.cn}
            fontSize={13}
            fontWeight={700}
          >
            {chanceLine.label}
          </text>
        </g>
      ) : null}

      {/* 柱体 + 精细误差棒 + 表格等宽数值 */}
      {items.map((it, idx) => {
        const cx = pad.left + colW * (idx + 0.5);
        const curV = it.value * p;
        const topY = mapY(curV);
        const h = pad.top + plotH - topY;
        return (
          <g key={idx}>
            <rect
              x={px(cx - barW / 2)}
              y={px(topY)}
              width={px(barW)}
              height={px(Math.max(2, h))}
              rx={2}
              fill={it.color}
              fillOpacity={0.9}
            />
            {it.error && p > 0.7 ? (
              <g stroke={PSYCH_C.ink} strokeWidth={1.6}>
                <line x1={px(cx)} y1={px(mapY(it.value + it.error))} x2={px(cx)} y2={px(mapY(Math.max(0, it.value - it.error)))} />
                <line x1={px(cx - 8)} y1={px(mapY(it.value + it.error))} x2={px(cx + 8)} y2={px(mapY(it.value + it.error))} />
                <line x1={px(cx - 8)} y1={px(mapY(Math.max(0, it.value - it.error)))} x2={px(cx + 8)} y2={px(mapY(Math.max(0, it.value - it.error)))} />
              </g>
            ) : null}
            <text
              x={px(cx)}
              y={px(it.error ? Math.min(topY, mapY(it.value + it.error)) - 11 : topY - 10)}
              textAnchor="middle"
              fill={it.color}
              fontFamily={PSYCH_FONT.mono}
              fontSize={18}
              fontWeight={800}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {Math.round(curV)}
              {unit}
            </text>
            <text x={px(cx)} y={pad.top + plotH + 26} textAnchor="middle" fill={PSYCH_C.ink} fontFamily={PSYCH_FONT.cn} fontSize={15.5} fontWeight={700}>
              {it.label}
            </text>
            {it.sublabel ? (
              <text x={px(cx)} y={pad.top + plotH + 47} textAnchor="middle" fill={PSYCH_C.muted} fontFamily={PSYCH_FONT.cn} fontSize={12.5}>
                {it.sublabel}
              </text>
            ) : null}
          </g>
        );
      })}

      {/* 显著性括号 */}
      {significance && p > 0.75 ? (() => {
        const x1 = pad.left + colW * (significance.fromIndex + 0.5);
        const x2 = pad.left + colW * (significance.toIndex + 0.5);
        const by = pad.top - 10;
        return (
          <g opacity={clamp((p - 0.75) / 0.25, 0, 1)}>
            <path d={`M ${px(x1)} ${by + 12} L ${px(x1)} ${by} L ${px(x2)} ${by} L ${px(x2)} ${by + 12}`} fill="none" stroke={PSYCH_C.ink} strokeWidth={1.4} />
            <text
              x={px((x1 + x2) / 2)}
              y={by - 7}
              textAnchor="middle"
              fill={PSYCH_C.ink}
              fontFamily={PSYCH_FONT.mono}
              fontSize={13}
              fontWeight={700}
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {significance.label}
            </text>
          </g>
        );
      })() : null}

      {/* Booktabs 底部粗实基准线 */}
      <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke={PSYCH_C.ink} strokeOpacity={0.85} strokeWidth={1.5} />
    </svg>
  );
};
