import React, { useMemo } from "react";
import { C } from "../../../theme";
import { mix, shade, tint } from "../../../lib/color";
import {
  plasmidDefaults,
  resolvePlasmidMorph,
  type PlasmidProps,
} from "./PlasmidConfig";
import { buildPlasmidGeometry } from "./plasmidGeometry";

export type { PlasmidProps } from "./PlasmidConfig";

export const Plasmid: React.FC<PlasmidProps> = ({
  width = plasmidDefaults.width,
  height = plasmidDefaults.height,
  state = plasmidDefaults.state,
  progress = plasmidDefaults.progress,
  draw = plasmidDefaults.draw,
  spin = plasmidDefaults.spin,
  color = plasmidDefaults.color,
  opacity = plasmidDefaults.opacity,
}) => {
  const morph = useMemo(
    () => resolvePlasmidMorph(state, progress, draw, spin),
    [state, progress, draw, spin],
  );
  const geometry = useMemo(
    () => buildPlasmidGeometry({ width, height, morph }),
    [width, height, morph],
  );

  const backboneColor = color;
  const secondBackboneColor = mix(color, C.teal, 0.42);
  const edgeColor = shade(color, 0.34);
  const highlightColor = mix(color, C.purple, 0.72);
  const highlightWidth = 18;
  const backboneWidth = 8;

  const renderSegments = (segments: typeof geometry.backSegments) =>
    segments.map((segment, segmentIndex) => {
      const strandColor = segment.strand === "a" ? backboneColor : secondBackboneColor;
      return (
        <g key={`${segment.strand}-${segmentIndex}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={segment.path} stroke={edgeColor} strokeWidth={12} />
          <path d={segment.path} stroke={strandColor} strokeWidth={backboneWidth} />
          {morph.emphasis > 0 && (
            <path
              d={segment.path}
              stroke={highlightColor}
              strokeWidth={highlightWidth}
              opacity={0.78 * morph.emphasis}
            />
          )}
        </g>
      );
    });

  const renderRungs = (rungs: typeof geometry.backRungs) =>
    rungs.map((rung, rungIndex) => (
      <path
        key={rungIndex}
        d={rung.path}
        fill="none"
        stroke={tint(color, 0.24)}
        strokeWidth={4}
        strokeLinecap="round"
        opacity={0.9}
      />
    ));

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Closed circular double-stranded plasmid DNA"
    >
      <g transform={geometry.transform} opacity={opacity}>
        {renderRungs(geometry.backRungs)}
        {renderSegments(geometry.backSegments)}
        {renderSegments(geometry.frontSegments)}
        {renderRungs(geometry.frontRungs)}
       </g>
    </svg>
  );
};
