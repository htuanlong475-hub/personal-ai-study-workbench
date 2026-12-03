import React, { useMemo } from 'react';
import { C, FONT_EN, FONT_MONO, LIGHT, LW } from '../../../theme';
import { mix, rgba, tint } from '../../../lib/color';
import { clamp, easeOutQuad, lerp, px } from '../../../lib/anim';
import { ngon, pointsToPath } from '../../../lib/geometry';
import {
  POLYPEPTIDE_CHAIN_CONFIG,
  type PolypeptideChainProps,
} from './polypeptideChainConfig';
import { computePolypeptideChainGeometry } from './polypeptideChainGeometry';

export const PolypeptideChain: React.FC<PolypeptideChainProps> = ({
  width = POLYPEPTIDE_CHAIN_CONFIG.DEFAULT_WIDTH,
  height = POLYPEPTIDE_CHAIN_CONFIG.DEFAULT_HEIGHT,
  state = 'growing',
  progress = 0,
  length = 6,
  hasFMet = true,
  showTermini = true,
  orientation = 'vertical',
  opacity = 1,
  sequencePattern,
  staggerReveal,
  highlightBondIndex,
  segmentRanges,
  cleaveAtIndex,
  conformation = 'linear',
  attachmentSites,
}) => {
  const safeP = clamp(progress, 0, 1);
  const hl = state === 'highlighted' ? safeP : 0;

  const geom = useMemo(
    () =>
      computePolypeptideChainGeometry({
        width,
        height,
        state,
        progress: safeP,
        length,
        hasFMet,
        orientation,
        conformation,
        cleaveAtIndex,
      }),
    [width, height, state, safeP, length, hasFMet, orientation, conformation, cleaveAtIndex]
  );

  const cyclePalette = [C.yellow, C.blue, C.purple, C.teal];

  return (
    <svg
      width={width}
      height={height}
      viewBox={geom.viewBox}
      opacity={clamp(opacity, 0, 1)}
      role="img"
      aria-label={`Polypeptide Chain (${state})`}
    >
      {/* 错折叠警报外框提示 */}
      {conformation === 'misfolded' && geom.backbonePath && (
        <path
          d={geom.backbonePath}
          fill="none"
          stroke={rgba(C.red, 0.28)}
          strokeWidth={LW.chain * 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="14 10"
        />
      )}

      {/* 高亮外发光 */}
      {hl > 0 && geom.backbonePath && (
        <path
          d={geom.backbonePath}
          fill="none"
          stroke={rgba(C.yellow, POLYPEPTIDE_CHAIN_CONFIG.HIGHLIGHT_GLOW_OPACITY * hl)}
          strokeWidth={LW.chain * 3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 肽键骨架线 */}
      {geom.backboneSegments.length > 0 && (
        <g>
          {staggerReveal !== undefined ? (
            geom.beads.slice(0, -1).map((b, idx) => {
              if (state === 'cleaved' && geom.effectiveCleaveIndex === idx) return null;
              const next = geom.beads[idx + 1];
              const segStart = (idx + 0.5) / Math.max(1, geom.beads.length);
              const segSpan = 0.8 / Math.max(1, geom.beads.length);
              const segK = easeOutQuad(clamp((staggerReveal - segStart) / segSpan, 0, 1));
              if (segK <= 0.01) return null;
              const x2 = lerp(b.cx, next.cx, segK);
              const y2 = lerp(b.cy, next.cy, segK);
              const isNewBond = highlightBondIndex === idx;
              return (
                <g key={`seg-${idx}`}>
                  <line
                    x1={px(b.cx)}
                    y1={px(b.cy)}
                    x2={px(x2)}
                    y2={px(y2)}
                    stroke={isNewBond ? C.red : C.ink}
                    strokeWidth={isNewBond ? LW.slab + 2 : LW.slab}
                    strokeLinecap="round"
                  />
                </g>
              );
            })
          ) : (
            <>
              {geom.backboneSegments.map((segPath, sIdx) => (
                <g key={`bb-${sIdx}`}>
                  <path
                    d={segPath}
                    transform={`translate(${LIGHT.dx * 0.7}, ${LIGHT.dy * 0.7})`}
                    fill="none"
                    stroke={rgba(C.ink, LIGHT.alpha)}
                    strokeWidth={LW.slab}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={segPath}
                    fill="none"
                    stroke={C.ink}
                    strokeWidth={LW.slab}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ))}
              {highlightBondIndex !== undefined &&
                highlightBondIndex >= 0 &&
                highlightBondIndex < geom.beads.length - 1 &&
                !(state === 'cleaved' && geom.effectiveCleaveIndex === highlightBondIndex) &&
                (() => {
                  const b1 = geom.beads[highlightBondIndex];
                  const b2 = geom.beads[highlightBondIndex + 1];
                  const mx = (b1.cx + b2.cx) * 0.5;
                  const my = (b1.cy + b2.cy) * 0.5;
                  return (
                    <g>
                      <line
                        x1={px(b1.cx)}
                        y1={px(b1.cy)}
                        x2={px(b2.cx)}
                        y2={px(b2.cy)}
                        stroke={C.red}
                        strokeWidth={LW.slab + 2}
                        strokeLinecap="round"
                      />
                      <circle
                        cx={px(mx)}
                        cy={px(my)}
                        r={px(b1.r * 0.56)}
                        fill={C.paper}
                        stroke={C.red}
                        strokeWidth={LW.bold}
                      />
                    </g>
                  );
                })()}
            </>
          )}
        </g>
      )}

      {/* v03 蛋白水解切除位点记号 / cleaved 切断标线 */}
      {geom.cleavePos && (
        <g>
          {orientation === 'vertical' ? (
            <line
              x1={px(geom.cleavePos.x - 54 * geom.fitScale)}
              y1={px(geom.cleavePos.y)}
              x2={px(geom.cleavePos.x + 54 * geom.fitScale)}
              y2={px(geom.cleavePos.y)}
              stroke={C.red}
              strokeWidth={state === 'cleaved' ? LW.heavy : LW.bold}
              strokeDasharray={state === 'cleaved' ? '12 7' : '6 6'}
              strokeLinecap="round"
            />
          ) : (
            <line
              x1={px(geom.cleavePos.x)}
              y1={px(geom.cleavePos.y - 54 * geom.fitScale)}
              x2={px(geom.cleavePos.x)}
              y2={px(geom.cleavePos.y + 54 * geom.fitScale)}
              stroke={C.red}
              strokeWidth={state === 'cleaved' ? LW.heavy : LW.bold}
              strokeDasharray={state === 'cleaved' ? '12 7' : '6 6'}
              strokeLinecap="round"
            />
          )}
          {state === 'cleaved' && (
            <circle
              cx={px(geom.cleavePos.x)}
              cy={px(geom.cleavePos.y)}
              r={10 * geom.fitScale}
              fill={C.paper}
              stroke={C.red}
              strokeWidth={LW.line}
            />
          )}
        </g>
      )}

      {/* 氨基酸残基珠 */}
      {geom.beads.map((bead) => {
        const patternItem =
          sequencePattern && sequencePattern.length > 0
            ? sequencePattern[bead.index % sequencePattern.length]
            : undefined;
        const segRange = segmentRanges?.find(
          (r) => bead.index >= r.from && bead.index <= r.to
        );
        const attachSite = attachmentSites?.find((s) => s.index === bead.index);

        const rawFill = patternItem
          ? patternItem.color
          : segRange
          ? segRange.color
          : bead.isFMet
          ? C.teal
          : cyclePalette[(bead.index - (hasFMet ? 1 : 0) + 4) % cyclePalette.length];
        const fill = hl > 0 ? mix(rawFill, C.yellow, hl * 0.45) : rawFill;
        const isDark = fill === C.blue || fill === C.purple || fill === C.teal || fill === C.red;
        const shape = patternItem ? patternItem.shape : 'circle';

        const staggerK =
          staggerReveal !== undefined
            ? easeOutQuad(
                clamp(
                  (staggerReveal - bead.index / Math.max(1, geom.beads.length)) /
                    (0.85 / Math.max(1, geom.beads.length)),
                  0,
                  1
                )
              )
            : 1;
        if (staggerK <= 0.01) return null;

        const rEff = bead.r * lerp(0.45, 1, staggerK);
        const triPath =
          shape === 'triangle'
            ? pointsToPath(ngon(bead.cx, bead.cy, rEff * 1.16, 3, -Math.PI / 2), true)
            : '';
        const diaPath =
          shape === 'diamond'
            ? pointsToPath(ngon(bead.cx, bead.cy, rEff * 1.18, 4, 0), true)
            : '';

        const dockDirX = orientation === 'vertical' ? 1 : 0;
        const dockDirY = orientation === 'vertical' ? 0 : -1;
        const dockDist = rEff + 34 * geom.fitScale;
        const dockX = bead.cx + dockDirX * dockDist;
        const dockY = bead.cy + dockDirY * dockDist;
        const dockColor =
          attachSite?.color ?? (attachSite?.residue === 'Asn' ? C.teal : C.purple);

        return (
          <g key={`res-${bead.index}`} opacity={staggerK}>
            {/* v03 糖链等共价修饰残基挂接桩（Asn / Ser / Thr） */}
            {attachSite && (
              <g>
                <line
                  x1={px(bead.cx + dockDirX * rEff)}
                  y1={px(bead.cy + dockDirY * rEff)}
                  x2={px(dockX)}
                  y2={px(dockY)}
                  stroke={C.ink}
                  strokeWidth={LW.bold}
                  strokeLinecap="round"
                />
                {attachSite.residue === 'Asn' ? (
                  <rect
                    x={px(dockX - 16 * geom.fitScale)}
                    y={px(dockY - 16 * geom.fitScale)}
                    width={px(32 * geom.fitScale)}
                    height={px(32 * geom.fitScale)}
                    rx={4}
                    fill={attachSite.occupied ? dockColor : C.paper}
                    stroke={dockColor}
                    strokeWidth={LW.line}
                  />
                ) : (
                  <polygon
                    points={`${px(dockX)},${px(dockY - 18 * geom.fitScale)} ${px(dockX + 18 * geom.fitScale)},${px(dockY)} ${px(dockX)},${px(dockY + 18 * geom.fitScale)} ${px(dockX - 18 * geom.fitScale)},${px(dockY)}`}
                    fill={attachSite.occupied ? dockColor : C.paper}
                    stroke={dockColor}
                    strokeWidth={LW.line}
                  />
                )}
                {attachSite.occupied && (
                  <g>
                    <line
                      x1={px(dockX)}
                      y1={px(dockY)}
                      x2={px(dockX + dockDirX * 30 * geom.fitScale)}
                      y2={px(dockY + dockDirY * 30 * geom.fitScale)}
                      stroke={C.ink}
                      strokeWidth={LW.line}
                    />
                    <circle
                      cx={px(dockX + dockDirX * 36 * geom.fitScale)}
                      cy={px(dockY + dockDirY * 36 * geom.fitScale)}
                      r={10 * geom.fitScale}
                      fill={C.yellow}
                      stroke={C.ink}
                      strokeWidth={LW.thin}
                    />
                  </g>
                )}
                <text
                  x={px(dockX + (orientation === 'vertical' ? 28 * geom.fitScale : 0))}
                  y={px(dockY + (orientation === 'vertical' ? 7 * geom.fitScale : -24 * geom.fitScale))}
                  textAnchor={orientation === 'vertical' ? 'start' : 'middle'}
                  fill={C.ink}
                  fontFamily={FONT_MONO}
                  fontSize={Math.max(13, Math.round(18 * geom.fitScale))}
                  fontWeight={800}
                >
                  {attachSite.residue}
                </text>
              </g>
            )}

            {/* v03 N-end 规则首位残基或信号肽区段外框 */}
            {segRange?.kind === 'n-end' && (
              <circle
                cx={bead.cx}
                cy={bead.cy}
                r={rEff + 10}
                fill="none"
                stroke={C.red}
                strokeWidth={LW.bold}
                strokeDasharray="8 5"
              />
            )}

            {bead.isCTerm && state === 'growing' && !patternItem && !segRange && (
              <circle
                cx={bead.cx}
                cy={bead.cy}
                r={rEff + 10}
                fill="none"
                stroke={rgba(C.yellow, 0.75)}
                strokeWidth={LW.bold}
                strokeDasharray="8 6"
              />
            )}

            {shape === 'triangle' ? (
              <>
                <path
                  d={triPath}
                  transform={`translate(${LIGHT.dx * 0.6}, ${LIGHT.dy * 0.6})`}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <path
                  d={triPath}
                  fill={fill}
                  stroke={C.ink}
                  strokeWidth={hl > 0 ? LW.heavy : LW.bold}
                  strokeLinejoin="round"
                />
              </>
            ) : shape === 'square' ? (
              <>
                <rect
                  x={px(bead.cx - rEff * 0.92 + LIGHT.dx * 0.6)}
                  y={px(bead.cy - rEff * 0.92 + LIGHT.dy * 0.6)}
                  width={px(rEff * 1.84)}
                  height={px(rEff * 1.84)}
                  rx={4}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <rect
                  x={px(bead.cx - rEff * 0.92)}
                  y={px(bead.cy - rEff * 0.92)}
                  width={px(rEff * 1.84)}
                  height={px(rEff * 1.84)}
                  rx={4}
                  fill={fill}
                  stroke={C.ink}
                  strokeWidth={hl > 0 ? LW.heavy : LW.bold}
                />
              </>
            ) : shape === 'diamond' ? (
              <>
                <path
                  d={diaPath}
                  transform={`translate(${LIGHT.dx * 0.6}, ${LIGHT.dy * 0.6})`}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <path
                  d={diaPath}
                  fill={fill}
                  stroke={C.ink}
                  strokeWidth={hl > 0 ? LW.heavy : LW.bold}
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <>
                <circle
                  cx={bead.cx + LIGHT.dx * 0.6}
                  cy={bead.cy + LIGHT.dy * 0.6}
                  r={rEff}
                  fill={rgba(C.ink, LIGHT.alpha)}
                />
                <circle
                  cx={bead.cx}
                  cy={bead.cy}
                  r={rEff}
                  fill={fill}
                  stroke={segRange?.kind === 'signal' ? C.yellow : C.ink}
                  strokeWidth={hl > 0 ? LW.heavy : LW.bold}
                />
                <circle
                  cx={bead.cx - rEff * 0.32}
                  cy={bead.cy - rEff * 0.32}
                  r={rEff * 0.22}
                  fill={tint(fill, 0.55)}
                />
              </>
            )}

            {bead.isFMet && !patternItem && !segRange && (
              <text
                x={bead.cx}
                y={bead.cy + 6}
                textAnchor="middle"
                fill={isDark ? C.white : C.ink}
                fontFamily={FONT_EN}
                fontSize={Math.max(12, Math.round(bead.r * 0.56))}
                fontWeight={800}
              >
                fMet
              </text>
            )}
          </g>
        );
      })}

      {/* v03 segmentRanges 分段标牌（每个带 label 的区间渲染一次） */}
      {segmentRanges?.map((seg, sIdx) => {
        if (!seg.label) return null;
        const matched = geom.beads.filter((b) => b.index >= seg.from && b.index <= seg.to);
        if (matched.length === 0) return null;
        const mid = matched[Math.floor(matched.length / 2)];
        const pillW = Math.max(54, seg.label.length * 16 + 18);
        const pillX = orientation === 'vertical' ? mid.cx - mid.r - pillW - 18 : mid.cx - pillW * 0.5;
        const pillY = orientation === 'vertical' ? mid.cy - 15 : mid.cy + mid.r + 18;
        return (
          <g key={`seg-lbl-${sIdx}`}>
            <rect
              x={px(pillX)}
              y={px(pillY)}
              width={px(pillW)}
              height={30}
              rx={7}
              fill={seg.color}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
            <text
              x={px(pillX + pillW * 0.5)}
              y={px(pillY + 21)}
              textAnchor="middle"
              fill={seg.color === C.yellow || seg.color === C.white || seg.color === C.paper ? C.ink : C.white}
              fontFamily={FONT_MONO}
              fontSize={16}
              fontWeight={800}
            >
              {seg.label}
            </text>
          </g>
        );
      })}

      {/* 释放态断裂虚线弧 */}
      {state === 'released' && (
        <path
          d={geom.releaseArcPath}
          fill="none"
          stroke={C.red}
          strokeWidth={LW.bold}
          strokeDasharray="10 6"
          strokeLinecap="round"
        />
      )}

      {/* N 端 / C 端徽章 */}
      {showTermini && (
        <g>
          <rect
            x={geom.nTermPos.x - 24}
            y={geom.nTermPos.y - 20}
            width={48}
            height={40}
            rx={8}
            fill={C.ink}
          />
          <text
            x={geom.nTermPos.x}
            y={geom.nTermPos.y + 8}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_MONO}
            fontSize={22}
            fontWeight={800}
          >
            N
          </text>

          <rect
            x={geom.cTermPos.x - 24}
            y={geom.cTermPos.y - 20}
            width={48}
            height={40}
            rx={8}
            fill={state === 'released' ? C.red : C.ink}
          />
          <text
            x={geom.cTermPos.x}
            y={geom.cTermPos.y + 8}
            textAnchor="middle"
            fill={C.paper}
            fontFamily={FONT_MONO}
            fontSize={22}
            fontWeight={800}
          >
            C
          </text>
        </g>
      )}
    </svg>
  );
};
