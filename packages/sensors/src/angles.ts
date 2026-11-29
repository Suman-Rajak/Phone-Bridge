/** Pointing direction in degrees: yaw grows to the right, pitch grows upward. */
export type Aim = { yaw: number; pitch: number };

const degrees = 180 / Math.PI;

/** Map any angle difference into [-180, 180) so 359° → 1° is +2°, not −358°. */
export function wrapDegrees(angle: number): number {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}

/**
 * Convert a device orientation quaternion `[x, y, z, w]` to the W3C
 * DeviceOrientation Z-X'-Y'' angles and return the aim. Alpha grows
 * counter-clockwise seen from above, so yaw is its negation.
 */
export function quaternionToAim([x, y, z, w]: readonly number[]): Aim {
  const r01 = 2 * (x * y - z * w);
  const r11 = 1 - 2 * (x * x + z * z);
  const r21 = 2 * (y * z + x * w);
  const alpha = Math.atan2(-r01, r11) * degrees;
  const beta = Math.asin(Math.max(-1, Math.min(1, r21))) * degrees;
  return { yaw: wrapDegrees(-alpha), pitch: beta };
}

/** Convert `deviceorientation` alpha (0–360) and beta to an aim. */
export function eulerToAim(alpha: number, beta: number): Aim {
  return { yaw: wrapDegrees(-alpha), pitch: beta };
}

/** Angular offset of an aim from the recentered aim. */
export function aimOffset(aim: Aim, center: Aim): { dx: number; dy: number } {
  return {
    dx: wrapDegrees(aim.yaw - center.yaw),
    dy: wrapDegrees(aim.pitch - center.pitch),
  };
}
