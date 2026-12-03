import React from 'react';
import { C, FONT_CN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { depthTone, mix, rgba, shade, tint } from '../../../lib/color';
import {
  NUCLEAR_PORE_COMPLEX_DEFAULTS,
  type NuclearPoreComplexProps,
} from './nuclearPoreComplexConfig';
import { buildNuclearPoreComplexGeometry } from './nuclearPoreComplexGeometry';

export const NuclearPoreComplex: React.FC<NuclearPoreComplexProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const viewMode = props.viewMode ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.viewMode;
  const state = props.state ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.state;
  const showLabels = props.showLabels ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.showLabels;
  const standalone = props.standalone ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.standalone;
  const width = props.width ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.width;
  const height = props.height ?? NUCLEAR_PORE_COMPLEX_DEFAULTS.height;

  const geo = buildNuclearPoreComplexGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  // Unique SVG defs IDs scoped to this component instance
  const membraneGradId = `${uid}-mem`;
  const pnsGradId = `${uid}-pns`;
  const outerRingGradId = `${uid}-oring`;
  const spokeRingGradId = `${uid}-sring`;
  const channelGradId = `${uid}-chan`;
  const fgGlowGradId = `${uid}-fgglow`;
  const cargoGradId = `${uid}-cargo`;

  // Palette derivations strictly from theme C
  const membraneBase = mix(C.blue, C.teal, 0.32);
  const pnsLight = mix(C.paperDim, C.blue, 0.18);
  const pnsDeep = shade(mix(C.blue, C.paperDim, 0.36), 0.24);
  const cytoRingBase = C.teal;
  const spokeRingBase = C.blue;
  const basketBase = C.purple;
  const fgStrandColor = mix(C.yellow, C.purple, 0.38);
  const fgNodeColor = tint(C.yellow, 0.18);
  const filamentColor = mix(C.teal, C.blue, 0.22);

  const backBasketRibs = geo.basketRibs.filter((r) => r.depth === 'back');
  const frontBasketRibs = geo.basketRibs.filter((r) => r.depth === 'front');
  const backCytoFilaments = geo.cytoFilaments.filter((f) => f.depth === 'back');
  const frontCytoFilaments = geo.cytoFilaments.filter((f) => f.depth === 'front');
  const backFgStrands = geo.fgStrands.filter((s) => s.layer === 'back');
  const frontFgStrands = geo.fgStrands.filter((s) => s.layer === 'front');

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        <linearGradient id={membraneGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(membraneBase, 0.28)} />
          <stop offset="48%" stopColor={membraneBase} />
          <stop offset="100%" stopColor={shade(membraneBase, 0.28)} />
        </linearGradient>

        <linearGradient id={pnsGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pnsDeep} />
          <stop offset="50%" stopColor={pnsLight} />
          <stop offset="100%" stopColor={pnsDeep} />
        </linearGradient>

        <linearGradient id={outerRingGradId} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor={tint(cytoRingBase, 0.34)} />
          <stop offset="52%" stopColor={cytoRingBase} />
          <stop offset="100%" stopColor={shade(cytoRingBase, 0.3)} />
        </linearGradient>

        <linearGradient id={spokeRingGradId} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor={tint(spokeRingBase, 0.26)} />
          <stop offset="54%" stopColor={spokeRingBase} />
          <stop offset="100%" stopColor={shade(spokeRingBase, 0.32)} />
        </linearGradient>

        <linearGradient id={channelGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={shade(C.blue, 0.42)} />
          <stop offset="50%" stopColor={mix(C.paper, C.teal, 0.16)} />
          <stop offset="100%" stopColor={shade(C.blue, 0.42)} />
        </linearGradient>

        <radialGradient id={fgGlowGradId} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor={rgba(C.yellow, 0.58)} />
          <stop offset="65%" stopColor={rgba(mix(C.yellow, C.purple, 0.4), 0.24)} />
          <stop offset="100%" stopColor={rgba(C.purple, 0)} />
        </radialGradient>

        <radialGradient id={cargoGradId} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor={tint(C.red, 0.36)} />
          <stop offset="56%" stopColor={C.red} />
          <stop offset="100%" stopColor={shade(C.red, 0.3)} />
        </radialGradient>
      </defs>

      {/* Directional drop shadow under nuclear envelope & scaffold */}
      <g transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`} opacity={LIGHT.alpha}>
        <path d={geo.leftEnvelopeOuterPath} fill={C.ink} />
        <path d={geo.rightEnvelopeOuterPath} fill={C.ink} />
        {geo.ringBlocks.map((b, idx) => (
          <path key={`sh-${idx}`} d={b.d} fill={C.ink} />
        ))}
      </g>

      {/* 3D recessed cylindrical channel backdrop & back-half ring rim */}
      <path d={geo.channelBackdropPath} fill={`url(#${channelGradId})`} opacity={0.9} />
      <path
        d={geo.backRingArcPath}
        fill={depthTone(cytoRingBase, 0.48)}
        stroke={C.ink}
        strokeWidth={LW.thin}
        strokeLinejoin="round"
      />
      <path
        d={geo.backChannelWallPath}
        fill={rgba(depthTone(spokeRingBase, 0.55), 0.38)}
        stroke={rgba(C.ink, 0.28)}
        strokeWidth={LW.hair}
      />

      {/* Back-layer cytoplasmic filaments */}
      {backCytoFilaments.map((f, idx) => (
        <g key={`bcf-${idx}`}>
          <path
            d={f.d}
            fill="none"
            stroke={C.ink}
            strokeWidth={f.thickness + 2.4}
            strokeLinecap="round"
            opacity={0.72}
          />
          <path
            d={f.d}
            fill="none"
            stroke={depthTone(filamentColor, 0.42)}
            strokeWidth={f.thickness}
            strokeLinecap="round"
          />
          <circle
            cx={f.tipX}
            cy={f.tipY}
            r={3.2}
            fill={depthTone(C.yellow, 0.3)}
            stroke={C.ink}
            strokeWidth={1.5}
          />
        </g>
      ))}

      {/* Back-layer nuclear basket ribs & back arc of distal ring */}
      <g>
        {backBasketRibs.map((rib, idx) => (
          <path
            key={`brib-${idx}`}
            d={rib.d}
            fill="none"
            stroke={depthTone(basketBase, 0.45)}
            strokeWidth={isCutaway ? 3.2 : 3.6}
            strokeLinecap="round"
          />
        ))}
        <path
          d={geo.distalRingBackPath}
          fill="none"
          stroke={C.ink}
          strokeWidth={LW.bold + 2}
          strokeLinecap="round"
        />
        <path
          d={geo.distalRingBackPath}
          fill="none"
          stroke={depthTone(basketBase, 0.42)}
          strokeWidth={LW.bold - 1}
          strokeLinecap="round"
        />
      </g>

      {/* Left & Right Double Nuclear Envelope (ONM + INM hairpin fusion + Perinuclear Space) */}
      <g>
        {/* Outer double-membrane silhouette */}
        <path
          d={geo.leftEnvelopeOuterPath}
          fill={`url(#${membraneGradId})`}
          stroke={C.ink}
          strokeWidth={LW.line}
          strokeLinejoin="round"
        />
        <path
          d={geo.rightEnvelopeOuterPath}
          fill={`url(#${membraneGradId})`}
          stroke={C.ink}
          strokeWidth={LW.line}
          strokeLinejoin="round"
        />

        {/* Perinuclear Space recessed lumen */}
        <path
          d={geo.leftPerinuclearPath}
          fill={`url(#${pnsGradId})`}
          stroke={shade(membraneBase, 0.42)}
          strokeWidth={LW.hair}
          strokeLinejoin="round"
        />
        <path
          d={geo.rightPerinuclearPath}
          fill={`url(#${pnsGradId})`}
          stroke={shade(membraneBase, 0.42)}
          strokeWidth={LW.hair}
          strokeLinejoin="round"
        />

        {/* Cutaway phospholipid bilayer dashed midline */}
        {isCutaway && (
          <g
            fill="none"
            stroke={rgba(tint(membraneBase, 0.65), 0.72)}
            strokeWidth={1.6}
            strokeDasharray="5 4"
            strokeLinecap="round"
          >
            <path d={geo.leftBilayerMidPath} />
            <path d={geo.rightBilayerMidPath} />
          </g>
        )}

        {/* Top ONM specular highlight */}
        <line
          x1={-190}
          y1={geo.onmTopY + 2.5}
          x2={-(geo.poreHalfW + 46)}
          y2={geo.onmTopY + 2.5}
          stroke={rgba(C.white, GLOSS.alpha)}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <line
          x1={geo.poreHalfW + 46}
          y1={geo.onmTopY + 2.5}
          x2={190}
          y2={geo.onmTopY + 2.5}
          stroke={rgba(C.white, GLOSS.alpha)}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </g>

      {/* Transmembrane anchor pegs docking spoke scaffold into pore membrane hairpin */}
      {isCutaway && (
        <g>
          {geo.anchorPegs.map((peg, idx) => (
            <g key={`peg-${idx}`}>
              <line
                x1={peg.x1}
                y1={peg.y1}
                x2={peg.x2}
                y2={peg.y2}
                stroke={C.ink}
                strokeWidth={LW.line}
                strokeLinecap="round"
              />
              <line
                x1={peg.x1}
                y1={peg.y1}
                x2={peg.x2}
                y2={peg.y2}
                stroke={tint(C.blue, 0.25)}
                strokeWidth={2}
                strokeLinecap="round"
              />
              <circle
                cx={peg.knobX}
                cy={peg.knobY}
                r={3.2}
                fill={C.yellow}
                stroke={C.ink}
                strokeWidth={1.5}
              />
            </g>
          ))}
        </g>
      )}

      {/* Back-layer FG-Nup hydrogel mesh + central selective barrier glow */}
      <ellipse
        cx={0}
        cy={geo.envCenterY}
        rx={geo.fgCoreGlowRx}
        ry={geo.fgCoreGlowRy}
        fill={`url(#${fgGlowGradId})`}
        opacity={geo.fgCoreGlowOpacity}
      />
      <g>
        {backFgStrands.map((strand, idx) => (
          <g key={`bfg-${idx}`} opacity={strand.opacity * 0.78}>
            <path
              d={strand.d}
              fill="none"
              stroke={depthTone(fgStrandColor, 0.25)}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <circle cx={strand.nodeX} cy={strand.nodeY} r={strand.nodeR * 0.85} fill={fgNodeColor} />
          </g>
        ))}
      </g>

      {/* Dilated-open central clearance directional chevrons */}
      {state === 'dilated-open' && geo.dilationFactor > 0.15 && (
        <g
          opacity={geo.dilationFactor * 0.7}
          fill="none"
          stroke={C.teal}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={`M ${-18} ${geo.envCenterY} L ${-28} ${geo.envCenterY} M ${-24} ${geo.envCenterY - 5} L ${-29} ${geo.envCenterY} L ${-24} ${geo.envCenterY + 5}`} />
          <path d={`M ${18} ${geo.envCenterY} L ${28} ${geo.envCenterY} M ${24} ${geo.envCenterY - 5} L ${29} ${geo.envCenterY} L ${24} ${geo.envCenterY + 5}`} />
        </g>
      )}

      {/* Transporting macromolecular cargo + importin-beta cradle */}
      {geo.cargo.visible && geo.cargo.opacity > 0.01 && (
        <g opacity={geo.cargo.opacity}>
          {/* Subtle motion trail */}
          <line
            x1={0}
            y1={geo.cargo.cy - geo.cargo.ry - 24}
            x2={0}
            y2={geo.cargo.cy - geo.cargo.ry - 6}
            stroke={rgba(C.red, geo.cargo.wakeOpacity)}
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
          {/* Importin cradle cap */}
          <path
            d={geo.cargo.importinPath}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.heavy + 1}
            strokeLinecap="round"
          />
          <path
            d={geo.cargo.importinPath}
            fill="none"
            stroke={tint(C.blue, 0.22)}
            strokeWidth={LW.line + 1}
            strokeLinecap="round"
          />
          {/* Macromolecule cargo core */}
          <path
            d={geo.cargo.cargoCorePath}
            fill={`url(#${cargoGradId})`}
            stroke={C.ink}
            strokeWidth={LW.thin}
            strokeLinejoin="round"
          />
          {/* Specular dot on cargo */}
          <circle
            cx={-geo.cargo.rx * 0.34}
            cy={geo.cargo.cy - geo.cargo.ry * 0.34}
            r={3.2}
            fill={rgba(C.white, 0.6)}
          />
          {/* NLS signal tag badge */}
          <circle
            cx={geo.cargo.nlsTagX}
            cy={geo.cargo.nlsTagY}
            r={5.2}
            fill={C.yellow}
            stroke={C.ink}
            strokeWidth={1.8}
          />
        </g>
      )}

      {/* Front-layer FG-Nup hydrogel mesh */}
      <g>
        {frontFgStrands.map((strand, idx) => (
          <g key={`ffg-${idx}`} opacity={strand.opacity}>
            <path
              d={strand.d}
              fill="none"
              stroke={shade(fgStrandColor, 0.22)}
              strokeWidth={3.6}
              strokeLinecap="round"
              opacity={0.45}
            />
            <path
              d={strand.d}
              fill="none"
              stroke={fgStrandColor}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <circle
              cx={strand.nodeX}
              cy={strand.nodeY}
              r={strand.nodeR}
              fill={fgNodeColor}
              stroke={shade(fgStrandColor, 0.35)}
              strokeWidth={1.1}
            />
          </g>
        ))}
      </g>

      {/* Stacked Symmetrical Scaffold Rings (Cytoplasmic, Spoke, Nucleoplasmic) */}
      <g>
        {geo.ringBlocks.map((block, idx) => {
          const fillUrl =
            block.tier === 'spoke' ? `url(#${spokeRingGradId})` : `url(#${outerRingGradId})`;
          return (
            <g key={`ring-${idx}`}>
              <path
                d={block.d}
                fill={fillUrl}
                stroke={C.ink}
                strokeWidth={LW.line}
                strokeLinejoin="round"
              />
              <path
                d={block.glossD}
                fill="none"
                stroke={rgba(C.white, GLOSS.alpha + 0.14)}
                strokeWidth={GLOSS.width}
                strokeLinecap="round"
              />
            </g>
          );
        })}
      </g>

      {/* Front-layer Cytoplasmic Filaments */}
      <g>
        {frontCytoFilaments.map((f, idx) => (
          <g key={`fcf-${idx}`}>
            <path
              d={f.d}
              fill="none"
              stroke={C.ink}
              strokeWidth={f.thickness + 3}
              strokeLinecap="round"
            />
            <path
              d={f.d}
              fill="none"
              stroke={tint(filamentColor, 0.14)}
              strokeWidth={f.thickness}
              strokeLinecap="round"
            />
            <circle
              cx={f.tipX}
              cy={f.tipY}
              r={4.2}
              fill={mix(C.yellow, C.teal, 0.3)}
              stroke={C.ink}
              strokeWidth={1.8}
            />
          </g>
        ))}
      </g>

      {/* Front-layer Nuclear Basket ribs & Distal Ring front rim */}
      <g>
        {frontBasketRibs.map((rib, idx) => (
          <g key={`frib-${idx}`}>
            <path
              d={rib.d}
              fill="none"
              stroke={C.ink}
              strokeWidth={isCutaway ? 5.8 : 6.4}
              strokeLinecap="round"
            />
            <path
              d={rib.d}
              fill="none"
              stroke={tint(basketBase, 0.14)}
              strokeWidth={isCutaway ? 3 : 3.4}
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Distal Ring front arc */}
        <path
          d={geo.distalRingFrontPath}
          fill="none"
          stroke={C.ink}
          strokeWidth={LW.heavy + 1.5}
          strokeLinecap="round"
        />
        <path
          d={geo.distalRingFrontPath}
          fill="none"
          stroke={tint(basketBase, 0.18)}
          strokeWidth={LW.line + 0.5}
          strokeLinecap="round"
        />
        {/* Specular Bauhaus rim gloss on distal ring */}
        <path
          d={geo.distalRingFrontPath}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha + 0.12)}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeDasharray="16 200"
        />

        {/* Basket junction nodes on distal ring */}
        {isCutaway &&
          frontBasketRibs.map((rib, idx) => (
            <circle
              key={`junc-${idx}`}
              cx={rib.bottomX}
              cy={rib.bottomY}
              r={3}
              fill={tint(basketBase, 0.42)}
              stroke={C.ink}
              strokeWidth={1.5}
            />
          ))}
      </g>

      {/* Optional concise Chinese / universal scientific labels */}
      {showLabels && (
        <g fontFamily={FONT_CN} fontSize={12.5} fontWeight={700} fill={C.ink}>
          <text x={-148} y={geo.onmTopY - 10} textAnchor="middle">
            外核膜
          </text>
          <text x={-148} y={geo.inmBottomY + 20} textAnchor="middle">
            内核膜
          </text>
          <text x={118} y={-112} textAnchor="start">
            胞质纤维
          </text>
          <text x={0} y={geo.envCenterY + 4} textAnchor="middle" fontFamily={FONT_MONO} fontSize={11}>
            FG筛网
          </text>
          <text x={geo.distalRingRx + 22} y={geo.distalRingCy + 4} textAnchor="start">
            核篮
          </text>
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
