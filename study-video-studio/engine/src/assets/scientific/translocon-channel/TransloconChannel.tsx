import React, { useId, useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { clamp, px } from '../../../lib/anim';
import {
  TRANSLOCON_CHANNEL_CONFIG,
  type TransloconChannelProps,
} from './transloconChannelConfig';
import { computeTransloconChannelGeometry } from './transloconChannelGeometry';

export const TransloconChannel: React.FC<TransloconChannelProps> = ({
  width = TRANSLOCON_CHANNEL_CONFIG.DEFAULT_WIDTH,
  height = TRANSLOCON_CHANNEL_CONFIG.DEFAULT_HEIGHT,
  state = 'closed',
  progress = 0,
  showLabels = true,
  showMembraneCollar = true,
  color = C.blue,
  opacity = 1,
}) => {
  const uid = useId();
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computeTransloconChannelGeometry({
        width,
        height,
        state,
        progress: safeP,
      }),
    [width, height, state, safeP]
  );

  const gradWallId = `sec61-wall-${uid}`;
  const gradPoreId = `sec61-pore-${uid}`;

  const baseFill =
    state === 'retro-translocating' ? mix(color, C.purple, 0.55) : color;
  const wallFill = hl > 0 ? mix(baseFill, C.yellow, hl * 0.42) : baseFill;
  const strokeW = hl > 0 ? LW.slab : LW.bold;
  const bHalf = TRANSLOCON_CHANNEL_CONFIG.BILAYER_HALF;

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Translocon Channel Sec61 (${state})`}
    >
      <defs>
        <linearGradient id={gradWallId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={tint(wallFill, 0.16)} />
          <stop offset="50%" stopColor={wallFill} />
          <stop offset="100%" stopColor={shade(wallFill, 0.18)} />
        </linearGradient>
        <linearGradient id={gradPoreId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(C.teal, 0.72)} />
          <stop offset="100%" stopColor={tint(C.yellow, 0.65)} />
        </linearGradient>
      </defs>

      {/* 嵌膜双分子层锚定领 */}
      {showMembraneCollar && (
        <g>
          {[geom.collarLeftX, geom.collarRightX].map((cx0, idx) => (
            <g key={`col-${idx}`}>
              <rect
                x={cx0}
                y={geom.cy - bHalf}
                width={geom.collarW}
                height={bHalf * 2}
                rx={18}
                fill={tint(C.paperDim, 0.45)}
                stroke={C.ink}
                strokeWidth={LW.line}
              />
              <line
                x1={cx0 + 14}
                y1={geom.cy - bHalf}
                x2={cx0 + geom.collarW - 14}
                y2={geom.cy - bHalf}
                stroke={C.blue}
                strokeWidth={LW.heavy}
                strokeLinecap="round"
              />
              <line
                x1={cx0 + 14}
                y1={geom.cy + bHalf}
                x2={cx0 + geom.collarW - 14}
                y2={geom.cy + bHalf}
                stroke={C.teal}
                strokeWidth={LW.heavy}
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      )}

      {/* 中央穿膜孔道内腔背板 */}
      <rect
        x={px(geom.cx - geom.poreHalf - 8)}
        y={px(geom.cy - geom.wallH * 0.5 + 14)}
        width={px(geom.poreHalf * 2 + 16)}
        height={px(geom.wallH - 28)}
        rx={12}
        fill={state === 'closed' ? C.paperDim : `url(#${gradPoreId})`}
        stroke={state === 'retro-translocating' ? C.red : C.ink}
        strokeWidth={LW.thin}
        strokeDasharray={state === 'closed' ? '6 6' : undefined}
      />

      {/* 方向性转运指示箭头（open 向下入 ER 腔 / retro-translocating 向上退回胞质） */}
      {geom.directionSign !== 0 && (
        <g>
          {[-68, 0, 68].map((dy0, idx) => {
            const cyChevron = geom.cy + dy0 + geom.flowOffset * geom.directionSign * 0.25;
            const s = geom.directionSign;
            const chColor = state === 'retro-translocating' ? C.red : C.teal;
            return (
              <path
                key={`ch-${idx}`}
                d={`M ${px(geom.cx - 24)} ${px(cyChevron - 12 * s)} L ${px(geom.cx)} ${px(cyChevron + 14 * s)} L ${px(geom.cx + 24)} ${px(cyChevron - 12 * s)}`}
                fill="none"
                stroke={chColor}
                strokeWidth={LW.bold}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      )}

      {/* 左/右跨膜 α-螺旋通道壁 */}
      {[geom.leftWallX, geom.rightWallX].map((wx, idx) => {
        const wy = geom.cy - geom.wallH * 0.5;
        return (
          <g key={`wall-${idx}`}>
            <rect
              x={px(wx + LIGHT.dx)}
              y={px(wy + LIGHT.dy)}
              width={geom.wallW}
              height={geom.wallH}
              rx={32}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            {hl > 0 && (
              <rect
                x={px(wx)}
                y={px(wy)}
                width={geom.wallW}
                height={geom.wallH}
                rx={32}
                fill="none"
                stroke={rgba(C.yellow, TRANSLOCON_CHANNEL_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
                strokeWidth={LW.chain * 1.8}
              />
            )}
            <rect
              x={px(wx)}
              y={px(wy)}
              width={geom.wallW}
              height={geom.wallH}
              rx={32}
              fill={`url(#${gradWallId})`}
              stroke={state === 'retro-translocating' ? C.red : C.ink}
              strokeWidth={strokeW}
            />
            {/* 跨膜螺旋条纹 */}
            {[-72, 0, 72].map((bandY, bIdx) => (
              <line
                key={`band-${bIdx}`}
                x1={px(wx + 20)}
                y1={px(geom.cy + bandY - 12)}
                x2={px(wx + geom.wallW - 20)}
                y2={px(geom.cy + bandY + 12)}
                stroke={rgba(C.white, GLOSS.alpha)}
                strokeWidth={LW.bold}
                strokeLinecap="round"
              />
            ))}
          </g>
        );
      })}

      {/* 疏水孔塞（Plug） */}
      <g
        transform={`translate(${px(geom.plugCenter.x)}, ${px(geom.plugCenter.y)}) rotate(${px(geom.plugAngleDeg)})`}
      >
        <polygon
          points="-26,-16 26,-16 18,24 -18,24"
          fill={C.yellow}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />
        {state === 'closed' && (
          <line
            x1={-22}
            y1={-34}
            x2={22}
            y2={-34}
            stroke={C.red}
            strokeWidth={LW.bold}
            strokeLinecap="round"
          />
        )}
      </g>

      {/* 状态与对象标注 */}
      {showLabels && (
        <g>
          <rect
            x={geom.cx - 88}
            y={geom.cy - geom.wallH * 0.5 - 66}
            width={176}
            height={42}
            rx={10}
            fill={C.ink}
          />
          <text
            x={geom.cx}
            y={geom.cy - geom.wallH * 0.5 - 38}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_EN}
            fontSize={24}
            fontWeight={800}
          >
            Sec61
          </text>
          <text
            x={geom.cx}
            y={geom.cy + geom.wallH * 0.5 + 88}
            textAnchor="middle"
            fill={C.ink}
            fontFamily={FONT_MONO}
            fontSize={20}
            fontWeight={700}
          >
            {state === 'retro-translocating' ? 'ERAD Retro-Channel' : `Translocon · ${state}`}
          </text>
        </g>
      )}
    </svg>
  );
};
