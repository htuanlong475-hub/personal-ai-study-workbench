import { clamp, easeInOutQuad, lerp, px } from '../../../lib/anim';
import {
  PROTEASOME_26S_CONFIG,
  type Proteasome26SState,
} from './proteasome26SConfig';

export type ProteasomeRingRect = {
  index: number;
  kind: 'alpha' | 'beta';
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Proteasome26SGeometry = {
  viewBox: string;
  cx: number;
  cy: number;
  coreRings: ProteasomeRingRect[];
  topCapPath: string;
  botCapPath: string;
  topAtpaseRect: { x: number; y: number; w: number; h: number };
  botAtpaseRect: { x: number; y: number; w: number; h: number };
  chamberRect: { x: number; y: number; w: number; h: number };
  activeBlades: Array<{ points: string }>;
  ubDockPos: { x: number; y: number };
  threadEndY: number;
  cleaveDropY: number;
};

export function computeProteasome26SGeometry(input: {
  width: number;
  height: number;
  state: Proteasome26SState;
  progress: number;
}): Proteasome26SGeometry {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const p = clamp(input.progress, 0, 1);
  const easeP = easeInOutQuad(p);

  const coreW = PROTEASOME_26S_CONFIG.CORE_W;
  const ringH = PROTEASOME_26S_CONFIG.RING_H;
  const ringGap = PROTEASOME_26S_CONFIG.RING_GAP;
  const totalCoreH = ringH * 4 + ringGap * 3;
  const coreTopY = cy - totalCoreH * 0.5;

  const coreRings: ProteasomeRingRect[] = (['alpha', 'beta', 'beta', 'alpha'] as const).map(
    (kind, idx) => ({
      index: idx,
      kind,
      x: cx - coreW * 0.5,
      y: coreTopY + idx * (ringH + ringGap),
      w: coreW,
      h: ringH,
    })
  );

  const capW = PROTEASOME_26S_CONFIG.CAP_W;
  const capH = PROTEASOME_26S_CONFIG.CAP_H;
  const gateOpen =
    input.state === 'recognizing' || input.state === 'unfolding' || input.state === 'cleaving'
      ? lerp(12, 34, easeP)
      : 0;

  const topBaseY = coreTopY - 12;
  const topCapPath = [
    `M ${px(cx - capW * 0.5)} ${px(topBaseY)}`,
    `L ${px(cx - capW * 0.44)} ${px(topBaseY - capH)}`,
    `L ${px(cx - gateOpen - 18)} ${px(topBaseY - capH - 18)}`,
    `L ${px(cx - gateOpen)} ${px(topBaseY - capH + 22)}`,
    `L ${px(cx + gateOpen)} ${px(topBaseY - capH + 22)}`,
    `L ${px(cx + gateOpen + 18)} ${px(topBaseY - capH - 18)}`,
    `L ${px(cx + capW * 0.44)} ${px(topBaseY - capH)}`,
    `L ${px(cx + capW * 0.5)} ${px(topBaseY)}`,
    'Z',
  ].join(' ');

  const botBaseY = coreTopY + totalCoreH + 12;
  const botCapPath = [
    `M ${px(cx - capW * 0.5)} ${px(botBaseY)}`,
    `L ${px(cx + capW * 0.5)} ${px(botBaseY)}`,
    `L ${px(cx + capW * 0.42)} ${px(botBaseY + capH)}`,
    `L ${px(cx + 38)} ${px(botBaseY + capH + 10)}`,
    `L ${px(cx + 22)} ${px(botBaseY + capH - 18)}`,
    `L ${px(cx - 22)} ${px(botBaseY + capH - 18)}`,
    `L ${px(cx - 38)} ${px(botBaseY + capH + 10)}`,
    `L ${px(cx - capW * 0.42)} ${px(botBaseY + capH)}`,
    'Z',
  ].join(' ');

  const topAtpaseRect = { x: cx - coreW * 0.48, y: topBaseY - 38, w: coreW * 0.96, h: 38 };
  const botAtpaseRect = { x: cx - coreW * 0.48, y: botBaseY, w: coreW * 0.96, h: 38 };

  const chamberRect = {
    x: cx - 54,
    y: coreTopY + 18,
    w: 108,
    h: totalCoreH - 36,
  };

  const bladeReach = input.state === 'cleaving' ? lerp(18, 42, easeP) : 22;
  const beta1Y = coreRings[1].y + ringH * 0.5;
  const beta2Y = coreRings[2].y + ringH * 0.5;
  const activeBlades = [
    {
      points: `${px(cx - 54)},${px(beta1Y - 14)} ${px(cx - 54 + bladeReach)},${px(beta1Y)} ${px(cx - 54)},${px(beta1Y + 14)}`,
    },
    {
      points: `${px(cx + 54)},${px(beta1Y - 14)} ${px(cx + 54 - bladeReach)},${px(beta1Y)} ${px(cx + 54)},${px(beta1Y + 14)}`,
    },
    {
      points: `${px(cx - 54)},${px(beta2Y - 14)} ${px(cx - 54 + bladeReach)},${px(beta2Y)} ${px(cx - 54)},${px(beta2Y + 14)}`,
    },
    {
      points: `${px(cx + 54)},${px(beta2Y - 14)} ${px(cx + 54 - bladeReach)},${px(beta2Y)} ${px(cx + 54)},${px(beta2Y + 14)}`,
    },
  ];

  const ubDockPos = { x: cx - capW * 0.3, y: topBaseY - capH - 34 };
  const threadEndY = lerp(topBaseY - capH + 16, cy + 72, easeP);
  const cleaveDropY = botBaseY + capH + lerp(18, 86, easeP);

  return {
    viewBox: `0 0 ${width} ${height}`,
    cx,
    cy,
    coreRings,
    topCapPath,
    botCapPath,
    topAtpaseRect,
    botAtpaseRect,
    chamberRect,
    activeBlades,
    ubDockPos,
    threadEndY,
    cleaveDropY,
  };
}
