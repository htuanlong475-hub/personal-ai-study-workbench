import React from 'react';
import { C, FONT_CN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { ER_CONTINUUM_DEFAULTS, type ErContinuumProps } from './erContinuumConfig';
import { buildErContinuumGeometry } from './erContinuumGeometry';

export const ErContinuum: React.FC<ErContinuumProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const viewMode = props.viewMode ?? ER_CONTINUUM_DEFAULTS.viewMode;
  const state = props.state ?? ER_CONTINUUM_DEFAULTS.state;
  const showLabels = props.showLabels ?? ER_CONTINUUM_DEFAULTS.showLabels;
  const standalone = props.standalone ?? ER_CONTINUUM_DEFAULTS.standalone;
  const width = props.width ?? ER_CONTINUUM_DEFAULTS.width;
  const height = props.height ?? ER_CONTINUUM_DEFAULTS.height;

  const geo = buildErContinuumGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  const rerGradId = `${uid}-rer`;
  const lumenGradId = `${uid}-lumen`;

  const rerBase = state === 'stressed' ? mix(C.blue, C.red, geo.stressLevel * 0.45) : C.blue;
  const serBase = mix(C.blue, C.teal, 0.58);
  const rerDim = state === 'ser-active' ? 0.55 : 1;
  const serDim = state === 'rer-active' ? 0.52 : 1;

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        <linearGradient id={rerGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(rerBase, 0.36)} />
          <stop offset="55%" stopColor={tint(rerBase, 0.14)} />
          <stop offset="100%" stopColor={shade(rerBase, 0.16)} />
        </linearGradient>
        <radialGradient id={lumenGradId} cx="38%" cy="32%" r="74%">
          <stop offset="0%" stopColor={tint(rerBase, 0.78)} />
          <stop offset="100%" stopColor={tint(rerBase, 0.46)} />
        </radialGradient>
      </defs>

      {/* Left nuclear interior & double nuclear envelope origin */}
      <g>
        <path d={geo.nuclearFillPath} fill={tint(C.purple, 0.56)} />
        <path
          d={geo.nuclearOuterArc}
          fill="none"
          stroke={C.ink}
          strokeWidth={LW.heavy}
          strokeLinecap="round"
        />
        <path
          d={geo.nuclearOuterArc}
          fill="none"
          stroke={tint(C.purple, 0.35)}
          strokeWidth={LW.line}
          strokeLinecap="round"
        />
        <path
          d={geo.nuclearInnerArc}
          fill="none"
          stroke={C.ink}
          strokeWidth={LW.line}
          strokeLinecap="round"
        />
        {/* Nuclear pore notches on nuclear envelope */}
        <rect x={-194} y={-58} width={16} height={8} rx={3} fill={C.paper} stroke={C.ink} strokeWidth={1.8} />
        <rect x={-194} y={50} width={16} height={8} rx={3} fill={C.paper} stroke={C.ink} strokeWidth={1.8} />
      </g>

      {/* Smooth ER (sER) tubular lattice on the right */}
      <g opacity={serDim}>
        {/* Shadow pass */}
        <g transform={`translate(${LIGHT.dx * 0.7}, ${LIGHT.dy * 0.7})`}>
          {geo.serTubulePaths.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={rgba(C.ink, LIGHT.alpha)}
              strokeWidth={18}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
        {/* Outer ink contour */}
        {geo.serTubulePaths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={C.ink}
            strokeWidth={18}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {/* Tubular membrane body */}
        {geo.serTubulePaths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke={state === 'ser-active' ? tint(serBase, 0.25) : serBase}
            strokeWidth={11.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {/* Cutaway inner tubular lumen highlight */}
        {isCutaway &&
          geo.serTubulePaths.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={tint(serBase, 0.68)}
              strokeWidth={4.8}
              strokeLinecap="round"
            />
          ))}

        {/* Budding ERES vesicle at sER tip */}
        <g>
          {geo.budCenter.neckOpen > 0.15 && (
            <line
              x1={178}
              y1={4}
              x2={geo.budCenter.x}
              y2={geo.budCenter.y}
              stroke={C.ink}
              strokeWidth={10 * geo.budCenter.neckOpen + 3}
              strokeLinecap="round"
            />
          )}
          <circle
            cx={geo.budCenter.x}
            cy={geo.budCenter.y}
            r={geo.budCenter.r}
            fill={tint(serBase, 0.35)}
            stroke={C.ink}
            strokeWidth={LW.line}
          />
          {state === 'budding' && (
            <circle
              cx={geo.budCenter.x}
              cy={geo.budCenter.y}
              r={geo.budCenter.r + 4}
              fill="none"
              stroke={C.yellow}
              strokeWidth={LW.thin}
              strokeDasharray="5 4"
            />
          )}
        </g>
      </g>

      {/* Rough ER (rER) continuous interconnected sheets */}
      <g opacity={rerDim}>
        <path
          d={geo.rerContinuousPath}
          transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />
        <path
          d={geo.rerContinuousPath}
          fill={`url(#${rerGradId})`}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />
        {isCutaway && (
          <path
            d={geo.rerInnerLumenPath}
            fill={`url(#${lumenGradId})`}
            stroke={shade(rerBase, 0.25)}
            strokeWidth={LW.hair}
          />
        )}
        {/* Top-left gloss on rER fold */}
        <path
          d="M -132 -78 Q -88 -90, -56 -78"
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha + 0.15)}
          strokeWidth={GLOSS.width}
          strokeLinecap="round"
        />

        {/* Misfolded protein squiggles in stressed UPR state */}
        {state === 'stressed' && isCutaway && (
          <g opacity={geo.stressLevel}>
            {geo.misfoldedSquiggles.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke={C.red}
                strokeWidth={LW.thin}
                strokeLinecap="round"
              />
            ))}
          </g>
        )}

        {/* Micro two-subunit ribosome pearls docked along rER exterior */}
        {geo.ribosomes.map((rb, idx) => (
          <g key={idx} transform={`translate(${rb.x}, ${rb.y}) rotate(${rb.angleDeg})`}>
            {/* Large subunit */}
            <ellipse
              cx={0}
              cy={-2.5}
              rx={5.2}
              ry={3.8}
              fill={state === 'rer-active' ? C.red : shade(C.ink, 0.05)}
              stroke={C.ink}
              strokeWidth={1.4}
            />
            {/* Small subunit */}
            <ellipse
              cx={0}
              cy={2.2}
              rx={3.8}
              ry={2.4}
              fill={state === 'rer-active' ? C.yellow : tint(C.blue, 0.4)}
              stroke={C.ink}
              strokeWidth={1.2}
            />
            {/* Active nascent peptide threading into rER lumen */}
            {state === 'rer-active' && isCutaway && idx % 2 === 0 && (
              <path
                d="M 0 5 Q 4 12, -2 18"
                fill="none"
                stroke={C.red}
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}
          </g>
        ))}
      </g>

      {showLabels && (
        <g fontFamily={FONT_CN} fontSize={13} fontWeight={700} fill={C.ink} textAnchor="middle">
          <text x={-196} y={-124}>核膜</text>
          <text x={-48} y={-112}>粗面内质网 (rER)</text>
          <text x={146} y={-86}>光面内质网 (sER)</text>
          <text x={208} y={36} fontFamily={FONT_MONO} fontSize={11}>COPII</text>
        </g>
      )}
    </g>
  );

  if (!standalone) return content;

  return (
    <svg
      className={props.className}
      width={width}
      height={height}
      viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {content}
    </svg>
  );
};
