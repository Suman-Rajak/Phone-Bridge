import type { InkPoint, Stroke } from "./stroke.ts";

/** The ink messages from the protocol, without their envelope. */
export type InkCommand =
  | { type: "ink.begin"; strokeId: string; color: string; baseWidth: number }
  | { type: "ink.points"; strokeId: string; pts: readonly InkPoint[] }
  | { type: "ink.end"; strokeId: string }
  | { type: "ink.undo" }
  | { type: "ink.clear" };

/** Bounds on what a peer can make this device keep in memory. */
export const inkLimits = {
  surfaces: 200,
  strokesPerSurface: 500,
  pointsPerStroke: 5000,
};

/**
 * Strokes per drawing surface (one per slide, plus the whiteboard). Undo and
 * clear act on the surface named with the command. Both devices run the same
 * commands through a store, so the phone's view matches the laptop's.
 */
export class InkStore {
  private readonly surfaces = new Map<string, Stroke[]>();
  private readonly active = new Map<string, Stroke[]>();
  private readonly listeners = new Set<() => void>();
  /** Increases on every visible change. */
  version = 0;

  /** Apply one command to a surface. Returns whether anything changed. */
  apply(command: InkCommand, surface: string | null): boolean {
    let changed = false;
    switch (command.type) {
      case "ink.begin": {
        if (!surface || this.active.has(command.strokeId)) break;
        let list = this.surfaces.get(surface);
        if (!list) {
          if (this.surfaces.size >= inkLimits.surfaces) break;
          list = [];
          this.surfaces.set(surface, list);
        }
        if (list.length >= inkLimits.strokesPerSurface) break;
        list.push({
          id: command.strokeId,
          color: command.color,
          baseWidth: command.baseWidth,
          points: [],
        });
        this.active.set(command.strokeId, list);
        changed = true;
        break;
      }
      case "ink.points": {
        const stroke = this.active.get(command.strokeId)?.at(-1);
        // Only the newest stroke on a surface can still grow.
        if (stroke?.id !== command.strokeId) break;
        const room = inkLimits.pointsPerStroke - stroke.points.length;
        if (room <= 0) break;
        stroke.points.push(...command.pts.slice(0, room));
        changed = true;
        break;
      }
      case "ink.end":
        this.active.delete(command.strokeId);
        break;
      case "ink.undo": {
        const removed = surface ? this.surfaces.get(surface)?.pop() : undefined;
        if (removed) {
          this.active.delete(removed.id);
          changed = true;
        }
        break;
      }
      case "ink.clear": {
        const list = surface ? this.surfaces.get(surface) : undefined;
        if (list?.length) {
          for (const stroke of list) this.active.delete(stroke.id);
          list.length = 0;
          changed = true;
        }
        break;
      }
    }
    if (changed) this.notify();
    return changed;
  }

  /** Strokes on a surface, oldest first. */
  strokes(surface: string | null): readonly Stroke[] {
    return (surface && this.surfaces.get(surface)) || [];
  }

  /** Whether a stroke may still receive points. */
  isActive(strokeId: string): boolean {
    return this.active.has(strokeId);
  }

  /** Forget every surface, for a new deck or a new phone. */
  reset(): void {
    if (!this.surfaces.size && !this.active.size) return;
    this.surfaces.clear();
    this.active.clear();
    this.notify();
  }

  /** Forget surfaces whose keys start with a prefix, such as an old deck. */
  forget(prefix: string): void {
    let changed = false;
    for (const [key, list] of this.surfaces)
      if (key.startsWith(prefix)) {
        for (const stroke of list) this.active.delete(stroke.id);
        this.surfaces.delete(key);
        changed = true;
      }
    if (changed) this.notify();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.version++;
    for (const listener of this.listeners) listener();
  }
}
