export {
  defaultPressure,
  inkColors,
  inkWidths,
  pressureFactor,
  speedFactor,
  strokeGeometry,
} from "./stroke.ts";
export type { InkDot, InkPoint, InkSegment, Size, Stroke } from "./stroke.ts";
export { drawStroke, drawStrokes } from "./render.ts";
export type { InkContext } from "./render.ts";
export { InkStore, inkLimits } from "./store.ts";
export type { InkCommand } from "./store.ts";
export { inkBatchMax, inkBatchMs, PointBatcher } from "./batcher.ts";
