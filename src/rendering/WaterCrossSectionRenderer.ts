import Phaser from 'phaser';
import type { LevelWaterVolumeDef, Vec2 } from '../core/Types';
import { PALETTE_INT, RENDER_DEPTHS } from './Palette';
import { TEXTURE_KEYS } from './PixelTextureFactory';

export interface WaterReflectionSource {
  x: number;
  y: number;
  widthPx: number;
  colorInt: number;
  intensity: number;
}

interface WaterVolumePx {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: 'shallow' | 'deep';
  lethal: boolean;
}

interface WaterBubble {
  active: boolean;
  x: number;
  y: number;
  minY: number;
  vy: number;
  size: 1 | 2;
  wobblePhase: number;
}

interface SplashDroplet {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
}

export class WaterCrossSectionRenderer {
  private readonly scene: Phaser.Scene;
  private readonly volumes: WaterVolumePx[] = [];
  private readonly bedGraphics: Phaser.GameObjects.Graphics;
  private readonly bedProps: Phaser.GameObjects.Image[] = [];
  private readonly veilGraphics: Phaser.GameObjects.Graphics;
  private readonly surfaceGraphics: Phaser.GameObjects.Graphics;

  private readonly bubbles: WaterBubble[] = [];
  private readonly droplets: SplashDroplet[] = [];
  private elapsedSec = 0;
  private bubbleSpawnTimer = 0;
  private enableSecondaryReflections = true;

