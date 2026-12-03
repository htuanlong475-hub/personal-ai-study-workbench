import React from 'react';
import { px } from '../../../lib/anim';

export type CamZoomStageProps = {
  /** 缩放倍率（1 = 原尺寸） */
  scale?: number;
  /** 水平平移（px） */
  tx?: number;
  /** 垂直平移（px） */
  ty?: number;
  /** 缩放中心 X（默认 960） */
  pivotX?: number;
  /** 缩放中心 Y（默认 480） */
  pivotY?: number;
  children: React.ReactNode;
};

/**
 * 跨镜通用纯函数推拉镜与平移舞台容器（CUSTOM-CAM-ZOOM-STAGE）
 * 无内部帧状态，完全由外部 progress 插值驱动，保证帧可复现与零抖动。
 */
export const CamZoomStage: React.FC<CamZoomStageProps> = ({
  scale = 1,
  tx = 0,
  ty = 0,
  pivotX = 960,
  pivotY = 480,
  children,
}) => {
  const transform = `translate(${px(pivotX + tx)}, ${px(pivotY + ty)}) scale(${px(scale, 4)}) translate(${px(-pivotX)}, ${px(-pivotY)})`;
  return <g transform={transform}>{children}</g>;
};
