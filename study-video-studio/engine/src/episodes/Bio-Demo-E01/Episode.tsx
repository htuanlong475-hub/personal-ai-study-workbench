import React from 'react';
import { C, FONT_MONO, LW } from '../../theme';
import { lerp, px } from '../../lib/anim';
import { mix, rgba, shade, tint } from '../../lib/color';
import {
  BauhausStage,
  Callout45,
  cueWindow,
  sub,
  useElasticTimeline,
  type ElasticTimelineSpec,
} from '../../stage';
import {
  DockLock,
  DuplicateSplit,
  FocusLens,
  ImpactRipple,
  ParticleStream,
  SlashCleave,
  TetherBeam,
  TransferArc,
  easeMechLock,
  easeSnapOut,
  easeWhip,
} from '../../motion';
import {
  CellPanorama,
  ErContinuum,
  LipidBilayer,
  RibosomeCutaway,
  TransmembranePort,
  getCellPanoramaPorts,
  getErContinuumPorts,
} from '../../assets/scientific';
import rawTimeline from './timeline.json';

const timeline = rawTimeline as ElasticTimelineSpec;

/**
 * 信号识别颗粒（SRP）几何构件：非纯矩形按钮，采用包豪斯双结构域钳合轮廓
 * （信号肽疏水结合槽 + GTPase 黄色能量口袋）。
 */
const SrpComplexBadge: React.FC<{ gtpLit?: boolean }> = ({ gtpLit = true }) => (
  <g>
    <path
      d="M -42 -18 C -42 -30, -10 -32, 18 -24 C 42 -16, 48 6, 36 22 C 20 34, -22 30, -38 14 C -44 6, -44 -8, -42 -18 Z"
      fill={C.teal}
      stroke={C.ink}
      strokeWidth={LW.line}
      strokeLinejoin="round"
    />
    <path
      d="M -28 -12 C -14 -18, 10 -16, 22 -8"
      fill="none"
      stroke={tint(C.teal, 0.52)}
      strokeWidth={LW.thin}
      strokeLinecap="round"
    />
    {/* 信号肽嵌合凹槽 */}
    <path
      d="M -36 -4 L -16 -4 L -16 8 L -36 8 Z"
      fill={shade(C.teal, 0.35)}
      stroke={C.ink}
      strokeWidth={LW.hair}
    />
    {/* GTPase 能量口袋 */}
    <circle
      cx={16}
      cy={4}
      r={11}
      fill={gtpLit ? C.yellow : tint(C.paperDim, 0.2)}
      stroke={C.ink}
      strokeWidth={LW.thin}
    />
    <text
      x={16}
      y={8}
      textAnchor="middle"
      fontFamily={FONT_MONO}
      fontSize={10}
      fontWeight={800}
      fill={C.ink}
    >
      GTP
    </text>
  </g>
);

/**
 * V5.0 极速快节奏示范集（Demo-E01 · 共翻译转运）：
 * - 全程使用 Core8 高辨识度细胞器 + Motion V2 词级卡点连招（cueWindow）
 * - 注入 idlePhase 使每帧具备细腻微观生命呼吸感
 */
