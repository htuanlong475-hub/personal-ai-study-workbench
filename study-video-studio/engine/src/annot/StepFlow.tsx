import React from 'react';
import { clamp, px } from '../lib/anim';
import { useStageTheme } from '../stage/ThemeTokenContext';

/**
 * 步骤流程（去盒化编辑排版）：
 * 横向排布步骤，以大号等宽序号 + 顶部 2px 强调线 + 细线指引箭头替代厚重填充方块。
 */
export type StepItem = { title: string; desc?: string; color?: string };

export type StepFlowProps = {
  progress: number;
  steps: StepItem[];
  width?: number;
  height?: number;
  labelSize?: number;
};

export const StepFlow: React.FC<StepFlowProps> = ({
  progress,
  steps,
  width = 640,
  height = 360,
  labelSize = 18,
}) => {
  const theme = useStageTheme();
  const p = clamp(progress);
  const n = Math.max(1, steps.length);
  const padX = width * 0.06;
  const usable = width - padX * 2;
  const slot = usable / n;
  const ruleW = Math.min(slot * 0.68, 128);
  const topY = height * 0.26;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      {steps.map((s, i) => {
        const start = (i / n) * 0.72;
        const appear = clamp((p - start) / 0.24);
        const arrowT = clamp((p - start - 0.18) / 0.16);
        if (appear <= 0) return null;

        const cx = padX + slot * i + slot / 2;
        const color = s.color ?? theme.accent;
        const nextCx = padX + slot * (i + 1) + slot / 2;
        const lineStartX = cx + ruleW / 2 + 10;
        const lineEndX = nextCx - ruleW / 2 - 10;
        const curEndX = lineStartX + (lineEndX - lineStartX) * arrowT;

        return (
          <g key={`${s.title}-${i}`} opacity={appear}>
            {/* 顶部 2px 语义强调线 */}
            <line
              x1={px(cx - ruleW / 2)}
              y1={px(topY)}
              x2={px(cx - ruleW / 2 + ruleW * appear)}
              y2={px(topY)}
              stroke={color}
              strokeWidth={2.5}
              strokeLinecap="butt"
            />
            <line
              x1={px(cx - ruleW / 2)}
              y1={px(topY + 42)}
              x2={px(cx + ruleW / 2)}
              y2={px(topY + 42)}
              stroke={theme.hairline}
              strokeWidth={1}
            />

            {/* 大号等宽序号（无方块壳） */}
            <text
              x={px(cx)}
              y={px(topY + 32)}
              textAnchor="middle"
              fontFamily={theme.fontMono}
              fontSize={28}
              fontWeight={800}
              fill={color}
            >
              {String(i + 1).padStart(2, '0')}
            </text>

            {/* 标题 + 说明 */}
            {appear > 0.35 && (
              <g opacity={clamp((appear - 0.35) / 0.65)}>
                <text
                  x={px(cx)}
                  y={px(topY + 42 + labelSize * 1.65)}
                  textAnchor="middle"
                  fontFamily={theme.fontBody}
                  fontSize={labelSize}
                  fontWeight={700}
                  fill={theme.ink}
                >
                  {s.title}
                </text>
                {s.desc && (
                  <text
                    x={px(cx)}
                    y={px(topY + 42 + labelSize * 3.05)}
                    textAnchor="middle"
                    fontFamily={theme.fontBody}
                    fontSize={labelSize * 0.84}
                    fill={theme.muted}
                  >
                    {s.desc}
                  </text>
                )}
              </g>
            )}

            {/* 细线指引箭头 */}
            {i < n - 1 && arrowT > 0 && lineEndX > lineStartX && (
              <g opacity={arrowT * 0.72}>
                <line
                  x1={px(lineStartX)}
                  y1={px(topY + 20)}
                  x2={px(curEndX)}
                  y2={px(topY + 20)}
                  stroke={theme.muted}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                <polygon
                  points={`${px(curEndX)} ${px(topY + 20)} ${px(curEndX - 6)} ${px(
                    topY + 16,
                  )} ${px(curEndX - 6)} ${px(topY + 24)}`}
                  fill={theme.muted}
                />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
};
