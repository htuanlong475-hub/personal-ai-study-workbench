import React from 'react';
import { C, FONT_CN, GLOSS, LIGHT, LW } from '../../../theme';
import { depthTone, mix, rgba, shade, tint } from '../../../lib/color';
import { LIPID_BILAYER_DEFAULTS, type LipidBilayerProps } from './lipidBilayerConfig';
import { buildLipidBilayerGeometry } from './lipidBilayerGeometry';

export const LipidBilayer: React.FC<LipidBilayerProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const width = props.width ?? LIPID_BILAYER_DEFAULTS.width;
  const height = props.height ?? LIPID_BILAYER_DEFAULTS.height;
  const showLabels = props.showLabels ?? LIPID_BILAYER_DEFAULTS.showLabels;
  const standalone = props.standalone ?? LIPID_BILAYER_DEFAULTS.standalone;

  const geo = buildLipidBilayerGeometry(props);
  const isCutaway = geo.viewMode === 'cutaway';
  const isSleek = geo.detail === 'sleek';

  const coreGradId = `${uid}-core`;
  const upperHeadGradId = `${uid}-uhead`;
  const lowerHeadGradId = `${uid}-lhead`;
  const upperRibbonGradId = `${uid}-urib`;
  const lowerRibbonGradId = `${uid}-lrib`;
  const cholGradId = `${uid}-chol`;

  const tailPrimaryStroke = shade(C.yellow, 0.42);
  const tailSecondaryStroke = mix(shade(C.yellow, 0.32), C.ink, 0.22);
  const coreBorderStroke = shade(C.yellow, 0.48);
  const midplaneStroke = rgba(shade(C.yellow, 0.5), 0.42);
  const glycoStemStroke = shade(C.purple, 0.24);
  const glycoFill = tint(C.purple, 0.26);

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        {/* Warm hydrophobic core depth gradient */}
        <linearGradient id={coreGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(C.yellow, 0.56)} />
          <stop offset="28%" stopColor={tint(C.yellow, 0.3)} />
          <stop offset="50%" stopColor={mix(C.yellow, C.paperDim, 0.26)} />
          <stop offset="76%" stopColor={tint(C.yellow, 0.22)} />
          <stop offset="100%" stopColor={shade(C.yellow, 0.14)} />
        </linearGradient>

        {/* Upper (extracellular) polar head spherical radial gradient */}
        <radialGradient id={upperHeadGradId} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor={tint(C.blue, 0.42)} />
          <stop offset="55%" stopColor={C.blue} />
          <stop offset="100%" stopColor={shade(C.blue, 0.26)} />
        </radialGradient>

        {/* Lower (cytosolic) polar head spherical radial gradient */}
        <radialGradient id={lowerHeadGradId} cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor={tint(C.teal, 0.38)} />
          <stop offset="55%" stopColor={C.teal} />
          <stop offset="100%" stopColor={shade(C.teal, 0.28)} />
        </radialGradient>

        {/* Sleek mode upper ribbon gradient */}
        <linearGradient id={upperRibbonGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(C.blue, 0.28)} />
          <stop offset="52%" stopColor={C.blue} />
          <stop offset="100%" stopColor={shade(C.blue, 0.24)} />
        </linearGradient>

        {/* Sleek mode lower ribbon gradient */}
        <linearGradient id={lowerRibbonGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={tint(C.teal, 0.24)} />
          <stop offset="52%" stopColor={C.teal} />
          <stop offset="100%" stopColor={shade(C.teal, 0.26)} />
        </linearGradient>

        {/* Cholesterol sterol plaque gradient */}
        <linearGradient id={cholGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(C.yellow, 0.24)} />
          <stop offset="55%" stopColor={mix(C.yellow, C.red, 0.3)} />
          <stop offset="100%" stopColor={shade(mix(C.yellow, C.red, 0.4), 0.18)} />
        </linearGradient>
      </defs>

      {/* Directional Bauhaus drop shadow for each membrane segment */}
      <g>
        {geo.segments.map((seg, idx) => (
          <path
            key={`shadow-${idx}`}
            d={seg.shadowPath}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
        ))}
      </g>

      {/* Warm hydrophobic core bands */}
      <g>
        {geo.segments.map((seg, idx) => (
          <g key={`core-${idx}`}>
            <path
              d={seg.corePath}
              fill={`url(#${coreGradId})`}
              stroke={isSleek ? C.ink : coreBorderStroke}
              strokeWidth={isSleek ? LW.line : LW.hair}
              strokeLinejoin="round"
            />
            {isCutaway && (
              <path
                d={seg.midplanePath}
                fill="none"
                stroke={midplaneStroke}
                strokeWidth={LW.hair}
                strokeDasharray="7 5"
                strokeLinecap="round"
              />
            )}
          </g>
        ))}
      </g>

      {/* Sleek mode: Bauhaus double-ribbon bilayer */}
      {isSleek && (
        <g>
          {geo.segments.map((seg, idx) => (
            <g key={`sleek-${idx}`}>
              <path
                d={seg.upperRibbonPath}
                fill={`url(#${upperRibbonGradId})`}
                stroke={C.ink}
                strokeWidth={LW.line}
                strokeLinejoin="round"
              />
              <path
                d={seg.lowerRibbonPath}
                fill={`url(#${lowerRibbonGradId})`}
                stroke={C.ink}
                strokeWidth={LW.line}
                strokeLinejoin="round"
              />
              {seg.sleekBeads.map((b, bIdx) => (
                <circle
                  key={`bead-${idx}-${bIdx}`}
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill={rgba(C.white, b.leaflet === 'upper' ? GLOSS.alpha + 0.08 : GLOSS.alpha * 0.72)}
                />
              ))}
              {seg.glossPath && (
                <path
                  d={seg.glossPath}
                  fill="none"
                  stroke={rgba(C.white, GLOSS.alpha + 0.16)}
                  strokeWidth={GLOSS.width}
                  strokeLinecap="round"
                />
              )}
            </g>
          ))}
        </g>
      )}

      {/* Molecular mode: hydrophobic tails, cholesterol intercalations, glycolipids, and polar heads */}
      {!isSleek && (
        <g>
          {/* Twin wavy hydrophobic tails */}
          <g fill="none" strokeLinecap="round">
            {geo.phospholipids.map((pl) => (
              <g key={`tails-${pl.id}`}>
                <path
                  d={pl.tail1Path}
                  stroke={depthTone(tailPrimaryStroke, pl.depthOffset)}
                  strokeWidth={isCutaway ? LW.thin : LW.thin - 0.3}
                />
                <path
                  d={pl.tail2Path}
                  stroke={depthTone(tailSecondaryStroke, pl.depthOffset)}
                  strokeWidth={isCutaway ? LW.thin - 0.3 : LW.thin - 0.6}
                />
              </g>
            ))}
          </g>

          {/* Occasional cholesterol sterol plaques nestled between hydrophobic tails */}
          {geo.cholesterols.length > 0 && (
            <g>
              {geo.cholesterols.map((ch) => (
                <g key={ch.id}>
                  <path
                    d={ch.bodyPath}
                    fill={`url(#${cholGradId})`}
                    stroke={C.ink}
                    strokeWidth={LW.hair * 0.85}
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={ch.ohX}
                    cy={ch.ohY}
                    r={ch.ohR}
                    fill={tint(C.red, 0.18)}
                    stroke={C.ink}
                    strokeWidth={1.2}
                  />
                </g>
              ))}
            </g>
          )}

          {/* Extracellular glycolipid carbohydrate chains */}
          {geo.glycolipids.length > 0 && (
            <g>
              {geo.glycolipids.map((gl) => (
                <g key={gl.id}>
                  <path
                    d={gl.stemPath}
                    fill="none"
                    stroke={glycoStemStroke}
                    strokeWidth={LW.hair}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {gl.sugars.map((s, sIdx) => (
                    <circle
                      key={`${gl.id}-s-${sIdx}`}
                      cx={s.x}
                      cy={s.y}
                      r={s.r}
                      fill={glycoFill}
                      stroke={C.ink}
                      strokeWidth={1.3}
                    />
                  ))}
                </g>
              ))}
            </g>
          )}

          {/* Hydrophilic polar heads with crisp Bauhaus ink contour and top-left specular dot */}
          <g>
            {geo.phospholipids.map((pl) => (
              <g key={`head-${pl.id}`}>
                <circle
                  cx={pl.headX}
                  cy={pl.headY}
                  r={pl.headR}
                  fill={`url(#${pl.leaflet === 'upper' ? upperHeadGradId : lowerHeadGradId})`}
                  stroke={C.ink}
                  strokeWidth={pl.isEdgeLipid ? LW.thin + 0.5 : LW.thin}
                />
                <circle
                  cx={pl.glossX}
                  cy={pl.glossY}
                  r={pl.glossR}
                  fill={rgba(C.white, GLOSS.alpha + 0.42)}
                />
              </g>
            ))}
          </g>
        </g>
      )}

      {/* Optional concise Chinese anatomical labels (off by default) */}
      {showLabels && (
        <g
          fontFamily={FONT_CN}
          fontSize={13}
          fontWeight={700}
          fill={C.ink}
          textAnchor="middle"
        >
          <text
            x={geo.labels.extracellular.x}
            y={geo.labels.extracellular.y}
            stroke={rgba(C.paper, 0.88)}
            strokeWidth={4}
            paintOrder="stroke"
          >
            胞外侧
          </text>
          <text
            x={geo.labels.core.x}
            y={geo.labels.core.y}
            stroke={rgba(tint(C.yellow, 0.65), 0.92)}
            strokeWidth={4}
            paintOrder="stroke"
          >
            疏水核
          </text>
          <text
            x={geo.labels.cytosolic.x}
            y={geo.labels.cytosolic.y}
            stroke={rgba(C.paper, 0.88)}
            strokeWidth={4}
            paintOrder="stroke"
          >
            胞质侧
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
