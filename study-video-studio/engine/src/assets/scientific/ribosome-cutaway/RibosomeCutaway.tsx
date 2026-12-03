import React from 'react';
import { C, FONT_EN, FONT_MONO, GLOSS, LIGHT, LW } from '../../../theme';
import { depthTone, mix, rgba, shade, tint } from '../../../lib/color';
import {
  RIBOSOME_CUTAWAY_DEFAULTS,
  type RibosomeCutawayProps,
} from './ribosomeCutawayConfig';
import {
  buildRibosomeCutawayGeometry,
  type RibosomeCutawaySubunitTransform,
} from './ribosomeCutawayGeometry';

function formatSubunitTransform(tr: RibosomeCutawaySubunitTransform): string {
  const parts: string[] = [];
  if (Math.abs(tr.tx) > 1e-3 || Math.abs(tr.ty) > 1e-3) {
    parts.push(`translate(${tr.tx.toFixed(2)}, ${tr.ty.toFixed(2)})`);
  }
  if (Math.abs(tr.rotDeg) > 1e-3) {
    parts.push(
      `rotate(${tr.rotDeg.toFixed(2)}, ${tr.pivotX.toFixed(2)}, ${tr.pivotY.toFixed(2)})`
    );
  }
  return parts.join(' ');
}

