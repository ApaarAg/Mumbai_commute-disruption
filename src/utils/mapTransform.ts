export const MIN_MAP_SCALE = 0.8;
export const MAX_MAP_SCALE = 2.5;

export interface MapPan {
  x: number;
  y: number;
}

export const clampMapScale = (scale: number): number =>
  Math.min(MAX_MAP_SCALE, Math.max(MIN_MAP_SCALE, scale));

export const zoomMapAtPoint = (
  currentScale: number,
  pan: MapPan,
  nextScale: number,
  point: MapPan,
): MapPan => {
  const scaleRatio = nextScale / currentScale;
  return {
    x: point.x - (point.x - pan.x) * scaleRatio,
    y: point.y - (point.y - pan.y) * scaleRatio,
  };
};
