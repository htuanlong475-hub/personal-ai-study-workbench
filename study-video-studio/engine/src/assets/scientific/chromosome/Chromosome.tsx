import React, { useMemo } from "react";
import { C } from "../../../theme";
import { mix, shade, tint } from "../../../lib/color";
import {
  chromosomeDefaults,
  resolveChromosomeMorph,
  type ChromosomeProps,
} from "./ChromosomeConfig";
import { buildChromosomeGeometry } from "./chromosomeGeometry";

export type { ChromosomeProps } from "./ChromosomeConfig";

export const Chromosome: React.FC<ChromosomeProps> = ({
  width = chromosomeDefaults.width,
  height = chromosomeDefaults.height,
  state = chromosomeDefaults.state,
  progress = chromosomeDefaults.progress,
  draw = chromosomeDefaults.draw,
  spin = chromosomeDefaults.spin,
  color = chromosomeDefaults.color,
  basePairCount = chromosomeDefaults.basePairCount,
  opacity = chromosomeDefaults.opacity,
}) => {
  const morph = useMemo(
    () => resolveChromosomeMorph(state, progress, draw, spin),
    [state, progress, draw, spin],
  );
  const geometry = useMemo(
    () => buildChromosomeGeometry({ width, height, basePairCount, morph }),
    [width, height, basePairCount, morph],
  );

  const mainColor = color;
  const secondaryColor = mix(color, C.teal, 0.38);
  const edgeColor = shade(color, 0.3);
  const highlightColor = tint(color, 0.34);
  const mainStrokeWidth = 12;
  const edgeStrokeWidth = 4;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Replicated metaphase chromosome"
    >
      <g transform={geometry.transform} opacity={opacity}>
        {geometry.chromatidPaths.map((chromatid, pathIndex) => {
          const strandColor = chromatid.sister === "left" ? secondaryColor : mainColor;
          return (
            <g key={pathIndex} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={chromatid.d} stroke={edgeColor} strokeWidth={mainStrokeWidth + edgeStrokeWidth} />
              {/* 高亮：外发光画在主线之下，露出的一圈黄边静态帧也能分辨 */}
              {morph.emphasis > 0.02 && (
                <path
                  d={chromatid.d}
                  stroke={C.yellow}
                  strokeWidth={mainStrokeWidth + 14}
                  opacity={morph.emphasis * 0.5}
                />
              )}
              <path d={chromatid.d} stroke={strandColor} strokeWidth={mainStrokeWidth} />
              <path
                d={chromatid.d}
                stroke={highlightColor}
                strokeWidth={4}
                opacity={morph.emphasis * 0.8}
              />
            </g>
          );
        })}

        {geometry.telomeres.map((telomere, telomereIndex) => (
          <ellipse
            key={telomereIndex}
            cx={telomere.cx}
            cy={telomere.cy}
            rx={telomere.rx}
            ry={telomere.ry}
            fill={C.purple}
            stroke={shade(C.purple, 0.35)}
            strokeWidth={2}
          />
        ))}

        {geometry.centromeres.map((centromere, centromereIndex) => (
          <g key={`centromere-${centromereIndex}`}>
            <ellipse
              cx={centromere.cx}
              cy={centromere.cy}
              rx={centromere.rx}
              ry={centromere.ry}
              fill={mix(C.yellow, C.paper, 0.08)}
              stroke={shade(C.yellow, 0.32)}
              strokeWidth={6}
            />
            <ellipse
              cx={centromere.cx}
              cy={centromere.cy}
              rx={centromere.rx * 0.42}
              ry={centromere.ry * 0.48}
              fill={C.yellow}
              stroke={C.ink}
              strokeWidth={2}
            />
          </g>
        ))}
      </g>
    </svg>
  );
};