export const Episode: React.FC = () => {
  const { shot, u, idlePhase } = useElasticTimeline(timeline);
  const sid = shot.shotId;

  // ==================== S01: 细胞全景定位糙面内质网 ====================
  if (sid === 'S01') {
    const enterU = sub(u, 0, 0.24, easeSnapOut);
    const focusU = cueWindow(shot, u, 'focus', 0.34, easeSnapOut, 0.36);
    const zoomEnd = sub(u, 0.78, 1.0, easeWhip);
    const camScale = lerp(0.95, 1.0, enterU) + zoomEnd * 0.08;

    const cellW = 884;
    const cellH = 646;
    const cellCx = 960;
    const cellCy = 466;
    const cellPorts = getCellPanoramaPorts({
      width: cellW,
      height: cellH,
      viewMode: 'cutaway',
      state: focusU > 0.01 ? 'focus-organelle' : 'overview',
      focusTarget: 'er',
      progress: focusU,
      idlePhase,
    });
    const erWorldX = cellCx + cellPorts.erCenter.x;
    const erWorldY = cellCy + cellPorts.erCenter.y;

    const cellElement = (
      <g transform={`translate(${cellCx}, ${cellCy})`}>
        <CellPanorama
          width={cellW}
          height={cellH}
          viewMode="cutaway"
          state={focusU > 0.01 ? 'focus-organelle' : 'overview'}
          focusTarget="er"
          progress={focusU}
          idlePhase={idlePhase}
        />
      </g>
    );

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(${cellCx}, ${cellCy}) scale(${px(camScale, 4)}) translate(${-cellCx}, ${-cellCy})`}
          opacity={px(sub(u, 0, 0.14))}
        >
          {cellElement}

          <FocusLens
            progress={focusU}
            x={erWorldX}
            y={erWorldY}
            r={144}
            dimOpacity={0.44}
            ringColor={C.red}
            zoom={1.16}
          >
            {cellElement}
          </FocusLens>

          {focusU > 0.05 && (
            <ImpactRipple
              progress={cueWindow(shot, u, 'focus', 0.28, easeSnapOut, 0.36)}
              x={erWorldX}
              y={erWorldY}
              radius={156}
              color={C.red}
              secondaryColor={C.yellow}
            />
          )}

          <Callout45
            ax={erWorldX + 32}
            ay={erWorldY - 46}
            side="right"
            rise={48}
            run={72}
            label="糙面内质网 rER"
            color={C.blue}
            progress={sub(u, 0.42, 0.72, easeSnapOut)}
          />
        </g>
      </BauhausStage>
    );
  }

  // ==================== S02–S04: 膜界面单通道精密机制连招 ====================
  if (sid === 'S02' || sid === 'S03' || sid === 'S04') {
    const membraneX = 1060;
    const membraneY = 616;
    const memScale = 1.6;
    const memW = 520 * memScale; // 832
    const memH = 220 * memScale; // 352
    const portW = 260 * memScale; // 416
    const portH = 240 * memScale; // 384

    // 停靠态核糖体中心：旋转 180° 后 exitTunnelTip (-28, +116) 正对 Sec61.ribosomeSeat (1060, 504)
    const dockedRiboX = membraneX + 28; // 1088
    const dockedRiboY = membraneY - 70 * memScale - 116; // 388

    // S02 游离核糖体起点（左上方胞质中）
    const freeRiboX = 640;
    const freeRiboY = 308;

    const camScale =
      sid === 'S02'
        ? lerp(1.04, 1.15, sub(u, 0, 0.32, easeWhip))
        : sid === 'S03'
          ? 1.15
          : lerp(1.15, 1.12, sub(u, 0, 0.3, easeWhip));

    const beamU = sid === 'S02' ? cueWindow(shot, u, 'beam', 0.32, easeSnapOut, 0.42) : 0;
    const dockU = sid === 'S02' ? cueWindow(shot, u, 'dock', 0.28, easeMechLock, 0.82) : 0;
    const transferU =
      sid === 'S03' ? cueWindow(shot, u, 'transfer', 0.42, easeSnapOut, 0.24) : 0;
    const openU =
      sid === 'S03'
        ? cueWindow(shot, u, 'open', 0.24, easeSnapOut, 0.84)
        : sid === 'S04'
          ? 1
          : 0;
    const streamU = sid === 'S04' ? cueWindow(shot, u, 'stream', 0.44, undefined, 0.48) : 0;
    const cleaveU = sid === 'S04' ? cueWindow(shot, u, 'cleave', 0.28, easeSnapOut, 0.86) : 0;

    // 游离状态出口坐标（仅 S02）
    const freeExitX = freeRiboX - 28; // 612
    const freeExitY = freeRiboY + 116; // 424
    const s02PeptideLen = lerp(10, 62, sub(u, 0.06, 0.38, easeSnapOut));

    const sec61State =
      openU <= 0.01 ? 'closed' : openU >= 0.99 ? 'open' : 'transitioning';

    const srpRestX = 832;
    const srpRestY = 468;
    const srpDockTargetX = freeExitX + 4;
    const srpDockTargetY = freeExitY + s02PeptideLen + 4;

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(960, 520) scale(${px(camScale, 4)}) translate(-960, -520)`}
        >
          {/* 内质网腔背景色带（膜下方） */}
          <rect
            x={120}
            y={membraneY + 24}
            width={1680}
            height={360}
            fill={rgba(C.blue, 0.055)}
          />
          <text
            x={1680}
            y={membraneY + 210}
            textAnchor="end"
            fontFamily={FONT_MONO}
            fontSize={16}
            fontWeight={700}
            fill={rgba(C.blue, 0.42)}
          >
            ER LUMEN
          </text>

          {/* 水平磷脂双分子层工作台 + Sec61 易位子 */}
          <g transform={`translate(${membraneX}, ${membraneY})`}>
            <LipidBilayer
              width={memW}
              height={memH}
              viewMode="cutaway"
              detail="molecular"
              state="fluid"
              progress={0.4}
              idlePhase={idlePhase}
              openings={[{ center: 0, width: 204 }]}
            />
            <TransmembranePort
              kind="sec61"
              width={portW}
              height={portH}
              viewMode="cutaway"
              state={sec61State}
              progress={openU}
              idlePhase={idlePhase}
            />
          </g>

          {/* 膜上黄色 SRP 受体（SR）底座 */}
          <g transform={`translate(${membraneX + 178}, ${membraneY - 108})`}>
            <path
              d="M -26 40 L -18 -14 C -16 -24, 16 -24, 18 -14 L 26 40 Z"
              fill={C.yellow}
              stroke={C.ink}
              strokeWidth={LW.line}
              strokeLinejoin="round"
            />
            <circle cx={0} cy={-4} r={7} fill={C.paper} stroke={C.ink} strokeWidth={LW.hair} />
          </g>

          {/* ==================== S02: 信号肽露头 + SRP 牵引扣合 ==================== */}
          {sid === 'S02' && (
            <g>
              {/* mRNA 横向轨道 */}
              <line
                x1={freeRiboX - 210}
                y1={freeRiboY - 20}
                x2={freeRiboX + 210}
                y2={freeRiboY - 20}
                stroke={C.yellow}
                strokeWidth={LW.mid}
                strokeLinecap="round"
              />

              {/* 游离 80S 核糖体 + 探出的新生肽链 & 红色信号肽 */}
              <g transform={`translate(${freeRiboX}, ${freeRiboY}) rotate(180)`}>
                <RibosomeCutaway
                  width={380}
                  height={320}
                  variant="80S"
                  viewMode="cutaway"
                  state="assembled"
                  progress={sub(u, 0.04, 0.45)}
                  idlePhase={idlePhase}
                />
              </g>
              <line
                x1={freeExitX}
                y1={freeExitY - 4}
                x2={freeExitX}
                y2={px(freeExitY + s02PeptideLen - 10)}
                stroke={C.blue}
                strokeWidth={9}
                strokeLinecap="round"
              />
              <polygon
                points={`${freeExitX - 11},${px(freeExitY + s02PeptideLen - 12)} ${freeExitX + 11},${px(freeExitY + s02PeptideLen - 12)} ${freeExitX},${px(freeExitY + s02PeptideLen + 14)}`}
                fill={C.red}
                stroke={C.ink}
                strokeWidth={LW.thin}
                strokeLinejoin="round"
              />

              {/* 认出信号肽：TetherBeam 射出锁定 */}
              <TetherBeam
                progress={beamU}
                from={[srpRestX - 30, srpRestY]}
                to={[freeExitX, freeExitY + s02PeptideLen]}
                color={C.teal}
                lockRadius={26}
              />

              {/* 迎上来精准扣合：DockLock + ImpactRipple */}
              <DockLock
                progress={dockU}
                from={[srpRestX, srpRestY]}
                to={[srpDockTargetX, srpDockTargetY]}
                seamColor={C.yellow}
                seamRadius={42}
                rotateFrom={14}
              >
                <SrpComplexBadge />
              </DockLock>
              <ImpactRipple
                progress={cueWindow(shot, u, 'dock', 0.24, easeSnapOut, 0.84)}
                x={srpDockTargetX}
                y={srpDockTargetY}
                radius={74}
                color={C.teal}
                secondaryColor={C.yellow}
              />

              <Callout45
                ax={freeExitX - 8}
                ay={freeExitY + 34}
                side="left"
                rise={40}
                run={68}
                label="N 端信号肽"
                color={C.red}
                progress={sub(u, 0.16, 0.44, easeSnapOut)}
              />
              <Callout45
                ax={srpDockTargetX + 38}
                ay={srpDockTargetY}
                side="right"
                rise={36}
                run={76}
                label="信号识别颗粒 SRP"
                color={C.teal}
                progress={sub(u, 0.78, 0.98, easeSnapOut)}
              />
            </g>
          )}

          {/* ==================== S03: 转移停靠 + GTP 水解 + Sec61 敞开 ==================== */}
          {sid === 'S03' && (
            <g>
              {/* 核糖体 + 信号肽沿抛物线疾速转移停靠到 Sec61 通道口 */}
              <TransferArc
                progress={transferU}
                from={[freeRiboX, freeRiboY]}
                to={[dockedRiboX, dockedRiboY]}
                arcHeight={-88}
                trailColor={C.yellow}
                showTrail={true}
                showArrivalPing={true}
              >
                <g transform="rotate(180)">
                  <RibosomeCutaway
                    width={380}
                    height={320}
                    variant="80S"
                    viewMode="cutaway"
                    state="assembled"
                    progress={0.85}
                    idlePhase={idlePhase}
                  />
                </g>
                {/* 附着于出口的新生信号肽 */}
                <line
                  x1={-28}
                  y1={112}
                  x2={-28}
                  y2={156}
                  stroke={C.blue}
                  strokeWidth={9}
                  strokeLinecap="round"
                />
                <polygon
                  points="-39,154 -17,154 -28,176"
                  fill={C.red}
                  stroke={C.ink}
                  strokeWidth={LW.thin}
                />
                {/* SRP 随行并在 GTP 水解后撤离 */}
                <g
                  transform={`translate(${px(lerp(-24, 96, sub(u, 0.62, 0.92, easeSnapOut)))}, ${px(lerp(170, 96, sub(u, 0.62, 0.92, easeSnapOut)))})`}
                  opacity={px(1 - sub(u, 0.68, 0.94))}
                >
                  <SrpComplexBadge gtpLit={u < 0.62} />
                </g>
              </TransferArc>

              {/* GTP 水解能量波纹 + Sec61 通道瞬间敞开波纹 */}
              <ImpactRipple
                progress={sub(u, 0.58, 0.84, easeSnapOut)}
                x={membraneX + 178}
                y={membraneY - 112}
                radius={64}
                color={C.yellow}
                secondaryColor={C.red}
              />
              <ImpactRipple
                progress={cueWindow(shot, u, 'open', 0.24, easeSnapOut, 0.84)}
                x={membraneX}
                y={membraneY}
                radius={96}
                color={C.purple}
                secondaryColor={C.teal}
              />

              <Callout45
                ax={membraneX + 76}
                ay={membraneY - 24}
                side="right"
                rise={46}
                run={76}
                label="Sec61 易位子"
                color={C.purple}
                progress={sub(u, 0.45, 0.78, easeSnapOut)}
              />
            </g>
          )}

          {/* ==================== S04: 肽链高速涌入 + 信号肽斜切切除 ==================== */}
          {sid === 'S04' && (
            <g>
              {/* 停靠在 Sec61 上重启翻译的核糖体 */}
              <line
                x1={dockedRiboX - 240}
                y1={dockedRiboY - 20}
                x2={dockedRiboX + 240}
                y2={dockedRiboY - 20}
                stroke={C.yellow}
                strokeWidth={LW.mid}
                strokeLinecap="round"
              />
              <g transform={`translate(${dockedRiboX}, ${dockedRiboY}) rotate(180)`}>
                <RibosomeCutaway
                  width={380}
                  height={320}
                  variant="80S"
                  viewMode="cutaway"
                  state="ratcheting"
                  progress={sub(u, 0.04, 0.85)}
                  idlePhase={idlePhase}
                />
              </g>

              {/* 穿膜肽链流涌入内质网腔 */}
              <ParticleStream
                progress={streamU}
                from={[membraneX, membraneY - 102]}
                throat={[membraneX, membraneY]}
                to={[membraneX, membraneY + 175]}
                count={20}
                seed={404}
                color={C.blue}
                secondaryColor={C.teal}
                spreadIn={14}
                throatWidth={7}
                spreadOut={38}
                particleRadius={5.2}
                trails={true}
              />

              {/* 主多肽链延伸并在腔内信号肽酶处利落斜切 */}
              {(() => {
                const chainEndY = lerp(membraneY - 20, membraneY + 128, sub(u, 0.08, 0.72, easeSnapOut));
                const cleaveSiteY = membraneY + 96;
                return (
                  <g>
                    <line
                      x1={membraneX}
                      y1={dockedRiboY + 112}
                      x2={membraneX}
                      y2={px(Math.min(chainEndY, cleaveSiteY - 4))}
                      stroke={C.blue}
                      strokeWidth={10}
                      strokeLinecap="round"
                    />
                    {chainEndY > cleaveSiteY - 6 && (
                      <SlashCleave
                        progress={cleaveU}
                        x={membraneX}
                        y={cleaveSiteY}
                        angleDeg={-34}
                        bladeLength={118}
                        splitDistance={34}
                        bladeColor={C.red}
                        leftPart={
                          <g>
                            <line
                              x1={membraneX}
                              y1={cleaveSiteY}
                              x2={membraneX}
                              y2={px(chainEndY)}
                              stroke={C.blue}
                              strokeWidth={9}
                              strokeLinecap="round"
                            />
                            <polygon
                              points={`${membraneX - 11},${px(chainEndY - 2)} ${membraneX + 11},${px(chainEndY - 2)} ${membraneX},${px(chainEndY + 22)}`}
                              fill={C.red}
                              stroke={C.ink}
                              strokeWidth={LW.thin}
                            />
                          </g>
                        }
                        rightPart={
                          <circle
                            cx={membraneX}
                            cy={cleaveSiteY - 10}
                            r={7}
                            fill={C.blue}
                            stroke={C.ink}
                            strokeWidth={LW.hair}
                          />
                        }
                      />
                    )}
                  </g>
                );
              })()}

              {/* 腔内紫色彩色信号肽酶标记 */}
              <g transform={`translate(${membraneX - 66}, ${membraneY + 96})`} opacity={px(sub(u, 0.6, 0.85))}>
                <polygon
                  points="-18,-14 26,0 -18,14"
                  fill={C.purple}
                  stroke={C.ink}
                  strokeWidth={LW.thin}
                  strokeLinejoin="round"
                />
              </g>
              <Callout45
                ax={membraneX - 66}
                ay={membraneY + 96}
                side="left"
                up={false}
                rise={36}
                run={68}
                label="信号肽酶切除"
                color={C.red}
                progress={sub(u, 0.68, 0.96, easeSnapOut)}
              />
            </g>
          )}
        </g>
      </BauhausStage>
    );
  }

  // ==================== S05: 同轨道 mRNA 多聚核糖体成倍复制并发 ====================
  if (sid === 'S05') {
    const camScale = lerp(1.12, 0.96, sub(u, 0, 0.34, easeWhip));
    const dupU = cueWindow(shot, u, 'dup', 0.38, easeMechLock, 0.62);

    const memScale = 1.25;
    const tileW = 520 * memScale; // 650
    const tileH = 220 * memScale; // 275
    const portW = 260 * memScale; // 325
    const portH = 240 * memScale; // 300
    const memY = 618;

    const sec1X = 665;
    const sec2X = 1255; // 差值 590px，无缝拼接两段脂双层（236 * 1.25 * 2 = 590）
    const ribo1X = sec1X + 28; // 693
    const riboY = memY - 70 * memScale - 116; // 414.5
    const mrnaY = riboY - 20; // 394.5

    return (
      <BauhausStage timeline={timeline}>
        <g
          transform={`translate(960, 500) scale(${px(camScale, 4)}) translate(-960, -500)`}
        >
          {/* 内质网腔底色带 */}
          <rect
            x={260}
            y={memY + 20}
            width={1400}
            height={300}
            fill={rgba(C.blue, 0.055)}
          />

          {/* 双通道无缝脂双层膜工作台 */}
          {[sec1X, sec2X].map((sx, idx) => (
            <g key={idx} transform={`translate(${sx}, ${memY})`}>
              <LipidBilayer
                width={tileW}
                height={tileH}
                viewMode="cutaway"
                detail="molecular"
                state="fluid"
                progress={0.45}
                idlePhase={idlePhase}
                openings={[{ center: 0, width: 162 }]}
              />
              <TransmembranePort
                kind="sec61"
                width={portW}
                height={portH}
                viewMode="cutaway"
                state={idx === 0 || dupU > 0.35 ? 'open' : 'closed'}
                progress={idx === 0 ? 1 : sub(dupU, 0.35, 0.85)}
                idlePhase={idlePhase}
              />
            </g>
          ))}

          {/* 贯穿全场的连续 mRNA 轨道 */}
          <line
            x1={350}
            y1={mrnaY}
            x2={1570}
            y2={mrnaY}
            stroke={C.ink}
            strokeWidth={LW.heavy + 1}
            strokeLinecap="round"
          />
          <line
            x1={350}
            y1={mrnaY}
            x2={1570}
            y2={mrnaY}
            stroke={C.yellow}
            strokeWidth={LW.mid + 1}
            strokeLinecap="round"
          />

          {/* 核糖体 + 穿膜新生肽链在 mRNA 上成倍复制展开 */}
          <DuplicateSplit
            progress={dupU}
            offset={[sec2X - sec1X, 0]}
            symmetric={false}
            origin={[ribo1X, mrnaY]}
            bridgeColor={C.teal}
            showBridge={true}
          >
            <g>
              <g transform={`translate(${ribo1X}, ${riboY}) rotate(180)`}>
                <RibosomeCutaway
                  width={380}
                  height={320}
                  variant="80S"
                  viewMode="cutaway"
                  state="ratcheting"
                  progress={u}
                  idlePhase={idlePhase}
                />
              </g>
              {/* 穿膜进入腔内的新生多肽珠链 */}
              <line
                x1={sec1X}
                y1={riboY + 114}
                x2={sec1X}
                y2={memY + 132}
                stroke={C.blue}
                strokeWidth={9}
                strokeLinecap="round"
              />
              {[0, 1, 2, 3, 4].map((bIdx) => (
                <circle
                  key={bIdx}
                  cx={sec1X + Math.sin(bIdx * 1.4 + idlePhase * Math.PI * 2) * 5}
                  cy={memY + 52 + bIdx * 20}
                  r={5.2}
                  fill={bIdx % 2 === 0 ? C.blue : C.teal}
                  stroke={C.ink}
                  strokeWidth={LW.hairline}
                />
              ))}
            </g>
          </DuplicateSplit>

          {/* 右侧通道激活后同步涌入粒子流 */}
          {dupU > 0.55 && (
            <ParticleStream
              progress={sub(u, 0.72, 1.0)}
              from={[sec2X, memY - 82]}
              throat={[sec2X, memY]}
              to={[sec2X, memY + 145]}
              count={14}
              seed={505}
              color={C.blue}
              secondaryColor={C.teal}
              spreadIn={12}
              throatWidth={6}
              spreadOut={30}
              particleRadius={4.6}
            />
          )}

          <Callout45
            ax={sec2X + 28}
            ay={riboY - 68}
            side="right"
            rise={42}
            run={72}
            label="多聚核糖体并发"
            color={C.teal}
            progress={sub(u, 0.66, 0.96, easeSnapOut)}
          />
        </g>
      </BauhausStage>
    );
  }

  // ==================== S06: ErContinuum 腔内折叠打包 & 跨膜锚定收束 ====================
  const budU = cueWindow(shot, u, 'bud', 0.42, easeSnapOut, 0.4);
  const erScale = 1.8;
  const erCx = 890;
  const erCy = 466;
  const erPorts = getErContinuumPorts({
    width: 480 * erScale,
    height: 280 * erScale,
    viewMode: 'cutaway',
    state: 'budding',
    progress: budU,
    idlePhase,
  });

  const lumenX = erCx + erPorts.rerLumenCenter.x;
  const lumenY = erCy + erPorts.rerLumenCenter.y;
  const budWorldX = erCx + erPorts.vesicleBudPort.x;
  const budWorldY = erCy + erPorts.vesicleBudPort.y;
  const tmX = erCx + 58;
  const tmY = erCy - 124;

  return (
    <BauhausStage timeline={timeline}>
      <g
        transform={`translate(960, 470) scale(${px(lerp(1.04, 1.0, sub(u, 0, 0.4, easeWhip)), 4)}) translate(-960, -470)`}
      >
        {/* 核心内质网连续体：左侧核膜-粗面内质网 → 右侧光面管网出芽 */}
        <g transform={`translate(${erCx}, ${erCy})`}>
          <ErContinuum
            width={480 * erScale}
            height={280 * erScale}
            viewMode="cutaway"
            state="budding"
            progress={budU}
            idlePhase={idlePhase}
          />
        </g>

        {/* 腔内折叠蛋白沿腔室向右侧 COPII 出芽口汇聚打包 */}
        <TransferArc
          progress={budU}
          from={[lumenX, lumenY]}
          to={[budWorldX - 24, budWorldY]}
          arcHeight={-46}
          trailColor={C.teal}
          showTrail={true}
          showArrivalPing={true}
        >
          <g>
            <circle cx={-7} cy={-4} r={7.5} fill={C.blue} stroke={C.ink} strokeWidth={LW.thin} />
            <circle cx={6} cy={-2} r={7} fill={C.teal} stroke={C.ink} strokeWidth={LW.thin} />
            <circle cx={0} cy={7} r={7} fill={mix(C.blue, C.teal, 0.5)} stroke={C.ink} strokeWidth={LW.thin} />
          </g>
        </TransferArc>

        <ImpactRipple
          progress={sub(u, 0.62, 0.94, easeSnapOut)}
          x={budWorldX}
          y={budWorldY}
          radius={72}
          color={C.yellow}
          secondaryColor={C.teal}
        />

        {/* 半途嵌入内质网膜的跨膜蛋白锚定段（红色疏水锚定柱） */}
        <g transform={`translate(${tmX}, ${tmY})`} opacity={px(sub(u, 0.2, 0.55))}>
          <rect
            x={-9}
            y={-26}
            width={18}
            height={52}
            rx={6}
            fill={C.red}
            stroke={C.ink}
            strokeWidth={LW.thin}
          />
          <circle cx={0} cy={-32} r={8} fill={C.purple} stroke={C.ink} strokeWidth={LW.thin} />
        </g>

        <Callout45
          ax={tmX}
          ay={tmY - 32}
          side="left"
          up={true}
          rise={44}
          run={76}
          label="跨膜蛋白锚定留膜"
          color={C.red}
          progress={sub(u, 0.48, 0.82, easeSnapOut)}
        />
        <Callout45
          ax={budWorldX + 12}
          ay={budWorldY}
          side="right"
          up={true}
          rise={48}
          run={76}
          label="腔内折叠与出芽打包"
          color={C.teal}
          progress={sub(u, 0.36, 0.72, easeSnapOut)}
        />
      </g>
    </BauhausStage>
  );
};
