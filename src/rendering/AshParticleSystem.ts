import Phaser from 'phaser';
import { PERFORMANCE_BUDGET } from '../config/performanceBudget';
import type { Vec2 } from '../core/Types';
import { PALETTE_INT, RENDER_DEPTHS } from './Palette';

type ParticleKind =
  | 'ash_back'
  | 'ash_front'
  | 'ember'
  | 'drip'
  | 'spark'
  | 'wind_wisp'
  | 'dust_puff';

const SILVER_SPARK_INT = 0xeef2f4;
const WHIP_BRIGHT_INT = 0xffb347;
const WHIP_EMBER_INT = 0xff7a2f;
const WHIP_CRIMSON_INT = 0x8c1d18;

interface PooledParticle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  colorInt: number;
  alpha: number;
  lifeMs: number;
  maxLifeMs: number;
  phase: number;
}

export class AshParticleSystem {
  private readonly backGraphics: Phaser.GameObjects.Graphics;
  private readonly frontGraphics: Phaser.GameObjects.Graphics;
  private readonly pool: PooledParticle[] = [];
  private maxParticles: number = PERFORMANCE_BUDGET.MAX_PARTICLES_NORMAL;

  private elapsedSec = 0;
  private emberSpawnAcc = 0;
  private dripSpawnAcc = 0;
  private viewportW: number;
  private viewportH: number;
  private initializedAsh = false;
  private ashFreezeRemainingMs = 0;

  constructor(scene: Phaser.Scene, viewportWidth = 480, viewportHeight = 270) {
    this.viewportW = viewportWidth;
    this.viewportH = viewportHeight;

    this.backGraphics = scene.add.graphics().setDepth(RENDER_DEPTHS.ASH_PARTICLES_BACK);
    this.frontGraphics = scene.add.graphics().setDepth(RENDER_DEPTHS.ASH_PARTICLES_FRONT);

    for (let i = 0; i < PERFORMANCE_BUDGET.MAX_PARTICLES_NORMAL; i++) {
      this.pool.push({
        active: false,
        kind: 'ash_front',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        w: 1,
        h: 1,
        colorInt: PALETTE_INT.ASH_MOTE,
        alpha: 0.7,
        lifeMs: 0,
        maxLifeMs: 1000,
        phase: 0
      });
    }
  }

  setMaxParticles(limit: number): void {
    this.maxParticles = Math.max(24, Math.min(PERFORMANCE_BUDGET.MAX_PARTICLES_NORMAL, limit));
  }

  resize(width: number, height: number): void {
    this.viewportW = width;
    this.viewportH = height;
  }

  private getActiveCount(): number {
    let count = 0;
    for (const p of this.pool) {
      if (p.active) count++;
    }
    return count;
  }

  private acquire(): PooledParticle | undefined {
    if (this.getActiveCount() >= this.maxParticles) return undefined;
    for (const p of this.pool) {
      if (!p.active) return p;
    }
    return undefined;
  }

  private seedAmbientAsh(camX: number, camY: number): void {
    const targetCount = Math.min(44, Math.floor(this.maxParticles * 0.4));
    for (let i = 0; i < targetCount; i++) {
      const p = this.acquire();
      if (!p) break;
      const isBack = i % 2 === 0;
      p.active = true;
      p.kind = isBack ? 'ash_back' : 'ash_front';
      p.x = camX + Math.random() * this.viewportW;
      p.y = camY + Math.random() * this.viewportH;
      p.vx = -(4 + Math.random() * 6);
      p.vy = 5 + Math.random() * 8;
      p.w = !isBack && i % 5 === 0 ? 2 : 1;
      p.h = 1;
      p.colorInt = isBack ? PALETTE_INT.FOG_VEIL : PALETTE_INT.ASH_MOTE;
      p.alpha = isBack ? 0.45 : 0.75;
      p.lifeMs = 0;
      p.maxLifeMs = Number.POSITIVE_INFINITY;
      p.phase = Math.random() * Math.PI * 2;
    }
    this.initializedAsh = true;
  }

  /**
   * Video-inspired horizontal burst of bright ash-silver sparks + 2-3 curling air wisps
   * shooting forward during light attacks.
   */
  /**
   * Cue Visual #1 (Accesibilidad Silbido Invertido): congela todas las partículas de ceniza
   * en el aire durante durationMs (~400 ms) cuando el silbido baja a peligro máximo.
   */
  setAshFreeze(durationMs: number): void {
    this.ashFreezeRemainingMs = Math.max(this.ashFreezeRemainingMs, Math.max(0, durationMs));
  }