  constructor(
    scene: Phaser.Scene,
    waterVolumes: readonly LevelWaterVolumeDef[],
    tileSize = 16
  ) {
    this.scene = scene;

    for (const v of waterVolumes) {
      this.volumes.push({
        id: v.id,
        x: v.x * tileSize,
        y: v.y * tileSize,
        w: v.w * tileSize,
        h: v.h * tileSize,
        depth: v.depth,
        lethal: v.lethal
      });
    }

    this.bedGraphics = scene.add.graphics().setDepth(RENDER_DEPTHS.WATER_BED);
    this.veilGraphics = scene.add.graphics().setDepth(RENDER_DEPTHS.WATER_VEIL_REFLECTIONS);
    this.surfaceGraphics = scene.add.graphics().setDepth(RENDER_DEPTHS.WATER_SURFACE);

    // Pre-allocate small pools (zero GC pressure)
    for (let i = 0; i < 24; i++) {
      this.bubbles.push({ active: false, x: 0, y: 0, minY: 0, vy: 12, size: 1, wobblePhase: 0 });
    }
    for (let i = 0; i < 32; i++) {
      this.droplets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, lifeMs: 0, maxLifeMs: 350 });
    }

    this.renderStaticBeds();
  }

  setSecondaryReflectionsEnabled(enabled: boolean): void {
    this.enableSecondaryReflections = enabled;
  }

  private renderStaticBeds(): void {
    this.bedGraphics.clear();

    for (const v of this.volumes) {
      if (v.depth === 'shallow') {
        // Shallow puddle base (translucent reflection sheen)
        this.bedGraphics.fillStyle(PALETTE_INT.WATER_DEPTH, 0.55);
        this.bedGraphics.fillRect(v.x, v.y, v.w, v.h);
        continue;
      }

      // Deep canal cross-section bed: stepped bands from murky upper water to abyssal riverbed
      const band1H = Math.min(20, Math.floor(v.h * 0.35));
      const band2H = Math.min(24, Math.floor(v.h * 0.35));
      const band3Y = v.y + band1H + band2H;

      this.bedGraphics.fillStyle(PALETTE_INT.WATER_DEPTH, 0.86);
      this.bedGraphics.fillRect(v.x, v.y, v.w, band1H);

      this.bedGraphics.fillStyle(PALETTE_INT.WATER_ABYSS, 0.92);
      this.bedGraphics.fillRect(v.x, v.y + band1H, v.w, band2H);

      this.bedGraphics.fillStyle(PALETTE_INT.ABYSS_VOID, 0.96);
      this.bedGraphics.fillRect(v.x, band3Y, v.w, Math.max(0, v.y + v.h - band3Y));

      // Underwater concrete pilings & submerged rubble silhouettes along the canal bed
      for (let px = v.x + 24; px < v.x + v.w - 28; px += 76) {
        // Submerged pier silhouette
        this.bedGraphics.fillStyle(PALETTE_INT.WATER_MURK, 0.48);
        this.bedGraphics.fillRect(px, v.y + 2, 12, v.h - 2);
        this.bedGraphics.fillStyle(PALETTE_INT.WATER_ABYSS, 0.65);
        this.bedGraphics.fillRect(px + 9, v.y + 2, 3, v.h - 2);
      }

      // Submerged drainage grates (Ref 2 underwater cutaway signature!)
      for (let gx = v.x + 56; gx < v.x + v.w - 40; gx += 128) {
        if (v.h >= 40) {
          const grate = this.scene.add
            .image(gx, v.y + Math.min(v.h - 20, 26), TEXTURE_KEYS.PROP_WATER_GRATE)
            .setDepth(RENDER_DEPTHS.WATER_BED + 1)
            .setAlpha(0.72);
          this.bedProps.push(grate);
        }
      }

      // Sunken jagged concrete debris at riverbed bottom
      const bedBottom = v.y + v.h;
      this.bedGraphics.fillStyle(PALETTE_INT.WATER_MURK, 0.7);
      for (let rx = v.x + 8; rx < v.x + v.w - 16; rx += 34) {
        const rh = 4 + ((rx * 7) % 7);
        this.bedGraphics.fillRect(rx, bedBottom - rh, 14, rh);
        this.bedGraphics.fillStyle(PALETTE_INT.WATER_REFLECT, 0.5);
        this.bedGraphics.fillRect(rx, bedBottom - rh, 10, 1);
        this.bedGraphics.fillStyle(PALETTE_INT.WATER_MURK, 0.7);
      }
    }
  }

  spawnSplash(worldX: number, worldY: number, intensity = 1): void {
    const count = Math.min(10, Math.max(4, Math.round(6 * intensity)));
    let spawned = 0;
    for (const d of this.droplets) {
      if (d.active) continue;
      const spread = (Math.random() - 0.5) * 2;
      d.active = true;
      d.x = worldX + spread * 5;
      d.y = worldY;
      d.vx = spread * (28 + Math.random() * 24) * intensity;
      d.vy = -(42 + Math.random() * 44) * intensity;
      d.lifeMs = 0;
      d.maxLifeMs = 280 + Math.random() * 180;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnBubble(x: number, y: number, minY: number, size: 1 | 2): void {
    for (const b of this.bubbles) {
      if (b.active) continue;
      b.active = true;
      b.x = x;
      b.y = y;
      b.minY = minY;
      b.vy = 11 + Math.random() * 9;
      b.size = size;
      b.wobblePhase = Math.random() * Math.PI * 2;
      return;
    }
  }

  update(
    dtSec: number,
    cameraScrollX: number,
    viewportWidth: number,
    reflections: readonly WaterReflectionSource[],
    submergedFaunaPositions: readonly Vec2[]
  ): void {
    this.elapsedSec += dtSec;
    this.bubbleSpawnTimer += dtSec;

    const camMinX = cameraScrollX - 48;
    const camMaxX = cameraScrollX + viewportWidth + 48;

    // Periodic bubbles rising from submerged caimans & canal vents
    if (this.bubbleSpawnTimer >= 0.28) {
      this.bubbleSpawnTimer = 0;
      for (const pos of submergedFaunaPositions) {
        if (pos.x < camMinX || pos.x > camMaxX) continue;
        const vol = this.findVolumeContaining(pos.x, pos.y);
        if (vol && vol.depth === 'deep') {
          this.spawnBubble(
            pos.x + (Math.random() - 0.5) * 14,
            pos.y - 4,
            vol.y + 2,
            Math.random() > 0.55 ? 2 : 1
          );
        }
      }
    }

    // Update bubbles
    for (const b of this.bubbles) {
      if (!b.active) continue;
      b.y -= b.vy * dtSec;
      b.x += Math.sin(this.elapsedSec * 5 + b.wobblePhase) * 6 * dtSec;
      if (b.y <= b.minY) {
        b.active = false;
      }
    }

    // Update splash droplets
    for (const d of this.droplets) {
      if (!d.active) continue;
      d.lifeMs += dtSec * 1000;
      d.x += d.vx * dtSec;
      d.y += d.vy * dtSec;
      d.vy += 260 * dtSec;
      if (d.lifeMs >= d.maxLifeMs) {
        d.active = false;
      }
    }

    // Redraw dynamic translucent veil, distorted reflections, bubbles & animated waterline
    this.veilGraphics.clear();
    this.surfaceGraphics.clear();

    for (const v of this.volumes) {
      if (v.x + v.w < camMinX || v.x > camMaxX) continue;

      const drawX = Math.max(v.x, Math.floor(camMinX));
      const drawEndX = Math.min(v.x + v.w, Math.ceil(camMaxX));
      const drawW = drawEndX - drawX;
      if (drawW <= 0) continue;

      // Sub-layer 3: Dark vertical mirrored silhouettes (Ref. 2) + distorted warm fire/lamp reflections
      if (this.enableSecondaryReflections) {
        for (const src of reflections) {
          if (src.x + src.widthPx < v.x || src.x - src.widthPx > v.x + v.w) continue;
          const distAbove = v.y - src.y;
          if (distAbove < -16 || distAbove > 160) continue;

          const isShallow = v.depth === 'shallow';
          const proxFade = Math.max(0.25, 1 - Math.max(0, distAbove) / 160);
          const maxSilH = isShallow ? Math.min(Math.max(v.h, 12), 20) : Math.min(v.h - 4, 34);
          const maxGlowH = isShallow ? Math.min(Math.max(v.h, 10), 14) : Math.min(v.h - 4, 46);

          // 3A. Crisp dark mirrored silhouette (inverted cloaked figure / barrel on wet surface, video style!)
          const baseSilW = Math.max(9, Math.round(src.widthPx * 0.5));
          for (let row = 0; row < maxSilH; row += 2) {
            const norm = row / Math.max(1, maxSilH);
            const waveShift = Math.round(
              Math.sin(row * 0.42 + this.elapsedSec * 3.0) * (isShallow ? 0.8 : 1.5)
            );
            // Tapered bell-cloak silhouette: feet/legs near waterline -> wide cloak hem -> narrow hood
            const profile =
              norm < 0.16
                ? 0.45 + norm * 2.6
                : norm < 0.7
                  ? 1.0 - (norm - 0.16) * 0.28
                  : Math.max(0.24, 0.82 - (norm - 0.7) * 2.0);
            const stripW = Math.max(3, Math.round(baseSilW * profile));
            const rx = Math.max(v.x, Math.round(src.x - stripW / 2 + waveShift));
            const clampedW = Math.min(stripW, v.x + v.w - rx);
            const silAlpha = (1 - norm * 0.68) * proxFade * (isShallow ? 0.66 : 0.48);
            if (clampedW > 0 && silAlpha > 0.04) {
              this.veilGraphics.fillStyle(PALETTE_INT.ABYSS_VOID, silAlpha);
              this.veilGraphics.fillRect(rx, v.y + 1 + row, clampedW, 2);
              // Subtle pale-silver mirrored weapon/edge glint on wet ground reflection (video detail!)
              if (clampedW >= 4 && row >= 4 && row <= 10 && row % 2 === 0) {
                this.veilGraphics.fillStyle(PALETTE_INT.BONE_PALE, silAlpha * 0.42);
                this.veilGraphics.fillRect(rx + clampedW - 2, v.y + 1 + row, 2, 1);
              }
            }
          }

          // 3B. Shimmering distorted warm glow of lantern / Ember Barrel
          for (let row = 0; row < maxGlowH; row += 2) {
            const fade = (1 - row / Math.max(1, maxGlowH)) * src.intensity * proxFade * 0.44;
            if (fade <= 0.03) continue;
            const waveShift = Math.round(Math.sin(row * 0.35 + this.elapsedSec * 2.8) * 2);
            const stripW = Math.max(4, Math.round(src.widthPx * (1 - row / (maxGlowH * 1.6))));
            const rx = Math.max(v.x, Math.round(src.x - stripW / 2 + waveShift));
            const clampedW = Math.min(stripW, v.x + v.w - rx);
            if (clampedW > 0) {
              this.veilGraphics.fillStyle(src.colorInt, fade);
              this.veilGraphics.fillRect(rx, v.y + 2 + row, clampedW, 2);
            }
          }
        }
      }

      // Sub-layer 4: Semi-translucent green-slate veil (keeps pale caiman #8DA6A0 highly readable!)
      if (v.depth === 'deep') {
        const topH = Math.min(18, Math.floor(v.h * 0.35));
        this.veilGraphics.fillStyle(PALETTE_INT.WATER_DEPTH, 0.34);
        this.veilGraphics.fillRect(drawX, v.y + 2, drawW, topH);

        this.veilGraphics.fillStyle(PALETTE_INT.WATER_ABYSS, 0.46);
        this.veilGraphics.fillRect(drawX, v.y + 2 + topH, drawW, Math.max(0, v.h - topH - 2));

        // Subtle underwater horizontal caustic lines
        this.veilGraphics.fillStyle(PALETTE_INT.WATER_REFLECT, 0.22);
        for (let cx = drawX; cx < drawEndX - 10; cx += 24) {
          const shift = Math.round(Math.sin(this.elapsedSec * 1.9 + cx * 0.08) * 3);
          this.veilGraphics.fillRect(cx + shift, v.y + 7, 10, 1);
          this.veilGraphics.fillRect(cx - shift + 6, v.y + 16, 7, 1);
        }
      } else {
        this.veilGraphics.fillStyle(PALETTE_INT.WATER_REFLECT, 0.24);
        this.veilGraphics.fillRect(drawX, v.y + 1, drawW, Math.max(1, v.h - 1));
      }

      // Sub-layer 5: Crisp animated pixel-art waterline surface ribbon (2-3px)
      const step = 4;
      for (let sx = drawX; sx < drawEndX; sx += step) {
        const segW = Math.min(step, drawEndX - sx);
        const waveY =
          v.depth === 'deep'
            ? Math.round(Math.sin(sx * 0.09 + this.elapsedSec * 2.6) * 1.2)
            : 0;
        const wy = v.y + waveY;

        this.surfaceGraphics.fillStyle(PALETTE_INT.WATER_SURFACE, v.depth === 'deep' ? 0.92 : 0.65);
        this.surfaceGraphics.fillRect(sx, wy, segW, v.depth === 'deep' ? 2 : 1);

        // Crisp 1px pale foam highlight on wave crests
        if (waveY <= 0 && ((sx >> 2) + Math.floor(this.elapsedSec * 2)) % 2 === 0) {
          this.surfaceGraphics.fillStyle(PALETTE_INT.WATER_FOAM, v.depth === 'deep' ? 0.95 : 0.55);
          this.surfaceGraphics.fillRect(sx, wy, Math.max(2, segW - 1), 1);
        }
      }
    }

    // Draw rising underwater bubbles
    for (const b of this.bubbles) {
      if (!b.active || b.x < camMinX || b.x > camMaxX) continue;
      this.veilGraphics.fillStyle(PALETTE_INT.WATER_FOAM, 0.85);
      this.veilGraphics.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
    }

    // Draw surface splash droplets
    for (const d of this.droplets) {
      if (!d.active) continue;
      const alpha = Math.max(0.15, 1 - d.lifeMs / d.maxLifeMs);
      this.surfaceGraphics.fillStyle(PALETTE_INT.WATER_FOAM, alpha);
      this.surfaceGraphics.fillRect(Math.round(d.x), Math.round(d.y), 2, 2);
    }
  }

  private findVolumeContaining(x: number, y: number): WaterVolumePx | undefined {
    for (const v of this.volumes) {
      if (x >= v.x && x <= v.x + v.w && y >= v.y - 8 && y <= v.y + v.h) {
        return v;
      }
    }
    return undefined;
  }

  destroy(): void {
    this.bedGraphics.destroy();
    this.veilGraphics.destroy();
    this.surfaceGraphics.destroy();
    for (const p of this.bedProps) {
      p.destroy();
    }
    this.bedProps.length = 0;
  }
}
