import { PHYSICS } from '../config/physicsConstants';
import type {
  LevelData,
  LevelLadderDef,
  LevelOneWayPlatformDef,
  LevelWaterVolumeDef,
  Rect,
  SurfaceMaterial
} from '../core/Types';

export interface SolidRect extends Rect {
  id?: string;
  material: 'concrete' | 'brick' | 'metal' | 'wood';
  active: boolean;
}

export interface OneWayPlatformRuntime {
  id: string;
  x: number;
  y: number;
  w: number;
  material: 'wood' | 'metal';
  fragile: boolean;
  collapseDelayMs: number;
  isSecretBeam: boolean;
  revealed: boolean;
  steppedOn: boolean;
  collapseElapsedMs: number;
  broken: boolean;
}

export interface LadderRuntime {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  centerX: number;
  unlocked: boolean;
}

export interface WaterVolumeRuntime extends Rect {
  id: string;
  depth: 'shallow' | 'deep';
  lethal: boolean;
}

export interface MoveBodyResult {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  hitCeiling: boolean;
  hitWall: boolean;
  groundMaterial: SurfaceMaterial;
  standingOnFragilePlankId: string | null;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Deterministic pixel-exact AABB collision world aligned to 16x16 tiles.
 * Supports solids, breakable walls/gates, one-way scaffolds, fragile collapsing planks,
 * ladders with snap forgiveness, and shallow/deep water volumes.
 */
export class PhysicsWorld {
  public readonly tileSize: number;
  public readonly worldWidthPx: number;
  public readonly worldHeightPx: number;
  public readonly solids: SolidRect[] = [];
  public readonly oneWayPlatforms: OneWayPlatformRuntime[] = [];
  public readonly ladders: LadderRuntime[] = [];
  public readonly waterVolumes: WaterVolumeRuntime[] = [];

  constructor(level: LevelData) {
    this.tileSize = level.tileSize;
    this.worldWidthPx = level.widthTiles * level.tileSize;
    this.worldHeightPx = level.heightTiles * level.tileSize;

    for (const s of level.solids) {
      this.solids.push({
        x: s.x * this.tileSize,
        y: s.y * this.tileSize,
        w: s.w * this.tileSize,
        h: s.h * this.tileSize,
        material: s.material,
        active: true
      });
    }

    for (const p of level.oneWayPlatforms) {
      this.addOneWayPlatform(p);
    }

    for (const l of level.ladders) {
      this.addLadder(l);
    }

    for (const w of level.waterVolumes) {
      this.addWaterVolume(w);
    }
  }

  public addDynamicSolid(solid: SolidRect): SolidRect {
    this.solids.push(solid);
    return solid;
  }

  public setSolidActive(id: string, active: boolean): void {
    for (const s of this.solids) {
      if (s.id === id) {
        s.active = active;
      }
    }
  }

  public unlockLadder(ladderId: string): void {
    for (const l of this.ladders) {
      if (l.id === ladderId) {
        l.unlocked = true;
      }
    }
  }

  public revealSecretBeams(): void {
    for (const p of this.oneWayPlatforms) {
      if (p.isSecretBeam) {
        p.revealed = true;
      }
    }
  }

  public resetFragilePlanks(): void {
    for (const p of this.oneWayPlatforms) {
      if (p.fragile) {
        p.steppedOn = false;
        p.collapseElapsedMs = 0;
        p.broken = false;
      }
    }
  }

  /**
   * Advances collapsing timers on stepped-on fragile planks.
   * Returns IDs of planks that broke on this tick.
   */
  public updateFragilePlanks(dtMs: number): string[] {
    const newlyBroken: string[] = [];
    for (const p of this.oneWayPlatforms) {
      if (!p.fragile || p.broken || !p.steppedOn) {
        continue;
      }
      p.collapseElapsedMs += dtMs;
      if (p.collapseElapsedMs >= p.collapseDelayMs) {
        p.broken = true;
        newlyBroken.push(p.id);
      }
    }
    return newlyBroken;
  }

  public findOverlappingLadder(feetX: number, feetY: number, height: number): LadderRuntime | null {
    const topY = feetY - height;
    for (const l of this.ladders) {
      if (!l.unlocked) {
        continue;
      }
      const withinX = Math.abs(feetX - l.centerX) <= l.w * 0.5 + PHYSICS.LADDER_SNAP_PX;
      const withinY = feetY >= l.y - 2 && topY <= l.y + l.h;
      if (withinX && withinY) {
        return l;
      }
    }
    return null;
  }

  public getWaterAtFeet(feetX: number, feetY: number): WaterVolumeRuntime | null {
    for (const w of this.waterVolumes) {
      if (feetX >= w.x && feetX <= w.x + w.w && feetY >= w.y && feetY <= w.y + w.h + 4) {
        return w;
      }
    }
    return null;
  }

  public isPointInDeepWater(x: number, y: number): WaterVolumeRuntime | null {
    for (const w of this.waterVolumes) {
      if (w.depth === 'deep' && x >= w.x && x <= w.x + w.w && y >= w.y + 6 && y <= w.y + w.h) {
        return w;
      }
    }
    return null;
  }

  public hasGroundAhead(feetX: number, feetY: number): boolean {
    const probe: Rect = { x: feetX - 2, y: feetY + 1, w: 4, h: 6 };
    for (const s of this.solids) {
      if (s.active && rectsOverlap(probe, s)) {
        return true;
      }
    }
    for (const p of this.oneWayPlatforms) {
      if (p.broken || (p.isSecretBeam && !p.revealed)) {
        continue;
      }
      const platRect: Rect = { x: p.x, y: p.y, w: p.w, h: 6 };
      if (rectsOverlap(probe, platRect)) {
        return true;
      }
    }
    return false;
  }

