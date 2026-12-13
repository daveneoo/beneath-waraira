import Phaser from 'phaser';
import type { Direction, LampState, Vec2 } from '../core/Types';
import { PALETTE_INT, RENDER_DEPTHS } from './Palette';
import { TEXTURE_KEYS } from './PixelTextureFactory';

export interface LightSourcePoint {
  id: string;
  x: number;
  y: number;
  radiusPx: number;
  intensity?: number;
  kind: 'barrel' | 'shaft' | 'ash_mark' | 'boss_lantern';
}

export interface SecretHintTarget {
  x: number;
  y: number;
  w: number;
  h: number;
  revealRadiusPx: number;
  kind: 'secret' | 'fragile_plank';
}

export interface LightingFrameInput {
  cameraScrollX: number;
  cameraScrollY: number;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  lampState: LampState;
  openSkyRatio: number; // 0 = deep tunnel, 1 = open sky breach (Canal Hondo / Arena)
  lights: readonly LightSourcePoint[];
  secretTargets?: readonly SecretHintTarget[];
}

interface CulledLightSlot {
  sx: number;
  sy: number;
  radiusPx: number;
  intensity: number;
  flicker: number;
  kind: LightSourcePoint['kind'];
}

const MAX_WORLD_LIGHTS = 8;

/**
 * Mobile-optimized 2D pixel-art lighting overlay for 60 FPS on iOS WKWebView / Android WebView:
 * - Zero per-frame object/closure allocations
 * - Batched RenderTexture draws (single beginDraw/endDraw pass for warm additive glow)
 * - Automatic viewport culling and dirty-tracked Graphics for secret/plank highlights
 */
export class LightingOverlay {
  private readonly darknessRT: Phaser.GameObjects.RenderTexture;
  private readonly warmGlowRT: Phaser.GameObjects.RenderTexture;
  private readonly revealGraphics: Phaser.GameObjects.Graphics;

  private readonly stampLampHalo: Phaser.GameObjects.Image;
  private readonly stampLampConeR: Phaser.GameObjects.Image;
  private readonly stampLampConeL: Phaser.GameObjects.Image;
  private readonly stampLampOff: Phaser.GameObjects.Image;
  private readonly stampBarrel: Phaser.GameObjects.Image;
  private readonly stampShaft: Phaser.GameObjects.Image;
  private readonly stampWarmRadial: Phaser.GameObjects.Image;
  private readonly stampWarmConeR: Phaser.GameObjects.Image;
  private readonly stampWarmConeL: Phaser.GameObjects.Image;

  private readonly visibleLights: CulledLightSlot[] = [];

  private width: number;
  private height: number;
  private elapsedSec = 0;
  private parryFlashRemainingMs = 0;
  private readonly parryFlashPos: Vec2 = { x: 0, y: 0 };
  private revealGraphicsDirty = false;
  private warmGlowVisible = false;

