import React from 'react';
import { C, FONT_CN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import { MITOCHONDRION_DEFAULTS, type MitochondrionProps } from './mitochondrionConfig';
import { buildMitochondrionGeometry } from './mitochondrionGeometry';

export const Mitochondrion: React.FC<MitochondrionProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const viewMode = props.viewMode ?? MITOCHONDRION_DEFAULTS.viewMode;
  const state = props.state ?? MITOCHONDRION_DEFAULTS.state;
  const showLabels = props.showLabels ?? MITOCHONDRION_DEFAULTS.showLabels;
  const standalone = props.standalone ?? MITOCHONDRION_DEFAULTS.standalone;
  const width = props.width ?? MITOCHONDRION_DEFAULTS.width;
  const height = props.height ?? MITOCHONDRION_DEFAULTS.height;

  const geo = buildMitochondrionGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  const outerGradId = `${uid}-outer`;
  const matrixGradId = `${uid}-matrix`;
  const imsGlowId = `${uid}-ims`;

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        <linearGradient id={outerGradId} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={tint(C.red, 0.24)} />
          <stop offset="52%" stopColor={C.red} />
          <stop offset="100%" stopColor={shade(C.red, 0.28)} />
        </linearGradient>
        <radialGradient id={matrixGradId} cx="35%" cy="32%" r="72%">
          <stop offset="0%" stopColor={tint(C.yellow, 0.56)} />
          <stop offset="62%" stopColor={mix(C.yellow, C.red, 0.18)} />
          <stop offset="100%" stopColor={shade(mix(C.yellow, C.red, 0.35), 0.16)} />
        </radialGradient>
        <radialGradient id={imsGlowId} cx="50%" cy="50%" r="65%">
          <stop offset="68%" stopColor={tint(C.yellow, 0.72)} />
          <stop offset="100%" stopColor={state === 'high-potential' ? C.yellow : tint(C.red, 0.65)} />
        </radialGradient>
      </defs>

      {/* Directional drop shadow */}
      <path
        d={geo.outerPath}
        transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* High-potential membrane aura */}
      {state === 'high-potential' && (
        <path
          d={geo.outerPath}
          fill="none"
          stroke={rgba(C.yellow, 0.55)}
          strokeWidth={LW.slab}
        />
      )}

      {/* Smooth outer mitochondrial membrane (OMM) */}
      <path
        d={geo.outerPath}
        fill={`url(#${outerGradId})`}
        stroke={C.ink}
        strokeWidth={LW.bold}
        strokeLinejoin="round"
      />

      {/* Intermembrane space (IMS) */}
      <path
        d={geo.imsPath}
        fill={`url(#${imsGlowId})`}
        stroke={shade(C.red, 0.35)}
        strokeWidth={isCutaway ? LW.thin : LW.hair}
      />

      {/* Continuous folded Inner Membrane (IMM) + Matrix Lumen */}
      <path
        d={geo.cristaePath}
        fill={`url(#${matrixGradId})`}
        stroke={C.ink}
        strokeWidth={isCutaway ? LW.line : LW.bold * 0.75}
        strokeLinejoin="round"
      />

      {/* Circular mtDNA plasmid ring & matrix granules */}
      {isCutaway && (
        <g>
          <ellipse
            cx={geo.mtDnaCenter.x}
            cy={geo.mtDnaCenter.y}
            rx={14}
            ry={9}
            fill="none"
            stroke={C.purple}
            strokeWidth={LW.thin}
          />
          <ellipse
            cx={geo.mtDnaCenter.x}
            cy={geo.mtDnaCenter.y}
            rx={10.5}
            ry={6}
            fill="none"
            stroke={tint(C.purple, 0.35)}
            strokeWidth={1.5}
            strokeDasharray="3 2"
          />
          {/* Mitochondrial ribosomes */}
          <circle cx={124} cy={14} r={3.2} fill={shade(C.ink, 0.15)} />
          <circle cx={114} cy={22} r={2.6} fill={shade(C.ink, 0.15)} />
          <circle cx={-18} cy={10} r={2.8} fill={shade(C.ink, 0.15)} />
        </g>
      )}

      {/* ATP Synthase F0F1 lollipop particles on cristae tips */}
      {isCutaway &&
        geo.atpSynthases.map((p, idx) => (
          <g key={idx}>
            <line
              x1={p.x}
              y1={p.y}
              x2={p.x + p.dx}
              y2={p.y + p.dy}
              stroke={C.ink}
              strokeWidth={2}
            />
            <circle
              cx={p.x + p.dx}
              cy={p.y + p.dy}
              r={4.2}
              fill={mix(C.teal, C.yellow, p.glow)}
              stroke={C.ink}
              strokeWidth={1.6}
            />
          </g>
        ))}

      {/* Respiring electron-transport / ATP energy flashes */}
      {(state === 'respiring' || state === 'high-potential') &&
        geo.respiringNodes.map((n, idx) => (
          <g key={idx} opacity={n.intensity}>
            <circle cx={n.x} cy={n.y} r={n.r * 1.75} fill={rgba(C.yellow, 0.32)} />
            <circle cx={n.x} cy={n.y} r={n.r * 0.72} fill={C.white} stroke={C.red} strokeWidth={1.4} />
          </g>
        ))}

      {/* High-potential H+ indicators in IMS */}
      {state === 'high-potential' && isCutaway && (
        <g fontFamily={FONT_MONO} fontSize={12} fontWeight={700} fill={shade(C.red, 0.35)} textAnchor="middle">
          <text x={-166} y={4}>H+</text>
          <text x={166} y={4}>H+</text>
          <text x={0} y={-76}>+++</text>
          <text x={0} y={84}>+++</text>
        </g>
      )}

      {/* Drp1 constriction helix during fission */}
      {state === 'fission' && geo.pinch > 0.05 && (
        <g opacity={Math.min(1, geo.pinch * 1.4)}>
          <path
            d={geo.fissionRingPath}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.heavy + 2}
            strokeLinecap="round"
          />
          <path
            d={geo.fissionRingPath}
            fill="none"
            stroke={C.blue}
            strokeWidth={LW.bold}
            strokeLinecap="round"
            strokeDasharray="10 6"
          />
        </g>
      )}

      {/* Top-left Bauhaus rim gloss */}
      <path
        d={geo.glossPath}
        fill="none"
        stroke={rgba(C.white, GLOSS.alpha + 0.14)}
        strokeWidth={GLOSS.width + 1}
        strokeLinecap="round"
      />

      {/* Optional concise labels */}
      {showLabels && (
        <g fontFamily={FONT_CN} fontSize={13} fontWeight={700} fill={C.ink} textAnchor="middle">
          <text x={0} y={-98}>外膜</text>
          <text x={-128} y={36} fontFamily={FONT_MONO} fontSize={11}>mtDNA</text>
          <text x={38} y={6}>嵴</text>
          <text x={0} y={108}>基质 / ATP</text>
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