  public hasLineOfSight(ax: number, ay: number, bx: number, by: number): boolean {
    const steps = Math.max(4, Math.ceil(Math.hypot(bx - ax, by - ay) / 14));
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      for (const s of this.solids) {
        if (!s.active) continue;
        if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Moves an entity whose origin is bottom-center (feetX, feetY) against solids and one-way platforms.
   */
  public moveBody(params: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    dtSec: number;
    ignoreOneWay?: boolean;
    triggerFragilePlanks?: boolean;
  }): MoveBodyResult {
    const { w, h, dtSec, ignoreOneWay = false, triggerFragilePlanks = false } = params;
    let x = params.x;
    let y = params.y;
    let vx = params.vx;
    let vy = params.vy;
    let grounded = false;
    let hitCeiling = false;
    let hitWall = false;
    let groundMaterial: SurfaceMaterial = 'concrete';
    let standingOnFragilePlankId: string | null = null;

    const halfW = w * 0.5;

    // 1. Horizontal movement & solid resolution
    x += vx * dtSec;
    x = Math.max(halfW, Math.min(this.worldWidthPx - halfW, x));

    const horizRect: Rect = { x: x - halfW, y: y - h, w, h };
    for (const s of this.solids) {
      if (!s.active || !rectsOverlap(horizRect, s)) {
        continue;
      }
      if (vx > 0) {
        x = s.x - halfW;
      } else if (vx < 0) {
        x = s.x + s.w + halfW;
      }
      vx = 0;
      hitWall = true;
      horizRect.x = x - halfW;
    }

    // 2. Vertical movement & solid + one-way resolution
    const prevBottom = y;
    y += vy * dtSec;

    const vertRect: Rect = { x: x - halfW, y: y - h, w, h };
    for (const s of this.solids) {
      if (!s.active || !rectsOverlap(vertRect, s)) {
        continue;
      }
      if (vy >= 0) {
        y = s.y;
        vy = 0;
        grounded = true;
        groundMaterial = s.material;
      } else {
        // Corner nudge forgiveness when grazing ceiling corner by <= 4px
        const leftOverlap = s.x + s.w - vertRect.x;
        const rightOverlap = vertRect.x + vertRect.w - s.x;
        if (leftOverlap > 0 && leftOverlap <= PHYSICS.CORNER_NUDGE_PX) {
          x += leftOverlap;
        } else if (rightOverlap > 0 && rightOverlap <= PHYSICS.CORNER_NUDGE_PX) {
          x -= rightOverlap;
        } else {
          y = s.y + s.h + h;
          vy = 0;
          hitCeiling = true;
        }
      }
      vertRect.x = x - halfW;
      vertRect.y = y - h;
    }

    // One-way platforms (checked when falling or walking across)
    if (!ignoreOneWay && vy >= 0) {
      for (const p of this.oneWayPlatforms) {
        if (p.broken || (p.isSecretBeam && !p.revealed)) {
          continue;
        }
        const overlapsX = x + halfW > p.x + 1 && x - halfW < p.x + p.w - 1;
        const crossedTop = prevBottom <= p.y + PHYSICS.FOOT_SNAP_PX && y >= p.y;
        if (overlapsX && crossedTop) {
          y = p.y;
          vy = 0;
          grounded = true;
          groundMaterial = p.material;
          if (p.fragile && triggerFragilePlanks) {
            p.steppedOn = true;
            standingOnFragilePlankId = p.id;
          }
          break;
        }
      }
    }

    // Grounded material check for shallow puddles
    if (grounded) {
      const water = this.getWaterAtFeet(x, y);
      if (water && water.depth === 'shallow') {
        groundMaterial = 'puddle';
      }
    }

    return {
      x,
      y,
      vx,
      vy,
      grounded,
      hitCeiling,
      hitWall,
      groundMaterial,
      standingOnFragilePlankId
    };
  }

  private addOneWayPlatform(p: LevelOneWayPlatformDef): void {
    const id = p.id ?? `plat_${p.x}_${p.y}`;
    const isSecretBeam = id.startsWith('secret_s05_beam_');
    this.oneWayPlatforms.push({
      id,
      x: p.x * this.tileSize,
      y: p.y * this.tileSize,
      w: p.w * this.tileSize,
      material: p.material,
      fragile: p.fragile ?? false,
      collapseDelayMs: p.collapseDelayMs ?? 450,
      isSecretBeam,
      revealed: !isSecretBeam,
      steppedOn: false,
      collapseElapsedMs: 0,
      broken: false
    });
  }

  private addLadder(l: LevelLadderDef): void {
    const x = l.x * this.tileSize;
    this.ladders.push({
      id: l.id,
      x,
      y: l.y * this.tileSize,
      w: this.tileSize,
      h: l.h * this.tileSize,
      centerX: x + this.tileSize * 0.5,
      unlocked: l.unlocked
    });
  }

  private addWaterVolume(w: LevelWaterVolumeDef): void {
    this.waterVolumes.push({
      id: w.id,
      x: w.x * this.tileSize,
      y: w.y * this.tileSize,
      w: w.w * this.tileSize,
      h: w.h * this.tileSize,
      depth: w.depth,
      lethal: w.lethal
    });
  }
}
