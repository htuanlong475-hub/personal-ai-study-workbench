import React from 'react';
import { C, FONT_CN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { depthTone, mix, rgba, shade, tint } from '../../../lib/color';
import {
  TRANSMEMBRANE_PORT_DEFAULTS,
  type TransmembranePortProps,
} from './transmembranePortConfig';
import { buildTransmembranePortGeometry } from './transmembranePortGeometry';

export const TransmembranePort: React.FC<TransmembranePortProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const kind = props.kind ?? TRANSMEMBRANE_PORT_DEFAULTS.kind;
  const viewMode = props.viewMode ?? TRANSMEMBRANE_PORT_DEFAULTS.viewMode;
  const showLabels = props.showLabels ?? TRANSMEMBRANE_PORT_DEFAULTS.showLabels;
  const standalone = props.standalone ?? TRANSMEMBRANE_PORT_DEFAULTS.standalone;
  const width = props.width ?? TRANSMEMBRANE_PORT_DEFAULTS.width;
  const height = props.height ?? TRANSMEMBRANE_PORT_DEFAULTS.height;

  const geo = buildTransmembranePortGeometry(props);
  const isCutaway = viewMode === 'cutaway';

  // Unique SVG definition IDs scoped by React.useId()
  const bodyGradId = `${uid}-body`;
  const altBodyGradId = `${uid}-alt-body`;
  const backGradId = `${uid}-back`;
  const poreGradId = `${uid}-pore`;
  const plugGradId = `${uid}-plug`;
  const pocketGlowId = `${uid}-pocket`;

  // Bauhaus palette per structural family (derived strictly from theme C)
  const primaryColor =
    kind === 'ion-channel' ? C.teal : kind === 'carrier' ? C.blue : C.purple;
  const secondaryColor =
    kind === 'carrier' ? mix(C.blue, C.teal, 0.36) : mix(primaryColor, C.blue, 0.18);
  const poreDeep = shade(mix(primaryColor, C.blue, 0.45), 0.56);
  const poreMid = shade(primaryColor, 0.32);

  const content = (
    <g transform={`scale(${geo.scaleX}, ${geo.scaleY})`}>
      <defs>
        <linearGradient id={bodyGradId} x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stopColor={tint(primaryColor, 0.34)} />
          <stop offset="48%" stopColor={primaryColor} />
          <stop offset="100%" stopColor={shade(primaryColor, 0.34)} />
        </linearGradient>

        <linearGradient id={altBodyGradId} x1="12%" y1="6%" x2="88%" y2="94%">
          <stop offset="0%" stopColor={tint(secondaryColor, 0.32)} />
          <stop offset="50%" stopColor={secondaryColor} />
          <stop offset="100%" stopColor={shade(secondaryColor, 0.34)} />
        </linearGradient>

        <linearGradient id={backGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={depthTone(primaryColor, 0.42)} />
          <stop offset="100%" stopColor={shade(primaryColor, 0.48)} />
        </linearGradient>

        <linearGradient id={poreGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={poreDeep} />
          <stop offset="50%" stopColor={poreMid} />
          <stop offset="100%" stopColor={poreDeep} />
        </linearGradient>

        <linearGradient id={plugGradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={tint(C.red, 0.34)} />
          <stop offset="52%" stopColor={C.red} />
          <stop offset="100%" stopColor={shade(C.red, 0.32)} />
        </linearGradient>

        <radialGradient id={pocketGlowId} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor={rgba(C.yellow, 0.68)} />
          <stop offset="65%" stopColor={rgba(C.yellow, 0.22)} />
          <stop offset="100%" stopColor={rgba(C.yellow, 0)} />
        </radialGradient>
      </defs>

      {/* ==================== 1. ION CHANNEL ==================== */}
      {kind === 'ion-channel' && geo.ionChannel && (
        <g>
          {/* Directional drop shadow */}
          <path
            d={geo.ionChannel.backBarrelPath}
            transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />

          {/* Volumetric rear barrel shell */}
          <path
            d={geo.ionChannel.backBarrelPath}
            fill={`url(#${backGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />

          {/* Recessed central conductive pore & vestibule */}
          <path
            d={geo.ionChannel.poreLumenPath}
            fill={`url(#${poreGradId})`}
            stroke={shade(C.teal, 0.52)}
            strokeWidth={LW.hair}
          />

          {/* Luminous ion-conduction beam when gate opens */}
          {geo.ionChannel.gateOpen > 0.1 && (
            <line
              x1={0}
              y1={-72}
              x2={0}
              y2={72}
              stroke={rgba(C.yellow, 0.24 * geo.ionChannel.gateOpen)}
              strokeWidth={10}
              strokeLinecap="round"
            />
          )}

          {/* Lower activation gate crossing helices (S6/M2 jaws) */}
          <path
            d={geo.ionChannel.leftGateHelixPath}
            fill={`url(#${altBodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />
          <path
            d={geo.ionChannel.rightGateHelixPath}
            fill={`url(#${altBodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />

          {/* Sculpted left & right transmembrane barrel subunits */}
          <path
            d={geo.ionChannel.leftWallPath}
            fill={`url(#${bodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinejoin="round"
          />
          <path
            d={geo.ionChannel.rightWallPath}
            fill={`url(#${bodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinejoin="round"
          />

          {/* Cutaway transmembrane α-helix bundle ribs & selectivity filter */}
          {isCutaway && (
            <g>
              {geo.ionChannel.leftHelixRibs.map((d, i) => (
                <path
                  key={`lrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(tint(C.teal, 0.45), 0.55)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}
              {geo.ionChannel.rightHelixRibs.map((d, i) => (
                <path
                  key={`rrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(shade(C.teal, 0.42), 0.45)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}

              {/* Carbonyl oxygen selectivity-filter bars */}
              {geo.ionChannel.filterBars.map((bar, idx) => (
                <g key={`flt-${idx}`}>
                  <line
                    x1={-bar.xOuter}
                    y1={bar.y}
                    x2={-bar.xInner}
                    y2={bar.y}
                    stroke={C.yellow}
                    strokeWidth={LW.thin}
                    strokeLinecap="round"
                  />
                  <line
                    x1={bar.xInner}
                    y1={bar.y}
                    x2={bar.xOuter}
                    y2={bar.y}
                    stroke={C.yellow}
                    strokeWidth={LW.thin}
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
          )}

          {/* Hydrated ions traversing the open selectivity filter */}
          {geo.ionChannel.ions.map((ion, idx) => (
            <g key={`ion-${idx}`} opacity={ion.alpha}>
              <circle cx={ion.x} cy={ion.y} r={ion.r * 1.9} fill={rgba(C.yellow, 0.34)} />
              <circle
                cx={ion.x}
                cy={ion.y}
                r={ion.r}
                fill={C.yellow}
                stroke={C.ink}
                strokeWidth={1.6}
              />
              <circle cx={ion.x - 1.1} cy={ion.y - 1.1} r={ion.r * 0.32} fill={C.white} />
            </g>
          ))}

          {/* Top-left Bauhaus rim gloss */}
          {geo.ionChannel.glossPaths.map((d, i) => (
            <path
              key={`gloss-${i}`}
              d={d}
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha + 0.14)}
              strokeWidth={GLOSS.width + 0.6}
              strokeLinecap="round"
            />
          ))}

          {/* Optional concise Chinese/scientific labels */}
          {showLabels && (
            <g fontFamily={FONT_CN} fontSize={12} fontWeight={700} fill={C.ink} textAnchor="middle">
              <text x={0} y={-90}>选择性滤器</text>
              <text x={0} y={102}>激活闸门</text>
            </g>
          )}
        </g>
      )}

      {/* ==================== 2. CARRIER (ROCKER-SWITCH) ==================== */}
      {kind === 'carrier' && geo.carrier && (
        <g>
          {/* Drop shadow beneath both rocking lobes */}
          <g transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`} opacity={LIGHT.alpha}>
            <path d={geo.carrier.backBridgePath} fill={C.ink} />
            <g transform={geo.carrier.leftTransform}>
              <path d={geo.carrier.leftLobePath} fill={C.ink} />
            </g>
            <g transform={geo.carrier.rightTransform}>
              <path d={geo.carrier.rightLobePath} fill={C.ink} />
            </g>
          </g>

          {/* Rear transmembrane hinge bridge & alternating cavity depth */}
          <path
            d={geo.carrier.backBridgePath}
            fill={`url(#${backGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />
          <path d={geo.carrier.cavityGlowPath} fill={`url(#${poreGradId})`} />

          {/* Central substrate binding pocket cradle (locks brightly at occluded progress = 0.5) */}
          <circle
            cx={0}
            cy={0}
            r={geo.carrier.pocketRadius * 1.45}
            fill={`url(#${pocketGlowId})`}
            opacity={0.45 + geo.carrier.occludedFactor * 0.55}
          />
          <polygon
            points={`0,${-geo.carrier.pocketRadius * 0.72} ${geo.carrier.pocketRadius * 0.72},0 0,${geo.carrier.pocketRadius * 0.72} ${-geo.carrier.pocketRadius * 0.72},0`}
            fill={rgba(C.yellow, 0.22 + geo.carrier.occludedFactor * 0.42)}
            stroke={mix(C.yellow, C.white, geo.carrier.occludedFactor * 0.35)}
            strokeWidth={LW.thin}
            strokeLinejoin="round"
          />

          {/* Left rocking N-domain lobe */}
          <g transform={geo.carrier.leftTransform}>
            <path
              d={geo.carrier.leftLobePath}
              fill={`url(#${bodyGradId})`}
              stroke={C.ink}
              strokeWidth={LW.bold}
              strokeLinejoin="round"
            />
            {isCutaway &&
              geo.carrier.leftHelixRibs.map((d, i) => (
                <path
                  key={`clrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(tint(C.blue, 0.48), 0.52)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}
            <path
              d={geo.carrier.leftGlossPath}
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha + 0.15)}
              strokeWidth={GLOSS.width + 0.6}
              strokeLinecap="round"
            />
          </g>

          {/* Right rocking C-domain lobe */}
          <g transform={geo.carrier.rightTransform}>
            <path
              d={geo.carrier.rightLobePath}
              fill={`url(#${altBodyGradId})`}
              stroke={C.ink}
              strokeWidth={LW.bold}
              strokeLinejoin="round"
            />
            {isCutaway &&
              geo.carrier.rightHelixRibs.map((d, i) => (
                <path
                  key={`crrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(shade(secondaryColor, 0.42), 0.45)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}
            <path
              d={geo.carrier.rightGlossPath}
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha + 0.1)}
              strokeWidth={GLOSS.width}
              strokeLinecap="round"
            />
          </g>

          {/* Optional concise label */}
          {showLabels && (
            <g fontFamily={FONT_CN} fontSize={12} fontWeight={700} fill={C.ink} textAnchor="middle">
              <text x={0} y={-92}>结合口袋</text>
            </g>
          )}
        </g>
      )}

      {/* ==================== 3. SEC61 TRANSLOCON ==================== */}
      {kind === 'sec61' && geo.sec61 && (
        <g>
          {/* Directional drop shadow */}
          <g transform={`translate(${LIGHT.dx}, ${LIGHT.dy})`} opacity={LIGHT.alpha}>
            <path d={geo.sec61.backHourglassPath} fill={C.ink} />
            <g transform={geo.sec61.lateralGateTransform}>
              <path d={geo.sec61.lateralGatePath} fill={C.ink} />
            </g>
          </g>

          {/* Rear hourglass translocon body */}
          <path
            d={geo.sec61.backHourglassPath}
            fill={`url(#${backGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />

          {/* Recessed hourglass pore lumen */}
          <path
            d={geo.sec61.poreLumenPath}
            fill={`url(#${poreGradId})`}
            stroke={shade(C.purple, 0.5)}
            strokeWidth={LW.hair}
          />

          {/* Lateral gate opening cleft with warm lipid-partitioning seam */}
          <path
            d={geo.sec61.lateralGateCleftPath}
            fill={mix(C.paperDim, C.yellow, 0.25 + geo.sec61.openFactor * 0.45)}
            stroke={shade(C.yellow, 0.35)}
            strokeWidth={LW.hair}
          />

          {/* Left sculpted clamshell subunit */}
          <path
            d={geo.sec61.leftWallPath}
            fill={`url(#${bodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinejoin="round"
          />

          {/* Right core wall */}
          <path
            d={geo.sec61.rightCorePath}
            fill={`url(#${bodyGradId})`}
            stroke={C.ink}
            strokeWidth={LW.bold}
            strokeLinejoin="round"
          />

          {/* Pivoting right lateral gate (TM2b/TM7) */}
          <g transform={geo.sec61.lateralGateTransform}>
            <path
              d={geo.sec61.lateralGatePath}
              fill={`url(#${altBodyGradId})`}
              stroke={C.ink}
              strokeWidth={LW.bold}
              strokeLinejoin="round"
            />
            <path
              d="M 10 10 C 14 28, 14 54, 8 78"
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha)}
              strokeWidth={GLOSS.width - 0.5}
              strokeLinecap="round"
            />
          </g>

          {/* Cutaway α-helix ribs & central hydrophobic pore ring */}
          {isCutaway && (
            <g>
              {geo.sec61.leftHelixRibs.map((d, i) => (
                <path
                  key={`slrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(tint(C.purple, 0.46), 0.52)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}
              {geo.sec61.rightHelixRibs.map((d, i) => (
                <path
                  key={`srrib-${i}`}
                  d={d}
                  fill="none"
                  stroke={rgba(shade(C.purple, 0.4), 0.45)}
                  strokeWidth={LW.thin}
                  strokeLinecap="round"
                />
              ))}

              {/* Central pore ring hydrophobic constriction residues */}
              {geo.sec61.poreRingNodes.map((n, idx) => (
                <circle
                  key={`pring-${idx}`}
                  cx={n.x}
                  cy={n.y}
                  r={4.2}
                  fill={tint(C.yellow, 0.25)}
                  stroke={C.ink}
                  strokeWidth={1.8}
                />
              ))}
            </g>
          )}

          {/* Top concave ribosome docking saddle rim */}
          <path
            d={geo.sec61.ribosomeSeatArcPath}
            fill="none"
            stroke={tint(C.purple, 0.55)}
            strokeWidth={LW.thin}
            strokeDasharray="6 4"
            strokeLinecap="round"
          />

          {/* Hydrophobic plug hinge tether + movable coral-red plug helix */}
          <path
            d={geo.sec61.plugTetherPath}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
          <g transform={geo.sec61.plugTransform}>
            <rect
              x={-16}
              y={-8}
              width={32}
              height={16}
              rx={8}
              fill={`url(#${plugGradId})`}
              stroke={C.ink}
              strokeWidth={LW.line}
            />
            <path
              d="M -10 -3.5 L 8 -3.5"
              stroke={rgba(C.white, GLOSS.alpha + 0.16)}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
          </g>

          {/* Top-left Bauhaus rim gloss */}
          {geo.sec61.glossPaths.map((d, i) => (
            <path
              key={`sgloss-${i}`}
              d={d}
              fill="none"
              stroke={rgba(C.white, GLOSS.alpha + 0.14)}
              strokeWidth={GLOSS.width + 0.6}
              strokeLinecap="round"
            />
          ))}

          {/* Optional concise labels */}
          {showLabels && (
            <g fontFamily={FONT_CN} fontSize={12} fontWeight={700} fill={C.ink}>
              <text x={0} y={-90} textAnchor="middle" fontFamily={FONT_MONO}>
                Sec61
              </text>
              <text x={96} y={6} textAnchor="start">
                侧向门
              </text>
            </g>
          )}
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