  constructor(scene: Phaser.Scene, viewportWidth = 480, viewportHeight = 270) {
    this.width = viewportWidth;
    this.height = viewportHeight;

    this.darknessRT = scene.add.renderTexture(0, 0, viewportWidth, viewportHeight);
    this.darknessRT.setOrigin(0, 0);
    this.darknessRT.setScrollFactor(0, 0);
    this.darknessRT.setDepth(RENDER_DEPTHS.LIGHTING_DARKNESS);

    this.warmGlowRT = scene.add.renderTexture(0, 0, viewportWidth, viewportHeight);
    this.warmGlowRT.setOrigin(0, 0);
    this.warmGlowRT.setScrollFactor(0, 0);
    this.warmGlowRT.setDepth(RENDER_DEPTHS.LIGHTING_WARM_GLOW);
    this.warmGlowRT.setBlendMode(Phaser.BlendModes.ADD);
    this.warmGlowRT.setVisible(false);

    this.revealGraphics = scene.add.graphics();
    this.revealGraphics.setDepth(RENDER_DEPTHS.LIGHTING_REVEAL_HINT);

    // Off-scene reusable stamps for stepped quantized pixel-art light cutouts
    this.stampLampHalo = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_LAMP_HALO, add: false }).setOrigin(0.5, 0.5);
    this.stampLampConeR = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_LAMP_CONE_R, add: false }).setOrigin(0.04, 0.5);
    this.stampLampConeL = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_LAMP_CONE_L, add: false }).setOrigin(0.96, 0.5);
    this.stampLampOff = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_LAMP_OFF, add: false }).setOrigin(0.5, 0.5);
    this.stampBarrel = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_BARREL, add: false }).setOrigin(0.5, 0.5);
    this.stampShaft = scene.make.image({ key: TEXTURE_KEYS.LIGHT_MASK_SHAFT, add: false }).setOrigin(0.5, 0);

    this.stampWarmRadial = scene.make.image({ key: TEXTURE_KEYS.LIGHT_WARM_RADIAL, add: false }).setOrigin(0.5, 0.5);
    this.stampWarmConeR = scene.make.image({ key: TEXTURE_KEYS.LIGHT_WARM_CONE_R, add: false }).setOrigin(0.04, 0.5);
    this.stampWarmConeL = scene.make.image({ key: TEXTURE_KEYS.LIGHT_WARM_CONE_L, add: false }).setOrigin(0.96, 0.5);

    // Pre-allocate culled light slots (zero GC pressure per frame)
    for (let i = 0; i < MAX_WORLD_LIGHTS; i += 1) {
      this.visibleLights.push({
        sx: 0,
        sy: 0,
        radiusPx: 0,
        intensity: 1,
        flicker: 1,
        kind: 'barrel'
      });
    }
  }

  public triggerParryFlash(worldX: number, worldY: number): void {
    this.parryFlashPos.x = worldX;
    this.parryFlashPos.y = worldY;
    this.parryFlashRemainingMs = 150;
  }

  public update(input: LightingFrameInput, dtSec: number): void {
    this.elapsedSec += dtSec;
    if (this.parryFlashRemainingMs > 0) {
      this.parryFlashRemainingMs = Math.max(0, this.parryFlashRemainingMs - dtSec * 1000);
    }

    const scrollX = input.cameraScrollX;
    const scrollY = input.cameraScrollY;
    const px = Math.round(input.playerX - scrollX);
    const py = Math.round(input.playerY - 15 - scrollY);

    // Organic dual-sine aperiodic flame flicker
    const organicWave =
      Math.sin(this.elapsedSec * 5.3) * 0.6 + Math.sin(this.elapsedSec * 13.1) * 0.4;
    const isDisrupted = input.lampState.flickerRemainingMs > 0;
    const disruptionJitter = isDisrupted ? Math.sin(this.elapsedSec * 38) * 0.25 : 0;

    const flickerScale = 1 + organicWave * 0.032 + disruptionJitter * 0.14;
    const flickerAlpha = Math.max(
      0.35,
      Math.min(1, input.lampState.effectiveIntensity * (1 + organicWave * 0.05 + disruptionJitter))
    );

    // Pre-cull world lights into reusable slots and detect whether warm pass is needed
    let visibleCount = 0;
    let needsWarmPass = input.lampState.on || this.parryFlashRemainingMs > 0;
    const rawLights = input.lights;
    const limit = Math.min(MAX_WORLD_LIGHTS, rawLights.length);

    for (let i = 0; i < limit; i += 1) {
      const light = rawLights[i];
      if (!light) continue;

      const sx = Math.round(light.x - scrollX);
      const sy = Math.round(light.y - scrollY);
      const margin = light.radiusPx + 40;
      if (sx < -margin || sx > this.width + margin) continue;
      if (sy < -margin - 40 || sy > this.height + margin + 40) continue;

      const slot = this.visibleLights[visibleCount]!;
      slot.sx = sx;
      slot.sy = sy;
      slot.radiusPx = light.radiusPx;
      slot.intensity = light.intensity ?? 1;
      slot.kind = light.kind;
      slot.flicker =
        1 +
        Math.sin(this.elapsedSec * 4.8 + i * 2.1) * 0.03 +
        Math.sin(this.elapsedSec * 11.7 + i) * 0.015;
      visibleCount += 1;

      if (light.kind === 'barrel' || light.kind === 'boss_lantern') {
        needsWarmPass = true;
      }
    }

    // 1. Darkness cutout pass (tunnels dense 0.85, open Caracas sky 0.56 so skyline breathes)
    const openRatio = Math.max(0, Math.min(1, input.openSkyRatio));
    const darknessAlpha = 0.85 - openRatio * 0.29;

    this.darknessRT.clear();
    this.darknessRT.fill(PALETTE_INT.ABYSS_VOID, darknessAlpha);

    if (input.lampState.on) {
      this.stampLampHalo.setScale(flickerScale);
      this.stampLampHalo.setAlpha(flickerAlpha);
      this.darknessRT.erase(this.stampLampHalo, px, py);

      const coneStamp = input.playerFacing === 1 ? this.stampLampConeR : this.stampLampConeL;
      coneStamp.setScale(flickerScale, 1 + organicWave * 0.02);
      coneStamp.setAlpha(flickerAlpha * 0.94);
      this.darknessRT.erase(coneStamp, px, py);
    } else {
      this.stampLampOff.setScale(1);
      this.stampLampOff.setAlpha(0.85);
      this.darknessRT.erase(this.stampLampOff, px, py);
    }

    for (let i = 0; i < visibleCount; i += 1) {
      const slot = this.visibleLights[i]!;
      if (slot.kind === 'barrel') {
        const scale = (slot.radiusPx / 164) * slot.flicker;
        this.stampBarrel.setScale(scale);
        this.stampBarrel.setAlpha(slot.intensity);
        this.darknessRT.erase(this.stampBarrel, slot.sx, slot.sy);
      } else if (slot.kind === 'shaft') {
        this.stampShaft.setScale(slot.radiusPx / 56, 1);
        this.stampShaft.setAlpha(0.75 * slot.intensity);
        this.darknessRT.erase(this.stampShaft, slot.sx, slot.sy);
      } else if (slot.kind === 'boss_lantern') {
        const scale = (slot.radiusPx / 96) * slot.flicker;
        this.stampLampHalo.setScale(scale);
        this.stampLampHalo.setAlpha(0.85 * slot.intensity);
        this.darknessRT.erase(this.stampLampHalo, slot.sx, slot.sy);
      } else {
        this.stampLampOff.setScale(1.15 * slot.flicker);
        this.stampLampOff.setAlpha(0.7 * slot.intensity);
        this.darknessRT.erase(this.stampLampOff, slot.sx, slot.sy);
      }
    }

    let parryFx = 0;
    let parryFy = 0;
    let parryRatio = 0;
    if (this.parryFlashRemainingMs > 0) {
      parryRatio = this.parryFlashRemainingMs / 150;
      parryFx = Math.round(this.parryFlashPos.x - scrollX);
      parryFy = Math.round(this.parryFlashPos.y - scrollY);
      this.stampLampHalo.setScale(0.7 + (1 - parryRatio) * 0.6);
      this.stampLampHalo.setAlpha(parryRatio);
      this.darknessRT.erase(this.stampLampHalo, parryFx, parryFy);
    }

    // 2. Single batched additive warm glow pass (skipped entirely if no warm lights visible)
    if (needsWarmPass) {
      if (!this.warmGlowVisible) {
        this.warmGlowVisible = true;
        this.warmGlowRT.setVisible(true);
      }
      this.warmGlowRT.clear();
      this.warmGlowRT.beginDraw();

      if (input.lampState.on) {
        this.stampWarmRadial.setScale(flickerScale);
        this.stampWarmRadial.setAlpha(0.55 * flickerAlpha);
        this.warmGlowRT.batchDraw(this.stampWarmRadial, px, py);

        const warmCone = input.playerFacing === 1 ? this.stampWarmConeR : this.stampWarmConeL;
        warmCone.setScale(flickerScale);
        warmCone.setAlpha(0.45 * flickerAlpha);
        this.warmGlowRT.batchDraw(warmCone, px, py);
      }

      for (let i = 0; i < visibleCount; i += 1) {
        const slot = this.visibleLights[i]!;
        if (slot.kind === 'barrel') {
          const scale = (slot.radiusPx / 164) * slot.flicker;
          this.stampWarmRadial.setScale(scale * 1.45);
          this.stampWarmRadial.setAlpha(0.75 * slot.intensity);
          this.warmGlowRT.batchDraw(this.stampWarmRadial, slot.sx, slot.sy);
        } else if (slot.kind === 'boss_lantern') {
          const scale = (slot.radiusPx / 96) * slot.flicker;
          this.stampWarmRadial.setScale(scale * 0.9);
          this.stampWarmRadial.setAlpha(0.55 * slot.intensity);
          this.warmGlowRT.batchDraw(this.stampWarmRadial, slot.sx, slot.sy);
        }
      }

      if (parryRatio > 0) {
        this.stampWarmRadial.setScale(0.85);
        this.stampWarmRadial.setAlpha(0.95 * parryRatio);
        this.warmGlowRT.batchDraw(this.stampWarmRadial, parryFx, parryFy);
      }

      this.warmGlowRT.endDraw();
    } else if (this.warmGlowVisible) {
      this.warmGlowVisible = false;
      this.warmGlowRT.clear();
      this.warmGlowRT.setVisible(false);
    }

    // 3. Secret & Fragile Plank Reactive Highlight (dirty-tracked, distSq early-out)
    const targets = input.secretTargets;
    if (input.lampState.on && targets && targets.length > 0) {
      let drewAny = false;
      const pulse = 0.45 + Math.sin(this.elapsedSec * 6) * 0.2;
      const originX = input.playerX;
      const originY = input.playerY - 14;

      for (let i = 0; i < targets.length; i += 1) {
        const target = targets[i];
        if (!target) continue;
        const cx = target.x + target.w * 0.5;
        const cy = target.y + target.h * 0.5;
        const dx = cx - originX;
        const dy = cy - originY;
        const maxR = target.revealRadiusPx;
        const distSq = dx * dx + dy * dy;
        if (distSq > maxR * maxR) continue;

        if (!drewAny) {
          this.revealGraphics.clear();
          drewAny = true;
        }

        const proximity = Math.max(0, 1 - Math.sqrt(distSq) / maxR);
        const alpha = Math.min(0.8, (0.25 + proximity * 0.55) * pulse);
        if (target.kind === 'secret') {
          this.revealGraphics.lineStyle(1, PALETTE_INT.FIRE_GOLD, alpha);
          this.revealGraphics.strokeRect(
            Math.round(target.x) + 0.5,
            Math.round(target.y) + 0.5,
            Math.round(target.w) - 1,
            Math.round(target.h) - 1
          );
          this.revealGraphics.fillStyle(PALETTE_INT.SPARK_CORE, alpha * 0.7);
          this.revealGraphics.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
        } else {
          this.revealGraphics.fillStyle(PALETTE_INT.FIRE_GOLD, alpha);
          this.revealGraphics.fillRect(Math.round(cx) - 2, Math.round(target.y), 4, 2);
          this.revealGraphics.fillStyle(PALETTE_INT.LAMP_AMBER, alpha * 0.8);
          this.revealGraphics.fillRect(Math.round(cx) - 1, Math.round(target.y) + 2, 2, 3);
        }
      }

      if (drewAny) {
        this.revealGraphicsDirty = true;
      } else if (this.revealGraphicsDirty) {
        this.revealGraphics.clear();
        this.revealGraphicsDirty = false;
      }
    } else if (this.revealGraphicsDirty) {
      this.revealGraphics.clear();
      this.revealGraphicsDirty = false;
    }
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.darknessRT.resize(width, height);
    this.warmGlowRT.resize(width, height);
  }

  public destroy(): void {
    this.darknessRT.destroy();
    this.warmGlowRT.destroy();
    this.revealGraphics.destroy();
    this.stampLampHalo.destroy();
    this.stampLampConeR.destroy();
    this.stampLampConeL.destroy();
    this.stampLampOff.destroy();
    this.stampBarrel.destroy();
    this.stampShaft.destroy();
    this.stampWarmRadial.destroy();
    this.stampWarmConeR.destroy();
    this.stampWarmConeL.destroy();
  }
}