  /**
   * Cue Visual #3: rastro fino de polvo blanco + destello pálido justo en el lado de la emboscada
   * marcando claramente la ventana de Parry / Esquive sin depender del audio.
   */
  emitWhistleDangerFlash(x: number, y: number): void {
    for (let i = 0; i < 10; i++) {
      const p = this.acquire();
      if (!p) break;
      const angle = (i / 10) * Math.PI * 2;
      const speed = i < 4 ? 18 : 52 + Math.random() * 30;
      p.active = true;
      p.kind = i < 3 ? 'dust_puff' : 'spark';
      p.x = x + (Math.random() - 0.5) * 6;
      p.y = y - 14 + (Math.random() - 0.5) * 16;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 8;
      p.w = i < 3 ? 2 : 1;
      p.h = i < 3 ? 2 : 1;
      p.colorInt = i % 2 === 0 ? SILVER_SPARK_INT : PALETTE_INT.BONE_PALE;
      p.alpha = 1;
      p.lifeMs = 0;
      p.maxLifeMs = 240 + Math.random() * 140;
      p.phase = 0;
    }
  }

  /**
   * Metralla ósea pálida disparada por El Silbón en Fase 1.
   */
  emitBoneShrapnel(x: number, y: number, facing: 1 | -1): void {
    for (let i = 0; i < 9; i++) {
      const p = this.acquire();
      if (!p) break;
      p.active = true;
      p.kind = 'spark';
      p.x = x + facing * (6 + Math.random() * 8);
      p.y = y - 16 + (Math.random() - 0.5) * 12;
      p.vx = facing * (75 + Math.random() * 85);
      p.vy = -(22 + Math.random() * 55);
      p.w = i % 2 === 0 ? 3 : 2;
      p.h = 1;
      p.colorInt = i % 3 === 0 ? SILVER_SPARK_INT : PALETTE_INT.BONE_PALE;
      p.alpha = 0.95;
      p.lifeMs = 0;
      p.maxLifeMs = 280 + Math.random() * 180;
      p.phase = 0;
    }
  }

