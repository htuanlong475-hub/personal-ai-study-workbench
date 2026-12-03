import React from 'react';
import { C, FONT_CN, GLOSS, LIGHT, LW } from '../../../theme';
import { mix, rgba, shade, tint } from '../../../lib/color';
import {
  CELL_PANORAMA_DEFAULTS,
  CELL_PANORAMA_ORGANELLES,
  type CellPanoramaFocusTarget,
  type CellPanoramaProps,
} from './cellPanoramaConfig';
import { buildCellPanoramaGeometry } from './cellPanoramaGeometry';

export const CellPanorama: React.FC<CellPanoramaProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const viewMode = props.viewMode ?? CELL_PANORAMA_DEFAULTS.viewMode;
  const state = props.state ?? CELL_PANORAMA_DEFAULTS.state;
  const focusTarget = props.focusTarget ?? CELL_PANORAMA_DEFAULTS.focusTarget;
  const showLabels = props.showLabels ?? CELL_PANORAMA_DEFAULTS.showLabels;
  const standalone = props.standalone ?? CELL_PANORAMA_DEFAULTS.standalone;
  const width = props.width ?? CELL_PANORAMA_DEFAULTS.width;
  const height = props.height ?? CELL_PANORAMA_DEFAULTS.height;

  const geo = buildCellPanoramaGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  const opacityFor = (target: CellPanoramaFocusTarget): number => {
    if (state !== 'focus-organelle') return 1;
    return target === focusTarget ? 1 : 1 - geo.focusDimFactor;
  };

  const cytosolGradId = `${uid}-cyto`;
  const nucleusGradId = `${uid}-nuc`;
  const mitoGradId = `${uid}-mito`;
  const lysoGradId = `${uid}-lyso`;

  const nuc = CELL_PANORAMA_ORGANELLES.nucleus;
  const nucleolus = CELL_PANORAMA_ORGANELLES.nucleolus;
  const cs = CELL_PANORAMA_ORGANELLES.centrosome;

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        <radialGradient id={cytosolGradId} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor={tint(C.paper, 0.55)} />
          <stop offset="68%" stopColor={C.paper} />
          <stop offset="100%" stopColor={shade(C.paperDim, 0.08)} />
        </radialGradient>
        <radialGradient id={nucleusGradId} cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor={tint(C.purple, 0.58)} />
          <stop offset="65%" stopColor={tint(C.purple, 0.22)} />
          <stop offset="100%" stopColor={shade(C.purple, 0.24)} />
        </radialGradient>
        <linearGradient id={mitoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(C.red, 0.25)} />
          <stop offset="55%" stopColor={C.red} />
          <stop offset="100%" stopColor={shade(C.red, 0.26)} />
        </linearGradient>
        <radialGradient id={lysoGradId} cx="35%" cy="30%" r="68%">
          <stop offset="0%" stopColor={tint(C.yellow, 0.5)} />
          <stop offset="70%" stopColor={C.yellow} />
          <stop offset="100%" stopColor={shade(C.yellow, 0.28)} />
        </radialGradient>
      </defs>

      {/* Directional drop shadow */}
      <path
        d={geo.outerPath}
        transform={`translate(${LIGHT.dx * 1.4}, ${LIGHT.dy * 1.4})`}
        fill={rgba(C.ink, LIGHT.alpha)}
      />

      {/* Plasma membrane outer leaflet + bilayer band */}
      <g opacity={opacityFor('pm')}>
        <path
          d={geo.outerPath}
          fill={tint(C.teal, 0.42)}
          stroke={C.ink}
          strokeWidth={isCutaway ? LW.line : LW.bold}
          strokeLinejoin="round"
        />
        <path
          d={geo.innerPath}
          fill={`url(#${cytosolGradId})`}
          stroke={isCutaway ? shade(C.teal, 0.32) : tint(C.teal, 0.1)}
          strokeWidth={isCutaway ? LW.thin : LW.hair}
        />
        {isCutaway && (
          <path
            d={geo.cutawayRimPath}
            fill="none"
            stroke={rgba(C.teal, 0.42)}
            strokeWidth={LW.line}
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
        )}
        <path
          d={geo.glossPath}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha + 0.18)}
          strokeWidth={GLOSS.width + 1}
          strokeLinecap="round"
        />
      </g>

      {/* Radiating microtubule cytoskeleton */}
      <g opacity={state === 'focus-organelle' ? 0.35 : isCutaway ? 0.85 : 0.45}>
        {geo.microtubules.map((mt, idx) => (
          <g key={idx}>
            <path
              d={mt.d}
              fill="none"
              stroke={state === 'cytosol-flow' ? C.teal : rgba(C.ink, 0.22)}
              strokeWidth={state === 'cytosol-flow' ? LW.hair : 1.5}
              strokeDasharray={isCutaway ? '5 4' : undefined}
            />
            {(state === 'cytosol-flow' || isCutaway) && mt.active && (
              <circle
                cx={mt.cargoX}
                cy={mt.cargoY}
                r={state === 'cytosol-flow' ? 4.2 : 2.8}
                fill={state === 'cytosol-flow' ? C.yellow : tint(C.teal, 0.2)}
                stroke={C.ink}
                strokeWidth={1.4}
              />
            )}
          </g>
        ))}
        {/* Centrosome pair */}
        <g transform={`translate(${cs.cx}, ${cs.cy})`}>
          <rect x={-6} y={-2.5} width={8} height={5} rx={1.5} fill={C.yellow} stroke={C.ink} strokeWidth={1.5} />
          <rect x={-1} y={-7} width={5} height={8} rx={1.5} fill={shade(C.yellow, 0.18)} stroke={C.ink} strokeWidth={1.5} />
        </g>
      </g>

      {/* Perinuclear ER continuous with outer nuclear membrane */}
      <g opacity={opacityFor('er')}>
        {/* Neck bridges linking outer nuclear membrane to first ER cisterna */}
        <path
          d={`M ${nuc.cx + nuc.r - 4} ${nuc.cy - 22} L ${nuc.cx + nuc.r + 12} ${nuc.cy - 22} L ${nuc.cx + nuc.r + 12} ${nuc.cy - 10} L ${nuc.cx + nuc.r - 4} ${nuc.cy - 10} Z`}
          fill={tint(C.blue, 0.48)}
          stroke={C.ink}
          strokeWidth={LW.hair}
        />
        <path
          d={`M ${nuc.cx + nuc.r - 6} ${nuc.cy + 14} L ${nuc.cx + nuc.r + 12} ${nuc.cy + 14} L ${nuc.cx + nuc.r + 12} ${nuc.cy + 26} L ${nuc.cx + nuc.r - 6} ${nuc.cy + 26} Z`}
          fill={tint(C.blue, 0.48)}
          stroke={C.ink}
          strokeWidth={LW.hair}
        />
        {geo.erCisternae.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill={idx === 0 ? tint(C.blue, 0.5) : idx === 1 ? tint(C.blue, 0.36) : tint(C.blue, 0.22)}
            stroke={C.ink}
            strokeWidth={isCutaway ? LW.thin : LW.hair + 0.6}
            strokeLinejoin="round"
          />
        ))}
        {geo.erRibosomes.map((rb, idx) => (
          <circle key={idx} cx={rb.x} cy={rb.y} r={rb.r} fill={shade(C.ink, 0.1)} />
        ))}
      </g>

      {/* Eccentric Double-Membrane Nucleus */}
      <g opacity={opacityFor('nucleus')}>
        <path
          d={geo.nuclearEnvelopeOuter}
          transform={`translate(${LIGHT.dx * 0.6}, ${LIGHT.dy * 0.6})`}
          fill={rgba(C.ink, LIGHT.alpha * 0.9)}
        />
        <path
          d={geo.nuclearEnvelopeOuter}
          fill={tint(C.purple, 0.42)}
          stroke={C.ink}
          strokeWidth={LW.line}
        />
        <path
          d={geo.nuclearEnvelopeInner}
          fill={`url(#${nucleusGradId})`}
          stroke={shade(C.purple, 0.35)}
          strokeWidth={isCutaway ? LW.hair : 1.5}
        />
        {/* Chromatin strands in cutaway */}
        {isCutaway && (
          <path
            d={`M ${nuc.cx - 28} ${nuc.cy + 18} Q ${nuc.cx - 8} ${nuc.cy + 34}, ${nuc.cx + 18} ${nuc.cy + 22} T ${nuc.cx + 32} ${nuc.cy - 8}`}
            fill="none"
            stroke={rgba(C.white, 0.32)}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )}
        {/* Dark Nucleolus */}
        <circle
          cx={nucleolus.cx}
          cy={nucleolus.cy}
          r={nucleolus.r}
          fill={shade(C.purple, 0.45)}
          stroke={C.ink}
          strokeWidth={LW.hair}
        />
        <path
          d={`M ${nucleolus.cx - 10} ${nucleolus.cy - 6} A 11 11 0 0 1 ${nucleolus.cx + 3} ${nucleolus.cy - 12}`}
          fill="none"
          stroke={rgba(C.white, 0.45)}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        {/* Nuclear Pore notches */}
        {geo.nuclearPores.map((p, idx) => (
          <g key={idx} transform={`translate(${p.x}, ${p.y}) rotate(${p.angleDeg})`}>
            <rect x={-4.5} y={-2.8} width={9} height={5.6} rx={2} fill={C.paper} stroke={C.ink} strokeWidth={1.6} />
            <circle cx={0} cy={0} r={1.6} fill={C.purple} />
          </g>
        ))}
      </g>

      {/* Arched Golgi Apparatus */}
      <g opacity={opacityFor('golgi')}>
        {geo.golgiCisternae.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill={mix(C.yellow, C.red, idx * 0.16)}
            stroke={C.ink}
            strokeWidth={LW.hair + 0.4}
          />
        ))}
        {geo.golgiVesicles.map((v, idx) => (
          <circle
            key={idx}
            cx={v.x}
            cy={v.y}
            r={v.r}
            fill={tint(C.yellow, 0.2)}
            stroke={C.ink}
            strokeWidth={LW.hair}
          />
        ))}
      </g>

      {/* Mitochondria with unmistakable folded cristae */}
      <g opacity={opacityFor('mito')}>
        {CELL_PANORAMA_ORGANELLES.mitos.map((m, idx) => (
          <g key={idx} transform={`translate(${m.cx}, ${m.cy}) rotate(${m.rot}) scale(${m.scale})`}>
            <ellipse
              cx={LIGHT.dx * 0.4}
              cy={LIGHT.dy * 0.4}
              rx={38}
              ry={18}
              fill={rgba(C.ink, LIGHT.alpha * 0.85)}
            />
            <path
              d="M -34 -2 C -34 -18, 34 -20, 36 -2 C 38 16, 12 19, 0 14 C -12 19, -34 15, -34 -2 Z"
              fill={`url(#${mitoGradId})`}
              stroke={C.ink}
              strokeWidth={LW.thin}
            />
            {/* Inner cristae ribbon */}
            <path
              d="M -25 0 L -18 -9 L -11 7 L -3 -9 L 5 7 L 13 -9 L 21 6 L 26 -2"
              fill="none"
              stroke={tint(C.yellow, 0.55)}
              strokeWidth={isCutaway ? 3.2 : 2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </g>

      {/* Lysosomes */}
      <g opacity={opacityFor('lyso')}>
        {CELL_PANORAMA_ORGANELLES.lysos.map((ly, idx) => (
          <g key={idx} transform={`translate(${ly.cx}, ${ly.cy})`}>
            <circle cx={0} cy={0} r={ly.r} fill={`url(#${lysoGradId})`} stroke={C.ink} strokeWidth={LW.thin} />
            {isCutaway && (
              <>
                <circle cx={-4} cy={-3} r={2.3} fill={shade(C.red, 0.15)} />
                <circle cx={5} cy={2} r={2.6} fill={shade(C.red, 0.15)} />
                <circle cx={-1} cy={6} r={2.0} fill={shade(C.red, 0.15)} />
              </>
            )}
          </g>
        ))}
      </g>

      {/* Focus highlight ring */}
      {geo.focusRing && (
        <ellipse
          cx={geo.focusRing.cx}
          cy={geo.focusRing.cy}
          rx={geo.focusRing.rx}
          ry={geo.focusRing.ry}
          fill="none"
          stroke={C.red}
          strokeWidth={LW.thin}
          strokeDasharray="10 6"
        />
      )}

      {/* Optional concise Chinese labels */}
      {showLabels && (
        <g fontFamily={FONT_CN} fontSize={13} fontWeight={700} fill={C.ink} textAnchor="middle">
          <text x={nuc.cx} y={nuc.cy + nuc.r + 18}>细胞核</text>
          <text x={32} y={-52}>内质网</text>
          <text x={92} y={-84}>高尔基体</text>
          <text x={104} y={96}>线粒体</text>
          <text x={-148} y={-90}>溶酶体</text>
          <text x={0} y={-166}>质膜</text>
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
