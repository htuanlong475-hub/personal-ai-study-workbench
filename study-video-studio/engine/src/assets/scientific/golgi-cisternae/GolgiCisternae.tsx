import React from 'react';
import { C, FONT_CN, GLOSS, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { GOLGI_CISTERNAE_DEFAULTS, type GolgiCisternaeProps } from './golgiCisternaeConfig';
import { buildGolgiCisternaeGeometry } from './golgiCisternaeGeometry';

export const GolgiCisternae: React.FC<GolgiCisternaeProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const viewMode = props.viewMode ?? GOLGI_CISTERNAE_DEFAULTS.viewMode;
  const showLabels = props.showLabels ?? GOLGI_CISTERNAE_DEFAULTS.showLabels;
  const standalone = props.standalone ?? GOLGI_CISTERNAE_DEFAULTS.standalone;
  const width = props.width ?? GOLGI_CISTERNAE_DEFAULTS.width;
  const height = props.height ?? GOLGI_CISTERNAE_DEFAULTS.height;

  const geo = buildGolgiCisternaeGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  const layerColors = [
    mix(C.teal, C.yellow, 0.34),
    mix(C.teal, C.yellow, 0.68),
    C.yellow,
    mix(C.yellow, C.red, 0.34),
    mix(C.yellow, C.red, 0.62),
  ];

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        {layerColors.map((col, idx) => (
          <linearGradient key={idx} id={`${uid}-g-${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={tint(col, 0.25)} />
            <stop offset="55%" stopColor={col} />
            <stop offset="100%" stopColor={shade(col, 0.2)} />
          </linearGradient>
        ))}
      </defs>

      {/* Stacked arched cisternae */}
      {geo.layers.map((layer, idx) => {
        const baseColor = layerColors[idx] ?? C.yellow;
        const lumenFill = mix(tint(baseColor, 0.64), C.white, layer.waveIntensity * 0.55);
        return (
          <g key={layer.index}>
            <path
              d={layer.outerPath}
              transform={`translate(${LIGHT.dx * 0.8}, ${LIGHT.dy * 0.8})`}
              fill={rgba(C.ink, LIGHT.alpha)}
            />
            <path
              d={layer.outerPath}
              fill={`url(#${uid}-g-${idx})`}
              stroke={C.ink}
              strokeWidth={LW.line}
              strokeLinejoin="round"
            />
            {isCutaway && (
              <path
                d={layer.lumenPath}
                fill={lumenFill}
                stroke={shade(baseColor, 0.24)}
                strokeWidth={LW.hair * 0.85}
              />
            )}
            {/* Cargo maturation pearls during cis-to-trans wave */}
            {layer.waveIntensity > 0.15 && (
              <g opacity={layer.waveIntensity}>
                <circle cx={-34} cy={layer.centerY - 12} r={3.6} fill={C.white} stroke={C.ink} strokeWidth={1.3} />
                <circle cx={0} cy={layer.centerY - 15} r={4.2} fill={C.red} stroke={C.ink} strokeWidth={1.3} />
                <circle cx={34} cy={layer.centerY - 12} r={3.6} fill={C.white} stroke={C.ink} strokeWidth={1.3} />
              </g>
            )}
            <path
              d={layer.glossPath}
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha + 0.1)}
              strokeWidth={GLOSS.width * 0.85}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Incoming cis & outgoing TGN sorting vesicles */}
      {geo.vesicles.map((v, idx) => {
        const fill =
          v.kind === 'incoming'
            ? tint(C.teal, 0.28)
            : v.kind === 'tgn-left'
              ? tint(C.purple, 0.24)
              : v.kind === 'tgn-right'
                ? tint(C.red, 0.2)
                : tint(C.yellow, 0.2);
        return (
          <g key={idx}>
            <circle
              cx={v.x + LIGHT.dx * 0.5}
              cy={v.y + LIGHT.dy * 0.5}
              r={v.r}
              fill={rgba(C.ink, LIGHT.alpha * 0.85)}
            />
            <circle cx={v.x} cy={v.y} r={v.r} fill={fill} stroke={C.ink} strokeWidth={LW.thin} />
            {isCutaway && (
              <circle cx={v.x} cy={v.y} r={v.r * 0.52} fill={tint(fill, 0.6)} />
            )}
            {v.coat && (
              <circle
                cx={v.x}
                cy={v.y}
                r={v.r + 3.5}
                fill="none"
                stroke={C.ink}
                strokeWidth={LW.hair}
                strokeDasharray="4 3"
              />
            )}
          </g>
        );
      })}

      {showLabels && (
        <g fontFamily={FONT_CN} fontSize={13} fontWeight={700} fill={C.ink} textAnchor="middle">
          <text x={54} y={-106}>顺面 (cis)</text>
          <text x={174} y={6}>中间囊</text>
          <text x={-64} y={122}>反面管网 (TGN)</text>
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
