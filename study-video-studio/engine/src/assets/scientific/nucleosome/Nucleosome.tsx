import React, { useMemo } from "react";
import { C } from "../../../theme";
import { mix, shade, tint, rgba } from "../../../lib/color";
import {
  nucleosomeDefaults, resolveNucleosomeMorph, type NucleosomeProps,
} from "./NucleosomeConfig";
import { buildNucleosomeGeometry } from "./nucleosomeGeometry";

export type { NucleosomeProps } from "./NucleosomeConfig";

export const Nucleosome: React.FC<NucleosomeProps> = ({
  width = nucleosomeDefaults.width,
  height = nucleosomeDefaults.height,
  state = nucleosomeDefaults.state,
  progress = nucleosomeDefaults.progress,
  draw = nucleosomeDefaults.draw,
  spin = nucleosomeDefaults.spin,
  color = nucleosomeDefaults.color,
  basePairCount = nucleosomeDefaults.basePairCount,
  opacity = nucleosomeDefaults.opacity,
}) => {
  const morph = useMemo(
    () => resolveNucleosomeMorph(state, progress, draw, spin),
    [state, progress, draw, spin],
  );
  const geometry = useMemo(
    () => buildNucleosomeGeometry({ width, height, basePairCount, morph }),
    [width, height, basePairCount, morph],
  );

  // 高亮不是「换个颜色」，是「提亮 + 加粗 + 外环」三者一起，静态帧也能看出来。
  const emphasis = Math.max(morph.dnaEmphasis, morph.coreEmphasis);
  const dnaSecondary = mix(color, C.teal, 0.42);
  const dnaPrimary = emphasis > 0.02 ? mix(color, C.yellow, emphasis * 0.55) : color;
  const dnaWidth = 8 + morph.dnaEmphasis * 5;
  const coreWidth = 4 + morph.coreEmphasis * 3;
  const coreFill = mix(tint(C.yellow, 0.08), C.white, morph.coreEmphasis * 0.35);
  const coreStroke = shade(C.yellow, 0.28);
  const showCaps = state === "unwinding" || state === "separating" || morph.reveal < 0.999;

  const renderStrands = (paths: string[], stroke: string, keyPrefix: string) =>
    paths.map((d, index) => (
      <path key={`${keyPrefix}-${index}`} d={d} stroke={stroke} strokeWidth={dnaWidth} />
    ));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}
      role="img" aria-label="Nucleosome: DNA wrapped around a histone core">
      <ellipse cx={geometry.centerX} cy={geometry.centerY + geometry.coreRy * 1.12}
        rx={geometry.coreRx * 1.3} ry={geometry.coreRy * 0.2}
        fill={rgba(C.ink, 0.1)} opacity={opacity} />

      {/* 背面 DNA：被核心挡住的一段 */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
        {renderStrands(geometry.backStrandsA, dnaSecondary, "ba")}
        {renderStrands(geometry.backStrandsB, dnaPrimary, "bb")}
      </g>

      {/* 组蛋白八聚体：八个瓣 + 中心 */}
      <g opacity={opacity}>
        {emphasis > 0.02 && (
          <ellipse cx={geometry.centerX} cy={geometry.centerY}
            rx={geometry.coreRx * 1.22} ry={geometry.coreRy * 1.24}
            fill="none" stroke={C.yellow} strokeWidth={3 + emphasis * 3}
            opacity={0.35 + emphasis * 0.45} />
        )}
        {geometry.coreLobes.map((lobe, lobeIndex) => (
          <ellipse key={lobeIndex} cx={lobe.cx} cy={lobe.cy} rx={lobe.rx} ry={lobe.ry}
            transform={`rotate(${lobe.angle} ${lobe.cx} ${lobe.cy})`}
            fill={lobeIndex % 2 === 0 ? coreFill : mix(coreFill, C.yellow, 0.3)}
            stroke={coreStroke} strokeWidth={coreWidth} />
        ))}
        <ellipse cx={geometry.centerX} cy={geometry.centerY}
          rx={geometry.coreRx * 0.53} ry={geometry.coreRy * 0.55}
          fill={mix(coreFill, C.white, 0.18)} stroke={coreStroke} strokeWidth={coreWidth} />
      </g>

      {/* 碱基对横档：链分离后横档变长变密，细线 + 去点，避免糊成齿轮 */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
        {geometry.rungs.map((rung, rungIndex) => (
          <g key={rungIndex}>
            <line x1={rung.x1} y1={rung.y1} x2={rung.x2} y2={rung.y2}
              stroke={C.ink} strokeWidth={morph.strandSeparation > 1 ? 2.5 : 4} />
            {morph.strandSeparation < 1 && rung.bonds.map((bond, bondIndex) => (
              <circle key={bondIndex} cx={bond.x} cy={bond.y} r={2} fill={C.white} />
            ))}
          </g>
        ))}
      </g>

      {/* 正面 DNA */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
        {renderStrands(geometry.frontStrandsA, dnaSecondary, "fa")}
        {renderStrands(geometry.frontStrandsB, dnaPrimary, "fb")}
      </g>

      {/* 链端帽：解旋/分离/绘制中让「断了」变成「到头了」 */}
      {showCaps && (
        <g opacity={opacity}>
          {geometry.endpointsA.map((point, index) => (
            <circle key={`ca-${index}`} cx={point.x} cy={point.y} r={dnaWidth * 0.58}
              fill={dnaSecondary} stroke={C.ink} strokeWidth={1.5} />
          ))}
          {geometry.endpointsB.map((point, index) => (
            <circle key={`cb-${index}`} cx={point.x} cy={point.y} r={dnaWidth * 0.58}
              fill={dnaPrimary} stroke={C.ink} strokeWidth={1.5} />
          ))}
        </g>
      )}
    </svg>
  );
};