export const RibosomeCutaway: React.FC<RibosomeCutawayProps> = (props) => {
  const uid = React.useId().replace(/:/g, '');
  const width = props.width ?? RIBOSOME_CUTAWAY_DEFAULTS.width;
  const height = props.height ?? RIBOSOME_CUTAWAY_DEFAULTS.height;
  const variant = props.variant ?? RIBOSOME_CUTAWAY_DEFAULTS.variant;
  const viewMode = props.viewMode ?? RIBOSOME_CUTAWAY_DEFAULTS.viewMode;
  const state = props.state ?? RIBOSOME_CUTAWAY_DEFAULTS.state;
  const showLabels = props.showLabels ?? RIBOSOME_CUTAWAY_DEFAULTS.showLabels;
  const standalone = props.standalone ?? RIBOSOME_CUTAWAY_DEFAULTS.standalone;

  const geo = buildRibosomeCutawayGeometry(props);
  const isCutaway = viewMode === 'cutaway';
  const is80S = variant === '80S';

  // Unique SVG defs IDs scoped to this instance
  const lsuGradId = `${uid}-lsu-grad`;
  const ssuGradId = `${uid}-ssu-grad`;
  const cavityGradId = `${uid}-cavity-grad`;
  const tunnelGradId = `${uid}-tunnel-grad`;
  const dockGradId = `${uid}-dock-grad`;
  const cavityClipId = `${uid}-cavity-clip`;

  // Bauhaus palette anchored strictly to theme tokens
  const lsuBase = is80S ? C.blue : mix(C.blue, C.teal, 0.24);
  const ssuBase = is80S ? C.teal : mix(C.teal, C.yellow, 0.14);
  const dockBase = mix(C.purple, C.blue, 0.35);

  const pocketFill = (key: 'E' | 'P' | 'A'): string => {
    if (key === 'E') return tint(depthTone(C.teal, 0.25), 0.45);
    if (key === 'P') return tint(C.yellow, 0.42);
    return tint(C.purple, 0.48);
  };

  const pocketStroke = (key: 'E' | 'P' | 'A'): string => {
    if (key === 'E') return shade(C.teal, 0.28);
    if (key === 'P') return shade(C.yellow, 0.38);
    return shade(C.purple, 0.26);
  };

  const lsuTf = formatSubunitTransform(geo.lsuTransform);
  const ssuTf = formatSubunitTransform(geo.ssuTransform);

  const lsuLabel = is80S ? '60S' : '50S';
  const ssuLabel = is80S ? '40S' : '30S';

  const content = (
    <g transform={`scale(${geo.scaleX.toFixed(4)}, ${geo.scaleY.toFixed(4)})`}>
      <defs>
        <linearGradient id={lsuGradId} x1="14%" y1="4%" x2="86%" y2="96%">
          <stop offset="0%" stopColor={tint(lsuBase, 0.28)} />
          <stop offset="48%" stopColor={lsuBase} />
          <stop offset="100%" stopColor={shade(lsuBase, 0.3)} />
        </linearGradient>

        <linearGradient id={ssuGradId} x1="16%" y1="6%" x2="84%" y2="96%">
          <stop offset="0%" stopColor={tint(ssuBase, 0.28)} />
          <stop offset="50%" stopColor={ssuBase} />
          <stop offset="100%" stopColor={shade(ssuBase, 0.28)} />
        </linearGradient>

        <radialGradient id={cavityGradId} cx="42%" cy="32%" r="70%">
          <stop offset="0%" stopColor={tint(C.paper, 0.22)} />
          <stop offset="68%" stopColor={C.paperDim} />
          <stop offset="100%" stopColor={shade(C.paperDim, 0.2)} />
        </radialGradient>

        <linearGradient id={tunnelGradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={shade(C.paperDim, 0.28)} />
          <stop offset="50%" stopColor={C.paper} />
          <stop offset="100%" stopColor={shade(C.paperDim, 0.18)} />
        </linearGradient>

        <linearGradient id={dockGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tint(dockBase, 0.24)} />
          <stop offset="55%" stopColor={dockBase} />
          <stop offset="100%" stopColor={shade(dockBase, 0.3)} />
        </linearGradient>

        <clipPath id={cavityClipId}>
          <path d={geo.lsuCavityPath} />
        </clipPath>
      </defs>

      {/* Sec61 / SRP Docking Seat & Extending Polypeptide (docked state) */}
      {state === 'docked' && geo.dockProgress > 0.02 && (
        <g opacity={Math.min(1, geo.dockProgress * 1.3)}>
          {/* Directional drop shadow for dock seat */}
          <path
            d={geo.dockSeatPath}
            transform={`translate(${LIGHT.dx * 0.7}, ${LIGHT.dy * 0.7})`}
            fill={rgba(C.ink, LIGHT.alpha)}
          />
          {/* Membrane docking flanges */}
          <path
            d={geo.dockFlangeLeftPath}
            fill={tint(C.yellow, 0.35)}
            stroke={C.ink}
            strokeWidth={LW.thin}
            strokeLinejoin="round"
          />
          <path
            d={geo.dockFlangeRightPath}
            fill={tint(C.yellow, 0.35)}
            stroke={C.ink}
            strokeWidth={LW.thin}
            strokeLinejoin="round"
          />
          {/* Translocon lumen backing */}
          <path
            d={geo.dockChannelPath}
            fill={shade(C.paperDim, 0.16)}
            stroke={shade(C.ink, 0.25)}
            strokeWidth={LW.hair}
          />
          {/* Sec61 / SRP docking collar */}
          <path
            d={geo.dockSeatPath}
            fill={`url(#${dockGradId})`}
            stroke={C.ink}
            strokeWidth={LW.line}
            strokeLinejoin="round"
          />
          {/* Extending nascent polypeptide through Sec61 pore */}
          <path
            d={geo.dockedPeptidePath}
            fill="none"
            stroke={C.ink}
            strokeWidth={LW.thin + 2}
            strokeLinecap="round"
          />
          <path
            d={geo.dockedPeptidePath}
            fill="none"
            stroke={C.yellow}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
          {geo.dockedBeads.map((b) => (
            <circle
              key={`dock-bead-${b.index}`}
              cx={b.x}
              cy={b.y}
              r={b.r}
              fill={b.index % 2 === 0 ? C.red : C.yellow}
              stroke={C.ink}
              strokeWidth={1.6}
            />
          ))}
        </g>
      )}

      {/* Directional drop shadows (bottom-right Bauhaus ground shadow) */}
      <g>
        <path
          d={geo.ssuOuterPath}
          transform={`${ssuTf} translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />
        <path
          d={geo.lsuOuterPath}
          transform={`${lsuTf} translate(${LIGHT.dx}, ${LIGHT.dy})`}
          fill={rgba(C.ink, LIGHT.alpha)}
        />
      </g>

      {/* Waist mRNA Groove & Subtle Threading Ribbon */}
      <g>
        <path
          d={geo.mrnaRibbonPath}
          fill="none"
          stroke={rgba(C.ink, state === 'dissociated' ? 0.28 : 0.45)}
          strokeWidth={isCutaway ? LW.bold + 2 : LW.bold}
          strokeLinecap="round"
          strokeDasharray={state === 'dissociated' ? '7 6' : undefined}
        />
        <path
          d={geo.mrnaRibbonPath}
          fill="none"
          stroke={isCutaway ? C.yellow : tint(C.yellow, 0.22)}
          strokeWidth={isCutaway ? LW.line : LW.thin}
          strokeLinecap="round"
          strokeDasharray={state === 'dissociated' ? '7 6' : undefined}
        />
      </g>

      {/* SMALL SUBUNIT (40S / 30S) — Lower Head-Body Cradle */}
      <g transform={ssuTf || undefined}>
        <path
          d={geo.ssuOuterPath}
          fill={`url(#${ssuGradId})`}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />

        {/* mRNA Decoding Groove Lip */}
        <path
          d={geo.ssuGroovePath}
          fill="none"
          stroke={shade(ssuBase, 0.36)}
          strokeWidth={isCutaway ? LW.bold : LW.line}
          strokeLinecap="round"
        />
        {isCutaway && (
          <path
            d={geo.ssuDecodingLipPath}
            fill="none"
            stroke={tint(C.paper, 0.2)}
            strokeWidth={LW.hair}
            strokeLinecap="round"
            opacity={0.75}
          />
        )}

        {/* Top-left Bauhaus rim gloss on SSU */}
        <path
          d={geo.ssuGlossPath}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha + 0.08)}
          strokeWidth={GLOSS.width}
          strokeLinecap="round"
        />
      </g>

      {/* LARGE SUBUNIT (60S / 50S) — Upper Crown with CP + L1 & P/L7-L12 Stalks */}
      <g transform={lsuTf || undefined}>
        {/* Main LSU Volume */}
        <path
          d={geo.lsuOuterPath}
          fill={`url(#${lsuGradId})`}
          stroke={C.ink}
          strokeWidth={LW.bold}
          strokeLinejoin="round"
        />

        {/* Iconic stalk contour accents (keeps silhouette crisp at 20% scale) */}
        <path
          d={geo.lsuStalkAccentLeft}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha)}
          strokeWidth={LW.hair}
          strokeLinecap="round"
        />
        <path
          d={geo.lsuStalkAccentRight}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha)}
          strokeWidth={LW.hair}
          strokeLinecap="round"
        />
        {!isCutaway && (
          <path
            d={geo.lsuCrownDetailPath}
            fill="none"
            stroke={rgba(C.white, GLOSS.alpha + 0.05)}
            strokeWidth={LW.thin}
            strokeLinecap="round"
          />
        )}

        {/* CUTAWAY INTERIOR: E / P / A Pockets + PTC + Polypeptide Exit Tunnel */}
        {isCutaway && (
          <g>
            {/* Exit Tunnel spanning from PTC through LSU crown to exitTunnelTip */}
            <path
              d={geo.exitTunnelOuterPath}
              fill={`url(#${tunnelGradId})`}
              stroke={C.ink}
              strokeWidth={LW.thin}
              strokeLinejoin="round"
            />
            <path
              d={geo.exitTunnelInnerPath}
              fill="none"
              stroke={rgba(C.ink, 0.16)}
              strokeWidth={LW.hair}
            />

            {/* Cutaway Recessed Chamber */}
            <path
              d={geo.lsuCavityPath}
              fill={`url(#${cavityGradId})`}
              stroke={C.ink}
              strokeWidth={LW.line}
              strokeLinejoin="round"
            />

            {/* Interior Cavity Wall Shadow clipped cleanly to cavity */}
            <g clipPath={`url(#${cavityClipId})`}>
              <path
                d={geo.lsuInnerWallShadowPath}
                fill={rgba(C.ink, 0.14)}
              />

              {/* E / P / A Three Docking Pockets */}
              {geo.pockets.map((pk) => (
                <g key={pk.key}>
                  <path
                    d={pk.path}
                    fill={pocketFill(pk.key)}
                    stroke={pocketStroke(pk.key)}
                    strokeWidth={LW.thin}
                    strokeLinejoin="round"
                  />
                  <path
                    d={pk.slotPath}
                    fill="none"
                    stroke={rgba(C.ink, 0.16)}
                    strokeWidth={LW.hair}
                    strokeLinecap="round"
                    strokeDasharray="4 4"
                  />
                </g>
              ))}
            </g>

            {/* Nascent Polypeptide Chain threading upward through the Exit Tunnel */}
            {geo.nascentBeads.length > 0 && (
              <g>
                <path
                  d={geo.exitTunnelCenterline}
                  fill="none"
                  stroke={rgba(C.ink, 0.25)}
                  strokeWidth={LW.hair}
                  strokeDasharray="3 3"
                />
                {geo.nascentBeads.map((bead) => (
                  <circle
                    key={`bead-${bead.index}`}
                    cx={bead.x}
                    cy={bead.y}
                    r={bead.r}
                    fill={bead.index % 2 === 0 ? C.yellow : C.red}
                    stroke={C.ink}
                    strokeWidth={1.6}
                  />
                ))}
              </g>
            )}

            {/* PTC Catalytic Core Red Dot */}
            <g>
              <circle
                cx={geo.ptcPoint.x}
                cy={geo.ptcPoint.y}
                r={10.5 + geo.ptcPulse * 2.2}
                fill={rgba(C.red, 0.22 + geo.ptcPulse * 0.14)}
              />
              <circle
                cx={geo.ptcPoint.x}
                cy={geo.ptcPoint.y}
                r={6.2}
                fill={C.red}
                stroke={C.ink}
                strokeWidth={LW.hair}
              />
              <circle
                cx={geo.ptcPoint.x - 1.8}
                cy={geo.ptcPoint.y - 1.8}
                r={1.8}
                fill={tint(C.red, 0.72)}
              />
            </g>
          </g>
        )}

        {/* Top-left Bauhaus specular rim highlight on LSU */}
        <path
          d={geo.lsuGlossPath}
          fill="none"
          stroke={rgba(C.white, GLOSS.alpha + 0.14)}
          strokeWidth={GLOSS.width + 0.8}
          strokeLinecap="round"
        />
      </g>

      {/* Waist mRNA Groove Seam Accent (keeps waist cleft readable in iconic mode too) */}
      <path
        d={geo.mrnaChannelPath}
        fill="none"
        stroke={rgba(C.ink, 0.22)}
        strokeWidth={LW.hair}
        strokeLinecap="round"
      />

      {/* Optional Concise Scientific Labels (default off) */}
      {showLabels && (
        <g
          fontFamily={FONT_MONO}
          fontWeight={700}
          fill={C.ink}
          textAnchor="middle"
        >
          {/* Subunit labels */}
          <text
            x={-118 * geo.lsuScaleX}
            y={-94 * geo.lsuScaleY + geo.lsuTransform.ty}
            fontSize={13}
            fontFamily={FONT_EN}
          >
            {lsuLabel}
          </text>
          <text
            x={-114 * geo.lsuScaleX}
            y={96 * geo.lsuScaleY + geo.ssuTransform.ty}
            fontSize={13}
            fontFamily={FONT_EN}
          >
            {ssuLabel}
          </text>

          {/* mRNA label */}
          <text
            x={146 * geo.lsuScaleX}
            y={23 + (geo.lsuTransform.ty + geo.ssuTransform.ty) * 0.5}
            fontSize={11}
          >
            mRNA
          </text>

          {/* Cutaway internal site labels */}
          {isCutaway && (
            <g transform={lsuTf || undefined}>
              {geo.pockets.map((pk) => (
                <text
                  key={`lbl-${pk.key}`}
                  x={pk.cx}
                  y={pk.cy + 5}
                  fontSize={14}
                >
                  {pk.key}
                </text>
              ))}
              <text
                x={geo.ptcPoint.x + 28 * geo.lsuScaleX}
                y={geo.ptcPoint.y + 4}
                fontSize={10.5}
                fill={shade(C.red, 0.2)}
              >
                PTC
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