  /**
   * Estela ardiente de brasas del mandador en Fase 3 (Ceniza del Mandador).
   */
  emitEmberTrail(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.acquire();
      if (!p) break;
      p.active = true;
      p.kind = 'ember';
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y - 8 - Math.random() * 24;
      p.vx = (Math.random() - 0.5) * 26;
      p.vy = -(18 + Math.random() * 28);
      p.w = i % 3 === 0 ? 2 : 1;
      p.h = 1;
      p.colorInt =
        i % 3 === 0 ? WHIP_BRIGHT_INT : i % 3 === 1 ? WHIP_EMBER_INT : WHIP_CRIMSON_INT;
      p.alpha = 0.95;
      p.lifeMs = 0;
      p.maxLifeMs = 360 + Math.random() * 280;
      p.phase = Math.random() * Math.PI * 2;
    }
  }

  emitSlashSparks(x: number, y: number, facing: 1 | -1): void {
    // 3 curling air wisps shooting forward
    for (let i = 0; i < 3; i++) {
      const p = this.acquire();
      if (!p) break;
      p.active = true;
      p.kind = 'wind_wisp';
      p.x = x + facing * (6 + i * 5);
      p.y = y - 8 + (i - 1) * 6;
      p.vx = facing * (68 + i * 24);
      p.vy = (i - 1) * 14;
      p.w = 3;
      p.h = 1;
      p.colorInt = i === 0 ? SILVER_SPARK_INT : PALETTE_INT.BONE_PALE;
      p.alpha = 0.95;
      p.lifeMs = 0;
      p.maxLifeMs = 190 + i * 35;
      p.phase = i * 2.1;
    }

    // 7 crisp ash-silver pixel sparks streaking forward
    for (let i = 0; i < 7; i++) {
      const p = this.acquire();
      if (!p) break;
      p.active = true;
      p.kind = 'spark';
      p.x = x + facing * (4 + Math.random() * 10);
      p.y = y - 10 + (Math.random() - 0.5) * 10;
      p.vx = facing * (85 + Math.random() * 75);
      p.vy = (Math.random() - 0.5) * 48 - 10;
      p.w = i % 2 === 0 ? 2 : 1;
      p.h = 1;
      p.colorInt = i % 3 === 0 ? SILVER_SPARK_INT : PALETTE_INT.BONE_PALE;
      p.alpha = 1;
      p.lifeMs = 0;
      p.maxLifeMs = 170 + Math.random() * 140;
      p.phase = 0;
    }
  }

  /**
   * Video-inspired twin expanding white-ash dust waves rolling left & right on heavy ground slam,
   * plus scattered pixel sparks leaping upward.
   */
  emitGroundSlamDust(x: number, y: number): void {
    // Twin horizontal dust clouds rolling left (-1) and right (+1)
    for (const dir of [-1, 1] as const) {
      for (let i = 0; i < 4; i++) {
        const p = this.acquire();
        if (!p) break;
        p.active = true;
        p.kind = 'dust_puff';
        p.x = x + dir * (4 + i * 3);
        p.y = y - 2 - (i % 2) * 2;
        p.vx = dir * (42 + i * 18);
        p.vy = -(8 + i * 4);
        p.w = i < 2 ? 4 : 3;
        p.h = i < 2 ? 3 : 2;
        p.colorInt = i === 0 ? SILVER_SPARK_INT : i < 3 ? PALETTE_INT.BONE_PALE : PALETTE_INT.ASH_MOTE;
        p.alpha = 0.92;
        p.lifeMs = 0;
        p.maxLifeMs = 260 + i * 45;
        p.phase = dir;
      }
    }

    // Scattered bright impact sparks leaping upward
    for (let i = 0; i < 6; i++) {
      const p = this.acquire();
      if (!p) break;
      p.active = true;
      p.kind = 'spark';
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y - 3;
      p.vx = (Math.random() - 0.5) * 95;
      p.vy = -(45 + Math.random() * 55);
      p.w = 1;
      p.h = 1;
      p.colorInt = i % 2 === 0 ? SILVER_SPARK_INT : PALETTE_INT.FIRE_GOLD;
      p.alpha = 1;
      p.lifeMs = 0;
      p.maxLifeMs = 220 + Math.random() * 140;
      p.phase = 0;
    }
  }

  /**
   * Crisp dry radial shockwave of incandescent metallic sparks on successful Parry.
   */
  emitParryShockwave(x: number, y: number): void {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      if (!p) break;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const speed = 70 + Math.random() * 85;
      p.active = true;
      p.kind = 'spark';
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.w = i % 2 === 0 ? 2 : 1;
      p.h = 1;
      p.colorInt =
        i % 3 === 0
          ? PALETTE_INT.SPARK_CORE
          : i % 3 === 1
            ? PALETTE_INT.FIRE_GOLD
            : SILVER_SPARK_INT;
      p.alpha = 1;
      p.lifeMs = 0;
      p.maxLifeMs = 200 + Math.random() * 140;
      p.phase = 0;
    }
  }

  emitBurst(
    worldX: number,
    worldY: number,
    count: number,
    kind: 'parry' | 'hit' | 'ash' | 'ember'
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      if (!p) break;

      p.active = true;
      p.kind = kind === 'ember' ? 'ember' : 'spark';
      p.x = worldX + (Math.random() - 0.5) * 6;
      p.y = worldY + (Math.random() - 0.5) * 6;
      p.lifeMs = 0;
      p.phase = Math.random() * Math.PI * 2;

      if (kind === 'parry') {
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 45 + Math.random() * 75;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 10;
        p.w = i % 3 === 0 ? 2 : 1;
        p.h = 1;
        p.colorInt = i % 2 === 0 ? PALETTE_INT.SPARK_CORE : PALETTE_INT.FIRE_GOLD;
        p.alpha = 1;
        p.maxLifeMs = 260 + Math.random() * 180;
      } else if (kind === 'hit') {
        p.vx = (Math.random() - 0.5) * 70;
        p.vy = -(20 + Math.random() * 45);
        p.w = 1;
        p.h = 1;
        p.colorInt = i % 3 === 0 ? PALETTE_INT.BLOOD_FRESH : PALETTE_INT.BONE_PALE;
        p.alpha = 0.9;
        p.maxLifeMs = 240 + Math.random() * 160;
      } else if (kind === 'ember') {
        p.vx = (Math.random() - 0.5) * 28;
        p.vy = -(28 + Math.random() * 38);
        p.w = 1;
        p.h = 1;
        p.colorInt = i % 2 === 0 ? PALETTE_INT.FIRE_GOLD : PALETTE_INT.LAMP_AMBER;
        p.alpha = 0.95;
        p.maxLifeMs = 450 + Math.random() * 420;
      } else {
        p.vx = (Math.random() - 0.5) * 35;
        p.vy = -(8 + Math.random() * 24);
        p.w = i % 2 === 0 ? 2 : 1;
        p.h = 1;
        p.colorInt = PALETTE_INT.ASH_MOTE;
        p.alpha = 0.75;
        p.maxLifeMs = 420 + Math.random() * 320;
      }
    }
  }

  update(
    dtSec: number,
    cameraScrollX: number,
    cameraScrollY: number,
    litBarrelPositions: readonly Vec2[],
    enableDrips = true
  ): void {
    this.elapsedSec += dtSec;

    if (!this.initializedAsh) {
      this.seedAmbientAsh(cameraScrollX, cameraScrollY);
    }

    const minX = cameraScrollX - 24;
    const maxX = cameraScrollX + this.viewportW + 24;
    const minY = cameraScrollY - 16;
    const maxY = cameraScrollY + this.viewportH + 16;

    // 1. Spawn rising ember sparks above lit Ember Barrels
    this.emberSpawnAcc += dtSec;
    if (this.emberSpawnAcc >= 0.14) {
      this.emberSpawnAcc = 0;
      for (const b of litBarrelPositions) {
        if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;
        const p = this.acquire();
        if (!p) break;
        p.active = true;
        p.kind = 'ember';
        p.x = b.x + (Math.random() - 0.5) * 10;
        p.y = b.y - 22;
        p.vx = (Math.random() - 0.5) * 12;
        p.vy = -(16 + Math.random() * 18);
        p.w = 1;
        p.h = 1;
        p.colorInt = Math.random() > 0.45 ? PALETTE_INT.FIRE_GOLD : PALETTE_INT.LAMP_AMBER;
        p.alpha = 0.95;
        p.lifeMs = 0;
        p.maxLifeMs = 550 + Math.random() * 480;
        p.phase = Math.random() * Math.PI * 2;
      }
    }

    // 2. Spawn subtle subterranean water drips
    if (enableDrips) {
      this.dripSpawnAcc += dtSec;
      if (this.dripSpawnAcc >= 0.35) {
        this.dripSpawnAcc = 0;
        const p = this.acquire();
        if (p) {
          p.active = true;
          p.kind = 'drip';
          p.x = cameraScrollX + 20 + Math.random() * (this.viewportW - 40);
          p.y = cameraScrollY + 4;
          p.vx = 0;
          p.vy = 115 + Math.random() * 45;
          p.w = 1;
          p.h = 3;
          p.colorInt = PALETTE_INT.WATER_SURFACE;
          p.alpha = 0.55;
          p.lifeMs = 0;
          p.maxLifeMs = 1400;
          p.phase = 0;
        }
      }
    }

    // 3. Simulate & render
    this.backGraphics.clear();
    this.frontGraphics.clear();

    const dtMs = dtSec * 1000;
    if (this.ashFreezeRemainingMs > 0) {
      this.ashFreezeRemainingMs = Math.max(0, this.ashFreezeRemainingMs - dtMs);
    }
    const ashFrozen = this.ashFreezeRemainingMs > 0;

    for (const p of this.pool) {
      if (!p.active) continue;

      if (p.kind === 'ash_back' || p.kind === 'ash_front') {
        if (!ashFrozen) {
          p.x += (p.vx + Math.sin(this.elapsedSec * 1.4 + p.phase) * 4) * dtSec;
          p.y += p.vy * dtSec;

          // Wrap smoothly around camera viewport
          if (p.x < minX) p.x = maxX - 4;
          if (p.x > maxX) p.x = minX + 4;
          if (p.y > maxY) {
            p.y = minY + 2;
            p.x = cameraScrollX + Math.random() * this.viewportW;
          }
          if (p.y < minY) p.y = maxY - 2;
        }

        const targetGfx = p.kind === 'ash_back' ? this.backGraphics : this.frontGraphics;
        targetGfx.fillStyle(ashFrozen ? SILVER_SPARK_INT : p.colorInt, ashFrozen ? 0.92 : p.alpha);
        targetGfx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
        continue;
      }

      p.lifeMs += dtMs;
      if (p.lifeMs >= p.maxLifeMs || p.y > maxY + 12) {
        p.active = false;
        continue;
      }

      if (p.kind === 'ember') {
        p.x += (p.vx + Math.sin(this.elapsedSec * 6 + p.phase) * 8) * dtSec;
        p.y += p.vy * dtSec;
      } else if (p.kind === 'spark') {
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vy += 190 * dtSec;
      } else if (p.kind === 'wind_wisp') {
        p.x += p.vx * dtSec;
        p.y += (p.vy + Math.sin(this.elapsedSec * 22 + p.phase) * 28) * dtSec;
        p.vx *= Math.max(0.5, 1 - dtSec * 4.5);
      } else if (p.kind === 'dust_puff') {
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= Math.max(0.4, 1 - dtSec * 5.2);
        p.vy *= Math.max(0.4, 1 - dtSec * 4.0);
      } else {
        // drip
        p.y += p.vy * dtSec;
      }

      const lifeRatio = 1 - p.lifeMs / p.maxLifeMs;
      const drawAlpha = p.alpha * Math.max(0.1, lifeRatio);
      this.frontGraphics.fillStyle(p.colorInt, drawAlpha);
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      this.frontGraphics.fillRect(rx, ry, p.w, p.h);
      if (p.kind === 'wind_wisp') {
        // Draw crisp 1px curl hook for video-style air swirl
        this.frontGraphics.fillRect(rx + (p.vx >= 0 ? -1 : p.w), ry - 1, 2, 1);
      }
    }
  }

  destroy(): void {
    this.backGraphics.destroy();
    this.frontGraphics.destroy();
  }
}
