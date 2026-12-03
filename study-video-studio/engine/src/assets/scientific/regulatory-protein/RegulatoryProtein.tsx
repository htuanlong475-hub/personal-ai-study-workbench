import React, { useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { desaturate, luminance, mix, rgba, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import { REG_PROTEIN_CONFIG, type RegulatoryProteinProps } from './regulatoryProteinConfig';
import { computeRegulatoryProteinGeometry } from './regulatoryProteinGeometry';

export const RegulatoryProtein: React.FC<RegulatoryProteinProps> = ({
  width = REG_PROTEIN_CONFIG.DEFAULT_WIDTH,
  height = REG_PROTEIN_CONFIG.DEFAULT_HEIGHT,
  state = 'idle',
  progress = 0,
  spin = 0,
  color,
  opacity = 1,
  role = 'writer',
  label,
  subLabel,
  tailTag,
  signalPatch = false,
  signalPatchColor,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;
  const geom = useMemo(
    () => computeRegulatoryProteinGeometry({ width, height, state, progress: safeP, role }),
    [width, height, state, safeP, role]
  );

  const defaultRoleFill =
    role === 'writer'
      ? C.teal
      : role === 'eraser'
      ? C.red
      : role === 'activator'
      ? C.yellow
      : role === 'repressor'
      ? C.purple
      : role === 'factor'
      ? C.blue
      : role === 'release-factor'
      ? C.red
      : C.white;

  const roleFill = color ?? defaultRoleFill;
  const stateFill =
    state === 'released'
      ? desaturate(tint(roleFill, 0.22), 0.35 * Math.max(0.35, safeP))
      : state === 'misfolded'
      ? desaturate(mix(roleFill, C.red, 0.32 * geom.misfoldK), 0.28 * geom.misfoldK)
      : roleFill;

  const fill = hl > 0 ? mix(stateFill, C.yellow, hl * 0.5) : stateFill;
  const sw = hl > 0 ? LW.slab : state === 'bound' ? LW.heavy : LW.bold;
  const textFill = luminance(fill) > 0.45 ? C.ink : C.white;
  const rotDeg = spin * 360;
  const hasSignalPatch = Boolean(signalPatch);
  const patchTint = signalPatchColor ?? C.yellow;
  const patchLabel = typeof signalPatch === 'string' && signalPatch.trim().length > 0 ? signalPatch : '';

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={label ? `Regulatory Protein ${label}` : 'Regulatory Protein Module'}
    >
      <g transform={rotDeg !== 0 ? `rotate(${px(rotDeg)}, ${px(geom.cx)}, ${px(geom.cy)})` : undefined}>
        {/* 阴影 */}
        <path
          d={geom.outlinePath}
          transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />

        {/* 高亮外发光 */}
        {hl > 0 && (
          <path
            d={geom.outlinePath}
            fill="none"
            stroke={rgba(C.yellow, REG_PROTEIN_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
            strokeWidth={LW.chain * 2}
            strokeLinejoin="round"
          />
        )}

        {/* 错折叠警报外框 */}
        {state === 'misfolded' && (
          <path
            d={geom.outlinePath}
            fill="none"
            stroke={rgba(C.red, 0.65)}
            strokeWidth={LW.chain}
            strokeDasharray="16 10"
            strokeLinejoin="round"
          />
        )}

        {/* 主体 */}
        <path
          d={geom.outlinePath}
          fill={fill}
          stroke={state === 'misfolded' ? C.red : C.ink}
          strokeWidth={sw}
          strokeLinejoin="round"
          strokeDasharray={state === 'released' ? '14 8' : undefined}
        />

        {/* 错折叠结构裂缝 */}
        {state === 'misfolded' && geom.crackPath && (
          <g>
            <path
              d={geom.crackPath}
              fill="none"
              stroke={C.ink}
              strokeWidth={LW.bold}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx={geom.cx + geom.hw * 0.44}
              cy={geom.cy - geom.hh * 0.35}
              r={12}
              fill={C.yellow}
              stroke={C.red}
              strokeWidth={LW.line}
            />
          </g>
        )}

        {/* reader 顶部特征色条（v01 兼容） */}
        {role === 'reader' && state !== 'misfolded' && (
          <rect
            x={geom.cx - geom.hw + 8}
            y={geom.cy - geom.hh + 8}
            width={geom.hw * 2 - 16}
            height={24}
            fill={C.teal}
          />
        )}

        {/* factor / release-factor 顶部几何识别条 */}
        {(role === 'factor' || role === 'release-factor') && state !== 'misfolded' && (
          <rect
            x={geom.cx - geom.hw + 12}
            y={geom.cy - geom.hh + 10}
            width={geom.hw * 2 - 24}
            height={18}
            rx={4}
            fill={role === 'release-factor' ? C.yellow : tint(fill, 0.45)}
          />
        )}

        {/* v03 三维残基信号斑块高亮（如溶酶体酶 M6P 识别信号斑） */}
        {hasSignalPatch && (
          <g>
            <circle
              cx={geom.signalPatchCenter.x}
              cy={geom.signalPatchCenter.y}
              r={42}
              fill={rgba(patchTint, 0.28)}
              stroke={C.red}
              strokeWidth={LW.line}
              strokeDasharray="8 5"
            />
            <circle
              cx={geom.signalPatchCenter.x - 14}
              cy={geom.signalPatchCenter.y + 8}
              r={14}
              fill={patchTint}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
            <circle
              cx={geom.signalPatchCenter.x + 12}
              cy={geom.signalPatchCenter.y - 10}
              r={14}
              fill={patchTint}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
            <circle
              cx={geom.signalPatchCenter.x + 14}
              cy={geom.signalPatchCenter.y + 14}
              r={12}
              fill={C.red}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
            {patchLabel && (
              <g>
                <rect
                  x={geom.signalPatchCenter.x + 28}
                  y={geom.signalPatchCenter.y - 46}
                  width={Math.max(76, patchLabel.length * 16 + 20)}
                  height={30}
                  rx={6}
                  fill={C.ink}
                />
                <text
                  x={geom.signalPatchCenter.x + 28 + Math.max(76, patchLabel.length * 16 + 20) * 0.5}
                  y={geom.signalPatchCenter.y - 25}
                  textAnchor="middle"
                  fill={C.yellow}
                  fontFamily={FONT_MONO}
                  fontSize={18}
                  fontWeight={800}
                >
                  {patchLabel}
                </text>
              </g>
            )}
          </g>
        )}

        {/* bound 结合态底部锁定指示条 */}
        {state === 'bound' && (
          <line
            x1={geom.cx - geom.hw * 0.72}
            y1={role === 'release-factor' ? geom.cy + geom.hh + 68 : geom.boundBarY}
            x2={geom.cx + geom.hw * 0.72}
            y2={role === 'release-factor' ? geom.cy + geom.hh + 68 : geom.boundBarY}
            stroke={C.yellow}
            strokeWidth={LW.heavy}
            strokeLinecap="round"
          />
        )}

        {/* v03 C 端四肽标牌（KDEL / HDEL 等） */}
        {tailTag && (
          <g>
            <line
              x1={geom.tailTagAnchor.x}
              y1={geom.tailTagAnchor.y}
              x2={geom.tailTagAnchor.x + 36}
              y2={geom.tailTagAnchor.y + 42}
              stroke={C.ink}
              strokeWidth={LW.bold}
              strokeLinecap="round"
            />
            <rect
              x={geom.tailTagAnchor.x + 14 + LIGHT.dx * 0.5}
              y={geom.tailTagAnchor.y + 34 + LIGHT.dy * 0.5}
              width={Math.max(96, tailTag.length * 20 + 24)}
              height={42}
              rx={10}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            <rect
              x={geom.tailTagAnchor.x + 14}
              y={geom.tailTagAnchor.y + 34}
              width={Math.max(96, tailTag.length * 20 + 24)}
              height={42}
              rx={10}
              fill={C.yellow}
              stroke={C.ink}
              strokeWidth={LW.bold}
            />
            <text
              x={geom.tailTagAnchor.x + 14 + Math.max(96, tailTag.length * 20 + 24) * 0.5}
              y={geom.tailTagAnchor.y + 63}
              textAnchor="middle"
              fill={C.ink}
              fontFamily={FONT_MONO}
              fontSize={24}
              fontWeight={800}
            >
              {tailTag}
            </text>
          </g>
        )}

        {/* v02 自定义短标签槽（IF1/IF2/IF3, EF-Tu/EF-G, RF1/RF2） */}
        {label && (
          <text
            x={geom.cx}
            y={subLabel ? geom.cy - 6 : geom.cy + 6}
            textAnchor="middle"
            fill={textFill}
            fontFamily={FONT_EN}
            fontSize={44}
            fontWeight={800}
          >
            {label}
          </text>
        )}
        {subLabel && (
          <text
            x={geom.cx}
            y={geom.cy + 34}
            textAnchor="middle"
            fill={textFill}
            fontFamily={FONT_MONO}
            fontSize={24}
            fontWeight={700}
            opacity={0.9}
          >
            {subLabel}
          </text>
        )}
      </g>
    </svg>
  );
};
