import { traveller, revenant, silbon } from './ActorArt';
import Phaser from 'phaser';
import { PALETTE, hexToRgba } from './Palette';

export const TEXTURE_KEYS = {
  PLAYER_SHEET: 'player_sheet',
  HOLLOWED_SHEET: 'hollowed_sheet',
  CAIMAN_SHEET: 'caiman_sheet',
  BOSS_MACHINIST_SHEET: 'boss_machinist_sheet',
  BOSS_EL_SILBON_SHEET: 'boss_machinist_sheet',
  TURECO_HOUND_SHEET: 'tureco_hound_sheet',
  MARANA_SHEET: 'marana_sheet',
  ANIMA_BRASA_SHEET: 'anima_brasa_sheet',
  PROJECTILE_CRIMSON_ORB: 'projectile_crimson_orb',
  BARREL_SHEET: 'barrel_sheet',
  PARRY_FLASH_SHEET: 'parry_flash_sheet',

  TILE_CONCRETE_TOP: 'tile_concrete_top',
  TILE_CONCRETE_BODY: 'tile_concrete_body',
  TILE_BRICK_TOP: 'tile_brick_top',
  TILE_BRICK_BODY: 'tile_brick_body',
  TILE_METAL_TOP: 'tile_metal_top',
  TILE_METAL_BODY: 'tile_metal_body',
  TILE_WOOD_TOP: 'tile_wood_top',
  TILE_WOOD_BODY: 'tile_wood_body',
  PLATFORM_WOOD: 'platform_wood',
  PLATFORM_WOOD_FRAGILE: 'platform_wood_fragile',
  PLATFORM_WOOD_FRAGILE_LIT: 'platform_wood_fragile_lit',
  PLATFORM_METAL: 'platform_metal',
  TILE_LADDER: 'tile_ladder',

  PROP_SUNKEN_TRAIN: 'prop_sunken_train',
  PROP_SIGN_ESTACION_04: 'prop_sign_estacion_04',
  PROP_SIGN_COMPUERTA_B2: 'prop_sign_compuerta_b2',
  PROP_SIGN_NIVEL_02: 'prop_sign_nivel_02',
  PROP_SIGN_PROHIBIDO: 'prop_sign_prohibido',
  PROP_BROKEN_PILLAR: 'prop_broken_pillar',
  PROP_REBAR_CLUSTER: 'prop_rebar_cluster',
  PROP_MACHINERY_WHEEL: 'prop_machinery_wheel',
  PROP_HANGING_CABLES: 'prop_hanging_cables',
  PROP_BARRICADE: 'prop_destructible_barricade',
  PROP_SHORTCUT_LOCKED: 'prop_shortcut_locked',
  PROP_SHORTCUT_UNLOCKED: 'prop_shortcut_unlocked',
  PROP_ASH_MARK: 'prop_ash_mark',
  PROP_PICKUP: 'prop_pickup',
  PROP_WOODEN_STILT: 'prop_wooden_stilt',
  PROP_WATER_GRATE: 'prop_water_grate',
  PROP_BONE_PILE: 'prop_bone_pile',

  ICON_WEAPON_REBAR: 'icon_weapon_rebar',
  ICON_WEAPON_MACHETE: 'icon_weapon_machete',
  ICON_WEAPON_PIPE: 'icon_weapon_pipe',
  HUD_WEAPON_REBAR: 'icon_weapon_rebar',
  HUD_WEAPON_MACHETE: 'icon_weapon_machete',
  HUD_WEAPON_PIPE: 'icon_weapon_pipe',
  ICON_LAMP_ON: 'icon_lamp_on',
  ICON_LAMP_OFF: 'icon_lamp_off',

  LIGHT_MASK_LAMP_HALO: 'light_mask_lamp_halo',
  LIGHT_MASK_LAMP_CONE_R: 'light_mask_lamp_cone_r',
  LIGHT_MASK_LAMP_CONE_L: 'light_mask_lamp_cone_l',
  LIGHT_MASK_LAMP_OFF: 'light_mask_lamp_off',
  LIGHT_MASK_BARREL: 'light_mask_barrel',
  LIGHT_MASK_SHAFT: 'light_mask_shaft',
  LIGHT_WARM_RADIAL: 'light_warm_radial',
  LIGHT_WARM_CONE_R: 'light_warm_cone_r',
  LIGHT_WARM_CONE_L: 'light_warm_cone_l'
} as const;

export const ANIM_KEYS = {
  PLAYER_IDLE: 'anim_player_idle',
  PLAYER_RUN: 'anim_player_run',
  PLAYER_JUMP: 'anim_player_jump',
  PLAYER_FALL: 'anim_player_fall',
  PLAYER_CROUCH: 'anim_player_crouch',
  PLAYER_CLIMB: 'anim_player_climb',
  PLAYER_ATTACK_LIGHT: 'anim_player_attack_light',
  PLAYER_ATTACK_HEAVY: 'anim_player_attack_heavy',
  PLAYER_ATTACK_LIGHT_REBAR: 'anim_player_attack_light_rebar',
  PLAYER_ATTACK_HEAVY_REBAR: 'anim_player_attack_heavy_rebar',
  PLAYER_ATTACK_LIGHT_MACHETE: 'anim_player_attack_light_machete',
  PLAYER_ATTACK_HEAVY_MACHETE: 'anim_player_attack_heavy_machete',
  PLAYER_ATTACK_LIGHT_PIPE: 'anim_player_attack_light_pipe',
  PLAYER_ATTACK_HEAVY_PIPE: 'anim_player_attack_heavy_pipe',
  PLAYER_ROLL: 'anim_player_roll',
  PLAYER_PARRY: 'anim_player_parry',
  PLAYER_HEAL: 'anim_player_heal',
  PLAYER_HURT: 'anim_player_hurt',
  PLAYER_DEATH: 'anim_player_death',

  HOLLOWED_TRANCE: 'anim_hollowed_trance',
  HOLLOWED_WALK: 'anim_hollowed_walk',
  HOLLOWED_TELEGRAPH: 'anim_hollowed_telegraph',
  HOLLOWED_ATTACK: 'anim_hollowed_attack',
  HOLLOWED_STAGGERED: 'anim_hollowed_staggered',
  HOLLOWED_DEAD: 'anim_hollowed_dead',

  CAIMAN_SWIM: 'anim_caiman_swim',
  CAIMAN_AMBUSH: 'anim_caiman_ambush',
  CAIMAN_LUNGE: 'anim_caiman_lunge',

  BOSS_IDLE: 'anim_boss_idle',
  BOSS_WALK: 'anim_boss_walk',
  BOSS_TELEGRAPH: 'anim_boss_telegraph',
  BOSS_ATTACK: 'anim_boss_attack',
  BOSS_PHASE2: 'anim_boss_phase2',
  BOSS_PHASE3: 'anim_boss_phase3',
  BOSS_PHASE3_ATTACK: 'anim_boss_phase3_attack',
  BOSS_COUNT_BONES: 'anim_boss_count_bones',
  BOSS_STAGGERED: 'anim_boss_staggered',
  BOSS_DEAD: 'anim_boss_dead',

  EL_SILBON_IDLE: 'anim_boss_idle',
  EL_SILBON_WALK: 'anim_boss_walk',
  EL_SILBON_TELEGRAPH: 'anim_boss_telegraph',
  EL_SILBON_ATTACK: 'anim_boss_attack',
  EL_SILBON_PHASE2: 'anim_boss_phase2',
  EL_SILBON_PHASE3: 'anim_boss_phase3',
  EL_SILBON_PHASE3_ATTACK: 'anim_boss_phase3_attack',
  EL_SILBON_COUNT_BONES: 'anim_boss_count_bones',
  EL_SILBON_STAGGERED: 'anim_boss_staggered',
  EL_SILBON_DEAD: 'anim_boss_dead',

  TURECO_RUN: 'anim_tureco_run',

  MARANA_PATROL: 'anim_marana_patrol',
  MARANA_TELEGRAPH: 'anim_marana_telegraph',
  MARANA_LUNGE: 'anim_marana_lunge',
  MARANA_DEAD: 'anim_marana_dead',

  ANIMA_FLOAT: 'anim_anima_float',
  ANIMA_CHARGE: 'anim_anima_charge',
  ANIMA_CAST: 'anim_anima_cast',
  ANIMA_DEAD: 'anim_anima_dead',

  BARREL_UNLIT: 'anim_barrel_unlit',
  BARREL_LIT: 'anim_barrel_lit',
  PARRY_FLASH: 'anim_parry_flash'
} as const;

const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

function bayerThreshold(x: number, y: number): number {
  const row = BAYER_4X4[((y % 4) + 4) % 4]!;
  return (row[((x % 4) + 4) % 4]! + 0.5) / 16;
}

class PixelCanvas {
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;

  constructor(ctx: CanvasRenderingContext2D, width: number, height: number) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this.ctx.imageSmoothingEnabled = false;
  }

  px(x: number, y: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    this.ctx.fillStyle = color;
    while (true) {
      this.ctx.fillRect(ix0, iy0, thickness, thickness);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  ditherRect(
    x: number,
    y: number,
    w: number,
    h: number,
    colorA: string,
    colorB: string,
    ratioB: number
  ): void {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iw = Math.floor(w);
    const ih = Math.floor(h);
    for (let py = 0; py < ih; py++) {
      for (let px = 0; px < iw; px++) {
        const useB = ratioB > bayerThreshold(ix + px, iy + py);
        this.ctx.fillStyle = useB ? colorB : colorA;
        this.ctx.fillRect(ix + px, iy + py, 1, 1);
      }
    }
  }

  circle(cx: number, cy: number, radius: number, color: string): void {
    const r2 = radius * radius;
    const minX = Math.floor(cx - radius);
    const maxX = Math.ceil(cx + radius);
    const minY = Math.floor(cy - radius);
    const maxY = Math.ceil(cy + radius);
    this.ctx.fillStyle = color;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    const minX = Math.floor(cx - rx);
    const maxX = Math.ceil(cx + rx);
    const minY = Math.floor(cy - ry);
    const maxY = Math.ceil(cy + ry);
    this.ctx.fillStyle = color;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  /**
   * Draws a razor-sharp crescent weapon smear arc (inspired by Ref. 4 & 5 combat sheets).
   * Tapers smoothly from a wide leading blade edge to a 1px needle tail.
   */
  crescentArc(
    cx: number,
    cy: number,
    radius: number,
    maxThickness: number,
    startRad: number,
    endRad: number,
    outerColor: string,
    midColor: string,
    innerColor: string,
    clipMinX = 0,
    clipMaxX = this.width - 1
  ): void {
    const steps = Math.max(24, Math.ceil(Math.abs(endRad - startRad) * radius * 2.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 = trailing tail, 1 = leading blade tip
      const angle = startRad + (endRad - startRad) * t;
      // Asymmetric teardrop taper: needle thin at tail, thick near 0.72..0.95, crisp tip
      const thickness = Math.max(1, Math.round(Math.pow(Math.sin(t * Math.PI * 0.92), 0.7) * maxThickness));
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      for (let d = 0; d < thickness; d++) {
        const r = radius - d;
        if (r <= 1) continue;
        const px = Math.round(cx + cosA * r);
        const py = Math.round(cy + sinA * r);
        if (px < clipMinX || px > clipMaxX || py < 0 || py >= this.height) continue;

        let col = midColor;
        if (d === 0 && t > 0.25) {
          col = outerColor;
        } else if (d >= thickness - 1 && thickness > 2) {
          col = innerColor;
        }
        this.px(px, py, col);
      }
    }
  }

  /**
   * Draws a flowing S-curve cloth ribbon (scarf tail / tattered sash).
   */
  clothTail(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    waveAmp: number,
    wavePhase: number,
    thicknessStart: number,
    mainColor: string,
    highlightColor: string
  ): void {
    const dist = Math.max(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4));
    for (let i = 0; i <= dist; i++) {
      const t = i / dist;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI * 1.5 + wavePhase) * waveAmp * t;
      const thick = Math.max(1, Math.round(thicknessStart * (1 - t * 0.65)));
      this.rect(Math.round(x), Math.round(y), thick, thick, mainColor);
      if (t < 0.7) {
        this.px(Math.round(x), Math.round(y), highlightColor);
      }
    }
  }

  /**
   * Applies a crisp 1px dark outline around all opaque pixels inside a frame box
   * (classic GBA Fire Emblem / Blasphemous pixel-art finish).
   */
  applyOutline(ox: number, oy: number, w: number, h: number, outlineColor: string): void {
    const img = this.ctx.getImageData(ox, oy, w, h);
    const data = img.data;
    const toOutline: number[] = [];

    const isOpaque = (x: number, y: number): boolean => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      return (data[(y * w + x) * 4 + 3] ?? 0) > 160;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (isOpaque(x, y)) continue;
        if (
          isOpaque(x - 1, y) ||
          isOpaque(x + 1, y) ||
          isOpaque(x, y - 1) ||
          isOpaque(x, y + 1)
        ) {
          toOutline.push(x, y);
        }
      }
    }

    this.ctx.fillStyle = outlineColor;
    for (let i = 0; i < toOutline.length; i += 2) {
      this.ctx.fillRect(ox + toOutline[i]!, oy + toOutline[i + 1]!, 1, 1);
    }
  }
}

// Micro 3x5 pixel bitmap font for corroded industrial signage (zero real brands/politics)
const MICRO_FONT_3X5: Record<string, readonly string[]> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '101', '101', '101'],
  N: ['110', '101', '101', '101', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '-': ['000', '000', '111', '000', '000'],
  '.': ['000', '000', '000', '000', '010'],
  ' ': ['000', '000', '000', '000', '000']
};

function drawMicroText(
  pc: PixelCanvas,
  text: string,
  startX: number,
  startY: number,
  color: string,
  wearSeed = 0
): void {
  const upper = text.toUpperCase();
  let cursorX = startX;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper.charAt(i);
    const glyph = MICRO_FONT_3X5[ch] ?? MICRO_FONT_3X5[' ']!;
    for (let gy = 0; gy < 5; gy++) {
      const row = glyph[gy] ?? '000';
      for (let gx = 0; gx < 3; gx++) {
        if (row.charAt(gx) === '1') {
          const hash = ((cursorX + gx) * 37 + (startY + gy) * 17 + wearSeed) % 19;
          if (hash !== 0) {
            pc.px(cursorX + gx, startY + gy, color);
          }
        }
      }
    }
    cursorX += 4;
  }
}

export class PixelTextureFactory {
  private static createCanvas(
    scene: Phaser.Scene,
    key: string,
    width: number,
    height: number,
    drawFn: (pc: PixelCanvas, tex: Phaser.Textures.CanvasTexture) => void
  ): void {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, width, height);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, width, height);
    const pc = new PixelCanvas(ctx, width, height);
    drawFn(pc, tex);
    tex.refresh();
  }

  private static registerGridFrames(
    tex: Phaser.Textures.CanvasTexture,
    frameW: number,
    frameH: number,
    count: number
  ): void {
    for (let i = 0; i < count; i++) {
      tex.add(i, 0, i * frameW, 0, frameW, frameH);
    }
  }

  static generateAll(scene: Phaser.Scene): void {
    this.generatePlayerSheet(scene);
    this.generatePlayerSheet(scene,true);
    for(const kind of ['hollowed_sheet','mini_remachador','mini_campanera']) this.generateHollowedSheet(scene,kind);
    this.generateCaimanSheet(scene);
    this.generateBossMachinistSheet(scene);
    this.generateTurecoHoundSheet(scene);
    this.generateBarrelSheet(scene);
    this.generateParryFlashSheet(scene);
    this.generateMaranaSheet(scene);
    this.generateAnimaBrasaSheet(scene);
    this.generateTiles(scene);
    this.generateProps(scene);
    this.generateHudIcons(scene);
    this.generateLightMasks(scene);
    this.registerAnimations(scene);
  }

  /**
   * Protagonista (48x48, 39 frames) — Estilo Video de Referencia Hito 3:
   * Silueta oscura afilada (manto/poncho fluido + bufanda rojo-óxido ágil) en contraste extremo
   * contra el arma brillante blanco-plata ceniza (#EEF2F4 / #D9C9A3), ataques súper fluidos
   * (light 6f @ 18 FPS con estocada horizontal y volutas de viento; heavy 7f @ 16 FPS con slam
   * y ondas de polvo a ambos lados; death 6f disolviéndose en ceniza con el arma clavada).
   */
  private static generatePlayerSheet(scene: Phaser.Scene,cane=false): void {
    const fw = 48;
    const fh = 48;
    const totalFrames = 70;
    const SILVER_BRIGHT = '#EEF2F4';
    const SILVER_WARM = '#D9C9A3';

    this.createCanvas(scene, cane ? "player_cane" : TEXTURE_KEYS.PLAYER_SHEET, fw * totalFrames, fh, (pc, tex) => {
      const drawDarkCloak = (
        cx: number,
        topY: number,
        botY: number,
        flareL: number,
        flareR: number,
        flutter: number,
        hurt: boolean
      ): void => {
        const core = hurt ? PALETTE.BLOOD_DRY : PALETTE.TUNNEL_SHADOW;
        const mid = hurt ? PALETTE.BLOOD_FRESH : PALETTE.WET_CONCRETE_DARK;
        const rim = hurt ? SILVER_BRIGHT : '#667883';

        const h = Math.max(4, botY - topY);
        for (let dy = 0; dy <= h; dy++) {
          const t = dy / h;
          const left = Math.round(cx - 4 - flareL * t + (t > 0.45 ? flutter * (t - 0.45) * 2.2 : 0));
          const right = Math.round(cx + 4 + flareR * t);
          const y = topY + dy;

          if (dy >= h - 2) {
            for (let x = left; x <= right; x++) {
              const notch = Math.abs((x - cx) * 3 + Math.round(flutter)) % 4;
              if (dy === h && notch > 1) continue;
              if (dy === h - 1 && notch === 3) continue;
              pc.px(x, y, x < cx ? core : mid);
            }
            continue;
          }

          pc.rect(left, y, right - left + 1, 1, core);
          const midStart = left + Math.max(2, Math.floor((right - left) * 0.45));
          pc.rect(midStart, y, Math.max(1, right - midStart), 1, mid);
          if (!hurt && dy > 1) {
            // Cool folds and a narrow lantern-side reflection on the hem.
            pc.px(left, y, '#455768');
            pc.px(midStart, y, '#374854');
            if (dy > 5) pc.px(right - 2, y, '#10161e');
            if (dy === 7) pc.rect(midStart - 1, y, 3, 1, '#997254');
          }
          pc.px(right, y, !hurt && dy > 5 ? '#ab7650' : rim);
          if (dy <= 1) {
            pc.rect(left + 1, y, Math.max(1, right - left - 1), 1, rim);
          }
        }
      };

      const drawLeg = (
        hipX: number,
        hipY: number,
        kneeX: number,
        kneeY: number,
        footX: number,
        footY: number,
        shade: string
      ): void => {
        pc.line(hipX, hipY, kneeX, kneeY, shade, 2);
        pc.line(kneeX, kneeY, footX, footY - 1, shade, 2);
        pc.line(kneeX, kneeY,footX,footY-2,'#364353',2);
        pc.px(kneeX+1,kneeY,'#878c85');
        pc.rect(footX - 1, footY - 3, 3, 3, '#482d26');
        pc.rect(footX - 1, footY - 2, 5, 2, '#191925');
        pc.rect(footX+1,footY-2,2,1,'#98715a');
      };

      const drawWindCurl = (x: number, y: number, flipY = false): void => {
        const s = flipY ? -1 : 1;
        pc.px(x, y, SILVER_BRIGHT);
        pc.px(x + 1, y - s, SILVER_BRIGHT);
        pc.px(x + 2, y - s, PALETTE.BONE_PALE);
        pc.px(x + 3, y, PALETTE.BONE_PALE);
        pc.px(x + 2, y + s, PALETTE.ASH_MOTE);
      };

      const drawSurvivor = (
        idx: number,
        opts: {
          bobY?: number;
          leanX?: number;
          frontFootX?: number;
          backFootX?: number;
          frontKneeY?: number;
          backKneeY?: number;
          crouch?: boolean;
          scarfWave?: number;
          scarfLift?: number;
          cloakFlutter?: number;
          weaponMode?:
            | 'idle'
            | 'run'
            | 'light_0'
            | 'light_1'
            | 'light_2'
            | 'light_3'
            | 'light_4'
            | 'light_5'
            | 'heavy_0'
            | 'heavy_1'
            | 'heavy_2'
            | 'heavy_3'
            | 'heavy_4'
            | 'heavy_5'
            | 'heavy_6'
            | 'machete_l0'
            | 'machete_l1'
            | 'machete_l2'
            | 'machete_l3'
            | 'machete_l4'
            | 'machete_h0'
            | 'machete_h1'
            | 'machete_h2'
            | 'machete_h3'
            | 'machete_h4'
            | 'pipe_l0'
            | 'pipe_l1'
            | 'pipe_l2'
            | 'pipe_l3'
            | 'pipe_l4'
            | 'pipe_h0'
            | 'pipe_h1'
            | 'pipe_h2'
            | 'pipe_h3'
            | 'pipe_h4'
            | 'pipe_h5'
            | 'parry'
            | 'heal';
          lampMode?: 'carry' | 'belt' | 'off';
          climbPhase?: number;
          rollPhase?: number;
          hurt?: boolean;
          deathStep?: number; // 0..5
        }
      ): void => {
        const ox = idx * fw;
        const bob = opts.bobY ?? 0;
        const lean = opts.leanX ?? 0;
        const moving=opts.weaponMode==='run';
        const resting=idx<=3||(idx>=60&&idx<=63);
        const baseY = moving||resting ? 46 : 46 + bob;

        // Compact dodge roll with scarf & bright ash streak
        if (opts.rollPhase !== undefined) {
          const cx = ox + 25;
          const cy = baseY - 8;
          pc.px(ox + 8, baseY - 4, PALETTE.BONE_PALE);
          pc.px(ox + 12, baseY - 8, PALETTE.ASH_MOTE);
          pc.px(ox + 14, baseY - 12, SILVER_BRIGHT);
          pc.ellipse(cx, cy, 7.5, 6.5, PALETTE.TUNNEL_SHADOW);
          pc.ellipse(cx + 1, cy - 1, 5.5, 4.5, PALETTE.WET_CONCRETE_DARK);
          pc.clothTail(
            cx - 5,
            cy - (opts.rollPhase === 0 ? 3 : -2),
            cx - 15,
            cy - (opts.rollPhase === 0 ? 5 : 1),
            2,
            opts.rollPhase * 2,
            2,
            PALETTE.BLOOD_DRY,
            PALETTE.BLOOD_FRESH
          );
          // Bright weapon glint tucked during roll
          pc.line(cx - 2, cy + 2, cx + 6, cy - 2, SILVER_BRIGHT, 1);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          return;
        }

        // Video-inspired 6-frame Death: collapse -> dissolve into flat dark ash mound + bright silver weapon planted!
        if (opts.deathStep !== undefined) {
          const s = opts.deathStep;
          if (s === 0) {
            drawDarkCloak(ox + 22, baseY - 22, baseY - 4, 5, 4, -1, false);
            pc.ellipse(ox + 24, baseY - 25, 3.8, 3.8, PALETTE.TUNNEL_SHADOW);
            pc.rect(ox + 20, baseY - 23, 7, 2, PALETTE.BLOOD_DRY);
            pc.line(ox + 26, baseY - 14, ox + 35, baseY - 5, SILVER_BRIGHT, 2);
            pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          } else if (s === 1) {
            drawDarkCloak(ox + 22, baseY - 15, baseY - 2, 7, 6, 0, false);
            pc.ellipse(ox + 23, baseY - 17, 3.5, 3.2, PALETTE.TUNNEL_SHADOW);
            pc.rect(ox + 19, baseY - 15, 7, 2, PALETTE.BLOOD_DRY);
            pc.line(ox + 29, baseY - 18, ox + 31, baseY - 2, SILVER_BRIGHT, 2);
            pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          } else if (s === 2) {
            pc.ellipse(ox + 21, baseY - 4, 11, 4.5, PALETTE.TUNNEL_SHADOW);
            pc.ellipse(ox + 21, baseY - 5, 8, 2.5, PALETTE.WET_CONCRETE_DARK);
            pc.rect(ox + 16, baseY - 5, 6, 2, PALETTE.BLOOD_DRY);
            // Bright silver weapon planting vertically into ground
            pc.line(ox + 31, baseY - 20, ox + 30, baseY - 1, SILVER_BRIGHT, 2);
            pc.px(ox + 31, baseY - 20, SILVER_WARM);
            pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
            pc.px(ox + 17, baseY - 11, PALETTE.ASH_MOTE);
            pc.px(ox + 24, baseY - 10, PALETTE.BONE_PALE);
          } else {
            // s = 3, 4, 5: flat dark ash puddle/mound + gleaming planted weapon + rising pale ash thread
            const moundH = s === 3 ? 3 : 2;
            pc.ellipse(ox + 20, baseY - 2, 12, moundH, PALETTE.TUNNEL_SHADOW);
            pc.rect(ox + 11, baseY - 2, 18, 2, PALETTE.WET_CONCRETE_DARK);
            pc.px(ox + 17, baseY - 2, PALETTE.BLOOD_CLOT);
            // Gleaming weapon planted vertically (iconic video death!)
            pc.line(ox + 30, baseY - 18, ox + 30, baseY - 1, SILVER_BRIGHT, 2);
            pc.line(ox + 29, baseY - 17, ox + 29, baseY - 2, PALETTE.BONE_PALE, 1);
            pc.rect(ox + 28, baseY - 14, 5, 1, SILVER_WARM); // hilt/wrap glint
            pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
            // Rising pale ash thread
            const rise = (s - 3) * 4;
            pc.line(ox + 20, baseY - 5 - rise, ox + 22, baseY - 13 - rise, PALETTE.ASH_MOTE);
            pc.px(ox + 21, baseY - 16 - rise, PALETTE.BONE_PALE);
            if (s < 5) {
              pc.px(ox + 14, baseY - 6 - rise, PALETTE.FOG_VEIL);
              pc.px(ox + 26, baseY - 8 - rise, PALETTE.ASH_MOTE);
            }
          }
          return;
        }

        const crouchOff = opts.crouch ? 7 : 0;
        const cx = ox + 20 + lean;
        const bounce=moving||resting?bob:0;
        const headY = baseY - 29 + crouchOff + bounce;
        const torsoY = baseY - 22 + crouchOff + bounce;
        const hipY = baseY - 11 + (opts.crouch ? 3 : 0);

        // Climb
        if (opts.climbPhase !== undefined) {
          const armL = opts.climbPhase === 0 ? -5 : 1;
          const armR = opts.climbPhase === 0 ? 1 : -5;
          drawLeg(cx - 3, hipY, cx - 4, hipY + 5, cx - 3, baseY - (opts.climbPhase === 0 ? 1 : 3), PALETTE.TUNNEL_SHADOW);
          drawLeg(cx + 2, hipY, cx + 3, hipY + 5, cx + 2, baseY - (opts.climbPhase === 0 ? 3 : 1), PALETTE.WET_CONCRETE_DARK);
          pc.line(cx - 5, torsoY + 3, cx - 7, torsoY + armL, PALETTE.WET_CONCRETE_DARK, 2);
          pc.line(cx + 4, torsoY + 3, cx + 6, torsoY + armR, PALETTE.BRUTAL_SLATE, 2);
          drawDarkCloak(cx, torsoY, hipY + 3, 2, 2, opts.climbPhase === 0 ? -1 : 1, false);
          pc.ellipse(cx, headY + 2, 3.8, 3.8, PALETTE.TUNNEL_SHADOW);
          pc.rect(cx - 4, torsoY - 1, 8, 2, PALETTE.BLOOD_DRY);
          // Silver weapon strapped diagonally on back
          pc.line(cx - 6, torsoY - 3, cx + 5, hipY + 2, SILVER_BRIGHT, 1);
          pc.rect(cx + 3, hipY - 2, 3, 4, PALETTE.LAMP_AMBER);
          pc.px(cx + 4, hipY - 1, PALETTE.SPARK_CORE);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          return;
        }

        // 1. Agile dark legs with bent knees
        const bfX = cx + (opts.backFootX ?? -5);
        const ffX = cx + (opts.frontFootX ?? 5);
        const bkY = hipY + (opts.backKneeY ?? 5);
        const fkY = hipY + (opts.frontKneeY ?? 5);
        const wave=opts.scarfWave??idx*.75;
        const liftFront=moving?Math.round(Math.max(0,Math.sin(wave))*6):0;
        const liftBack=moving?Math.round(Math.max(0,-Math.sin(wave))*6):0;
        drawLeg(cx-2,hipY,Math.round((cx-2+bfX)/2)+1+Math.floor(liftBack/2),bkY-Math.floor(liftBack/2),bfX,baseY-liftBack,PALETTE.TUNNEL_SHADOW);
        drawLeg(cx+1,hipY,Math.round((cx+1+ffX)/2)+2+Math.floor(liftFront/2),fkY-Math.floor(liftFront/2),ffX,baseY-liftFront,PALETTE.BRUTAL_SLATE);

        // 3. Deep Dark Bell-Shaped Tattered Cloak / Poncho (video silhouette!)
        drawDarkCloak(
          cx,
          torsoY,
          hipY + (opts.crouch ? 1 : 4),
          4 + (lean > 0 ? 2 : 0),
          3 + (lean > 0 ? 1 : 0),
          opts.cloakFlutter ?? 0,
          opts.hurt === true
        );

        const armSwing=moving?Math.round(Math.sin(wave)*2):0;
        traveller(pc,cx,torsoY,headY,idx,wave,opts.scarfLift??0,armSwing);
        // 5. Oil Lantern (warm golden counter-accent)
        if (opts.lampMode !== 'off') {
          const lx = opts.lampMode === 'belt' ? cx - 4 : cx + 6;
          const ly = opts.lampMode === 'belt' ? hipY - 1 : torsoY + 4+armSwing;
          pc.rect(lx, ly - 1, 3, 1, PALETTE.OXIDE_MID);
          pc.rect(lx, ly, 3, 4, PALETTE.LAMP_AMBER);
          pc.px(lx + 1, ly + 1, PALETTE.SPARK_CORE);
          pc.rect(lx, ly + 4, 3, 1, PALETTE.OXIDE_MID);
        }

        // 6. HIGH-CONTRAST BRIGHT ASH-SILVER WEAPON & VIDEO-INSPIRED ATTACK FX!
        const wMode = opts.weaponMode ?? 'idle';
        if (cane && wMode!=='heal') {
          // The separate luminous cane overlay follows the grip instead of the steel prop.
          pc.applyOutline(ox,0,fw,fh,PALETTE.ABYSS_VOID);
          if (wMode==='light_1'||wMode==='heavy_3')
            pc.crescentArc(cx+3,torsoY+5,19,8,-1.35,1.15,'#f8f2b0','#b6e676','#7fb255',ox+1,ox+fw-2);
          return;
        }
        if (wMode === 'idle' || wMode === 'run') {
          const tipY = wMode === 'run' ? torsoY + 11+armSwing : torsoY + 13;
          pc.line(cx + 2, torsoY + 7, cx + 14, tipY, PALETTE.BONE_PALE, 2);
          pc.line(cx + 3, torsoY + 7, cx + 15, tipY, SILVER_BRIGHT, 1);
          pc.px(cx + 3, torsoY + 7, SILVER_WARM);
        } else if (wMode === 'light_0') {
          // Anticipation crouch: weapon coiled tightly back
          pc.line(cx - 2, torsoY + 4, cx - 12, torsoY + 1, PALETTE.BONE_PALE, 2);
          pc.line(cx - 3, torsoY + 3, cx - 13, torsoY, SILVER_BRIGHT, 1);
        } else if (wMode === 'light_1') {
          // EXPLOSIVE HORIZONTAL LUNGE THRUST + LONG WHITE STREAK + WIND CURLS!
          pc.line(cx + 2, torsoY + 4, cx + 24, torsoY + 4, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          // Blazing horizontal white-silver spear/slash streak
          pc.rect(cx + 6, torsoY + 3, 21, 3, SILVER_BRIGHT);
          pc.rect(cx + 12, torsoY + 2, 14, 1, PALETTE.BONE_PALE);
          pc.line(cx + 2, torsoY + 4, cx + 25, torsoY + 4, PALETTE.SPARK_CORE);
          // Curling white wind wisps & sparks shooting forward (signature video detail!)
          drawWindCurl(cx + 16, torsoY - 3, false);
          drawWindCurl(cx + 18, torsoY + 10, true);
          pc.px(cx + 25, torsoY + 1, SILVER_BRIGHT);
          pc.px(cx + 23, torsoY + 8, SILVER_WARM);
          return;
        } else if (wMode === 'light_2') {
          // Peak extension + lingering crescent wind curls & pixel sparks
          pc.line(cx + 3, torsoY + 4, cx + 22, torsoY + 5, SILVER_BRIGHT, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(
            cx + 6,
            torsoY + 4,
            19,
            5,
            -Math.PI * 0.45,
            Math.PI * 0.28,
            SILVER_BRIGHT,
            PALETTE.BONE_PALE,
            PALETTE.ASH_MOTE,
            ox + 1,
            ox + fw - 2
          );
          drawWindCurl(cx + 20, torsoY - 4, false);
          pc.px(cx + 24, torsoY + 8, SILVER_BRIGHT);
          pc.px(cx + 22, torsoY + 1, PALETTE.BONE_PALE);
          return;
        } else if (wMode === 'light_3') {
          pc.line(cx + 3, torsoY + 6, cx + 19, torsoY + 11, SILVER_BRIGHT, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(
            cx + 6,
            torsoY + 5,
            17,
            2,
            -Math.PI * 0.1,
            Math.PI * 0.35,
            PALETTE.BONE_PALE,
            PALETTE.ASH_MOTE,
            PALETTE.FOG_VEIL,
            ox + 1,
            ox + fw - 2
          );
          return;
        } else if (wMode === 'light_4' || wMode === 'light_5') {
          const drop = wMode === 'light_4' ? 14 : 13;
          pc.line(cx + 2, torsoY + 7, cx + 16, torsoY + drop, SILVER_BRIGHT, 2);
        } else if (wMode === 'heavy_0') {
          pc.line(cx - 2, torsoY + 2, cx - 11, torsoY - 7, SILVER_BRIGHT, 2);
        } else if (wMode === 'heavy_1') {
          // High overhead hoist with gleaming flash
          pc.line(cx, torsoY - 1, cx - 9, torsoY - 21, SILVER_BRIGHT, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.line(cx - 12, torsoY - 21, cx - 6, torsoY - 21, SILVER_BRIGHT);
          pc.line(cx - 9, torsoY - 24, cx - 9, torsoY - 18, SILVER_BRIGHT);
          pc.px(cx - 9, torsoY - 21, PALETTE.SPARK_CORE);
          return;
        } else if (wMode === 'heavy_2') {
          // Sweeping massive white-silver vertical crescent arc!
          pc.line(cx + 2, torsoY + 1, cx + 19, torsoY + 9, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(
            cx + 4,
            torsoY + 3,
            22,
            8,
            -Math.PI * 0.85,
            Math.PI * 0.22,
            SILVER_BRIGHT,
            PALETTE.BONE_PALE,
            SILVER_WARM,
            ox + 1,
            ox + fw - 2
          );
          return;
        } else if (wMode === 'heavy_3') {
          // CRUSHING GROUND SLAM + TWIN SYMMETRICAL WHITE DUST WAVES LEFT & RIGHT (video signature!)
          pc.line(cx + 2, torsoY + 5, cx + 21, baseY - 2, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(
            cx + 4,
            torsoY + 5,
            21,
            5,
            -Math.PI * 0.45,
            Math.PI * 0.34,
            SILVER_BRIGHT,
            PALETTE.BONE_PALE,
            PALETTE.ASH_MOTE,
            ox + 1,
            ox + fw - 2
          );
          // Twin dust puffs erupting left & right from impact point (cx+19, baseY-2)
          const ix = Math.min(ox + fw - 7, cx + 18);
          pc.ellipse(ix - 5, baseY - 3, 4, 2.5, SILVER_BRIGHT);
          pc.ellipse(ix + 4, baseY - 3, 4, 2.5, SILVER_BRIGHT);
          pc.px(ix - 9, baseY - 5, PALETTE.BONE_PALE);
          pc.px(ix + 6, baseY - 6, PALETTE.BONE_PALE);
          pc.px(ix, baseY - 8, PALETTE.SPARK_CORE);
          return;
        } else if (wMode === 'heavy_4') {
          // Dust clouds rolling outward
          pc.line(cx + 2, torsoY + 6, cx + 20, baseY - 2, SILVER_BRIGHT, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          const ix = Math.min(ox + fw - 6, cx + 18);
          pc.ellipse(ix - 8, baseY - 4, 3, 2, PALETTE.BONE_PALE);
          pc.ellipse(ix + 5, baseY - 4, 3, 2, PALETTE.BONE_PALE);
          pc.px(ix - 11, baseY - 6, PALETTE.ASH_MOTE);
          pc.px(ix + 6, baseY - 7, PALETTE.ASH_MOTE);
          return;
        } else if (wMode === 'heavy_5' || wMode === 'heavy_6') {
          const lift = wMode === 'heavy_5' ? 15 : 13;
          pc.line(cx + 2, torsoY + 7, cx + 17, torsoY + lift, SILVER_BRIGHT, 2);
        } else if (wMode === 'machete_l0') {
          // Agile curved wide machete coiled low
          pc.line(cx - 2, torsoY + 6, cx - 12, torsoY + 2, SILVER_BRIGHT, 3);
        } else if (wMode === 'machete_l1') {
          // Wide diagonal crescent sweep #1 (up-to-down)
          pc.line(cx + 2, torsoY + 2, cx + 18, torsoY - 4, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 4, torsoY + 2, 20, 6, -Math.PI * 0.85, Math.PI * 0.15, SILVER_BRIGHT, PALETTE.BONE_PALE, PALETTE.ASH_MOTE, ox + 1, ox + fw - 2);
          drawWindCurl(cx + 18, torsoY - 6, false);
          return;
        } else if (wMode === 'machete_l2') {
          // Double crescent follow-up slash #2 (reverse diagonal!)
          pc.line(cx + 3, torsoY + 6, cx + 20, torsoY + 12, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 5, torsoY + 4, 21, 7, -Math.PI * 0.35, Math.PI * 0.55, SILVER_BRIGHT, PALETTE.BONE_PALE, SILVER_WARM, ox + 1, ox + fw - 2);
          drawWindCurl(cx + 19, torsoY + 11, true);
          return;
        } else if (wMode === 'machete_l3' || wMode === 'machete_l4') {
          pc.line(cx + 2, torsoY + 6, cx + 16, torsoY + (wMode === 'machete_l3' ? 13 : 11), SILVER_BRIGHT, 2);
        } else if (wMode === 'machete_h0') {
          pc.line(cx - 3, torsoY + 1, cx - 14, torsoY - 10, SILVER_BRIGHT, 3);
        } else if (wMode === 'machete_h1') {
          // Agile spinning wide curved cleave
          pc.line(cx + 2, torsoY + 1, cx + 21, torsoY + 2, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 4, torsoY + 2, 23, 8, -Math.PI * 0.95, Math.PI * 0.35, SILVER_BRIGHT, PALETTE.BONE_PALE, SILVER_WARM, ox + 1, ox + fw - 2);
          drawWindCurl(cx + 20, torsoY - 6, false);
          return;
        } else if (wMode === 'machete_h2') {
          // Full 240-deg follow-through crescent
          pc.line(cx + 3, torsoY + 5, cx + 20, torsoY + 14, SILVER_BRIGHT, 3);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 4, torsoY + 4, 22, 6, -Math.PI * 0.25, Math.PI * 0.65, SILVER_BRIGHT, PALETTE.BONE_PALE, PALETTE.ASH_MOTE, ox + 1, ox + fw - 2);
          return;
        } else if (wMode === 'machete_h3' || wMode === 'machete_h4') {
          pc.line(cx + 2, torsoY + 6, cx + 16, torsoY + 12, SILVER_BRIGHT, 2);
        } else if (wMode === 'pipe_l0') {
          // Heavy flanged steel pipe hoisted behind shoulder
          pc.line(cx - 2, torsoY + 1, cx - 13, torsoY - 11, SILVER_BRIGHT, 3);
          pc.rect(cx - 15, torsoY - 13, 5, 5, SILVER_WARM);
        } else if (wMode === 'pipe_l1') {
          // Brutal horizontal blunt sweep with thick heavy white wave
          pc.line(cx + 2, torsoY + 4, cx + 21, torsoY + 6, SILVER_BRIGHT, 3);
          pc.rect(cx + 19, torsoY + 3, 5, 5, SILVER_WARM);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 4, torsoY + 4, 21, 9, -Math.PI * 0.65, Math.PI * 0.3, SILVER_BRIGHT, PALETTE.BONE_PALE, SILVER_WARM, ox + 1, ox + fw - 2);
          return;
        } else if (wMode === 'pipe_l2') {
          pc.line(cx + 2, torsoY + 6, cx + 20, torsoY + 13, SILVER_BRIGHT, 3);
          pc.rect(cx + 18, torsoY + 11, 5, 5, SILVER_WARM);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 5, torsoY + 5, 20, 4, -Math.PI * 0.05, Math.PI * 0.38, PALETTE.BONE_PALE, PALETTE.ASH_MOTE, PALETTE.FOG_VEIL, ox + 1, ox + fw - 2);
          return;
        } else if (wMode === 'pipe_l3' || wMode === 'pipe_l4') {
          pc.line(cx + 2, torsoY + 7, cx + 17, torsoY + 14, SILVER_BRIGHT, 3);
          pc.rect(cx + 16, torsoY + 12, 4, 4, SILVER_WARM);
        } else if (wMode === 'pipe_h0' || wMode === 'pipe_h1') {
          // Towering two-handed overhead heave
          const topY = wMode === 'pipe_h1' ? torsoY - 22 : torsoY - 15;
          pc.line(cx, torsoY - 1, cx - 8, topY, SILVER_BRIGHT, 3);
          pc.rect(cx - 11, topY - 2, 6, 5, SILVER_WARM);
          if (wMode === 'pipe_h1') {
            pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
            pc.line(cx - 12, topY, cx - 4, topY, SILVER_BRIGHT);
            pc.px(cx - 8, topY, PALETTE.SPARK_CORE);
            return;
          }
        } else if (wMode === 'pipe_h2') {
          // Colossal thick vertical crushing arc!
          pc.line(cx + 2, torsoY + 1, cx + 21, torsoY + 10, SILVER_BRIGHT, 3);
          pc.rect(cx + 19, torsoY + 8, 5, 5, SILVER_WARM);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 3, torsoY + 3, 23, 10, -Math.PI * 0.9, Math.PI * 0.25, SILVER_BRIGHT, PALETTE.BONE_PALE, SILVER_WARM, ox + 1, ox + fw - 2);
          return;
        } else if (wMode === 'pipe_h3') {
          // Earth-shattering seismic slam + massive twin white shockwave puffs!
          pc.line(cx + 2, torsoY + 5, cx + 22, baseY - 2, SILVER_BRIGHT, 3);
          pc.rect(cx + 20, baseY - 5, 5, 5, SILVER_WARM);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.crescentArc(cx + 4, torsoY + 5, 22, 7, -Math.PI * 0.5, Math.PI * 0.36, SILVER_BRIGHT, PALETTE.BONE_PALE, PALETTE.ASH_MOTE, ox + 1, ox + fw - 2);
          const ix = Math.min(ox + fw - 7, cx + 19);
          pc.ellipse(ix - 6, baseY - 4, 5, 3.5, SILVER_BRIGHT);
          pc.ellipse(ix + 5, baseY - 4, 5, 3.5, SILVER_BRIGHT);
          pc.px(ix - 11, baseY - 7, PALETTE.BONE_PALE);
          pc.px(ix + 6, baseY - 8, PALETTE.BONE_PALE);
          pc.px(ix, baseY - 10, PALETTE.SPARK_CORE);
          return;
        } else if (wMode === 'pipe_h4' || wMode === 'pipe_h5') {
          pc.line(cx + 2, torsoY + 7, cx + 19, baseY - (wMode === 'pipe_h4' ? 2 : 5), SILVER_BRIGHT, 3);
          pc.rect(cx + 17, baseY - (wMode === 'pipe_h4' ? 5 : 8), 5, 4, SILVER_WARM);
        } else if (wMode === 'parry') {
          pc.line(cx + 6, torsoY + 12, cx + 15, torsoY - 9, SILVER_BRIGHT, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.line(cx + 6, torsoY, cx + 16, torsoY, SILVER_BRIGHT);
          pc.line(cx + 11, torsoY - 5, cx + 11, torsoY + 5, PALETTE.FIRE_GOLD);
          pc.px(cx + 11, torsoY, PALETTE.SPARK_CORE);
          return;
        } else if (wMode === 'heal') {
          pc.rect(cx + 4, headY + 3, 3, 5, SILVER_WARM);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.px(cx + 6, headY, PALETTE.FIRE_GOLD);
          pc.px(cx + 5, headY - 3, PALETTE.LAMP_AMBER);
          return;
        }

        pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
      };

      // Keep attack frame IDs stable. New motion keys occupy the spare tail.
      [0,60,1,61,2,62,3,63].forEach((frame,i)=>{
        const phase=i*Math.PI/4;
        drawSurvivor(frame,{bobY:Math.round(Math.sin(phase)),scarfWave:phase,cloakFlutter:Math.round(Math.cos(phase))});
      });
      [4,64,5,65,6,66,7,67,8,68,9,69].forEach((frame,i)=>{
        const phase=i*Math.PI/6;
        const stride=Math.round(7*Math.cos(phase));
        drawSurvivor(frame,{bobY:Math.round(Math.cos(phase*2)),leanX:3,backFootX:stride-2,frontFootX:-stride-2,
          weaponMode:'run',scarfWave:phase,scarfLift:5+Math.round(Math.sin(phase*2)),cloakFlutter:-2+Math.round(Math.cos(phase))});
      });

      // 10 Jump, 11 Fall, 12 Crouch, 13..14 Climb
      drawSurvivor(10, { bobY: -2, leanX: 2, backFootX: -5, frontFootX: 5, frontKneeY: 2, scarfLift: -1, cloakFlutter: -1 });
      drawSurvivor(11, { bobY: 0, leanX: 1, backFootX: -4, frontFootX: 4, scarfLift: 6, cloakFlutter: -3 });
      drawSurvivor(12, { crouch: true, leanX: 2, backFootX: -6, frontFootX: 5, lampMode: 'belt', cloakFlutter: -1 });
      drawSurvivor(13, { climbPhase: 0 });
      drawSurvivor(14, { climbPhase: 1 });

      // 15..20 Attack Light (6 frames @ 18 FPS: crouch coil -> horizontal thrust + wind curls -> recovery)
      drawSurvivor(15, { crouch: true, leanX: -2, backFootX: -6, frontFootX: 4, weaponMode: 'light_0', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(16, { leanX: 5, backFootX: -9, frontFootX: 8, weaponMode: 'light_1', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(17, { leanX: 5, backFootX: -8, frontFootX: 8, weaponMode: 'light_2', lampMode: 'belt', scarfLift: 4, cloakFlutter: -3 });
      drawSurvivor(18, { leanX: 3, backFootX: -6, frontFootX: 7, weaponMode: 'light_3', lampMode: 'belt', scarfLift: 2, cloakFlutter: -2 });
      drawSurvivor(19, { leanX: 2, backFootX: -5, frontFootX: 6, weaponMode: 'light_4', lampMode: 'belt', scarfLift: 1, cloakFlutter: -1 });
      drawSurvivor(20, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'light_5', lampMode: 'belt' });

      // 21..27 Attack Heavy (7 frames @ 16 FPS: windup -> hoist -> vertical arc -> ground slam dust -> recovery)
      drawSurvivor(21, { leanX: -2, backFootX: -6, frontFootX: 5, weaponMode: 'heavy_0', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(22, { leanX: -3, backFootX: -6, frontFootX: 5, weaponMode: 'heavy_1', lampMode: 'belt', scarfLift: 3 });
      drawSurvivor(23, { leanX: 3, backFootX: -8, frontFootX: 8, weaponMode: 'heavy_2', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(24, { crouch: true, leanX: 4, backFootX: -9, frontFootX: 8, weaponMode: 'heavy_3', lampMode: 'belt', scarfLift: 4, cloakFlutter: -3 });
      drawSurvivor(25, { crouch: true, leanX: 4, backFootX: -8, frontFootX: 8, weaponMode: 'heavy_4', lampMode: 'belt', scarfLift: 2, cloakFlutter: -2 });
      drawSurvivor(26, { leanX: 2, backFootX: -6, frontFootX: 6, weaponMode: 'heavy_5', lampMode: 'belt', scarfLift: 1 });
      drawSurvivor(27, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'heavy_6', lampMode: 'belt' });

      // 28..29 Roll, 30 Parry, 31 Heal, 32 Hurt
      drawSurvivor(28, { rollPhase: 0 });
      drawSurvivor(29, { rollPhase: 1 });
      drawSurvivor(30, { leanX: 1, backFootX: -6, frontFootX: 6, weaponMode: 'parry', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(31, { backFootX: -4, frontFootX: 4, weaponMode: 'heal', lampMode: 'belt' });
      drawSurvivor(32, { leanX: -3, backFootX: -4, frontFootX: 5, hurt: true, scarfLift: 4 });

      // 33..38 Death (6 frames: collapse -> flat dark ash mound + gleaming planted weapon!)
      drawSurvivor(33, { deathStep: 0 });
      drawSurvivor(34, { deathStep: 1 });
      drawSurvivor(35, { deathStep: 2 });
      drawSurvivor(36, { deathStep: 3 });
      drawSurvivor(37, { deathStep: 4 });
      drawSurvivor(38, { deathStep: 5 });

      // 39..43 Machete Light (5f @ 18 FPS — double curved diagonal crescent slash!)
      drawSurvivor(39, { crouch: true, leanX: -1, backFootX: -5, frontFootX: 4, weaponMode: 'machete_l0', lampMode: 'belt' });
      drawSurvivor(40, { leanX: 4, backFootX: -8, frontFootX: 8, weaponMode: 'machete_l1', lampMode: 'belt', scarfLift: 4, cloakFlutter: -3 });
      drawSurvivor(41, { leanX: 5, backFootX: -7, frontFootX: 8, weaponMode: 'machete_l2', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(42, { leanX: 2, backFootX: -6, frontFootX: 6, weaponMode: 'machete_l3', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(43, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'machete_l4', lampMode: 'belt' });

      // 44..48 Machete Heavy (5f @ 18 FPS — agile leaping spin cleave!)
      drawSurvivor(44, { leanX: -2, backFootX: -6, frontFootX: 4, weaponMode: 'machete_h0', lampMode: 'belt', scarfLift: 3 });
      drawSurvivor(45, { bobY: -2, leanX: 4, backFootX: -7, frontFootX: 7, weaponMode: 'machete_h1', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(46, { leanX: 5, backFootX: -8, frontFootX: 8, weaponMode: 'machete_h2', lampMode: 'belt', scarfLift: 4, cloakFlutter: -3 });
      drawSurvivor(47, { leanX: 2, backFootX: -6, frontFootX: 6, weaponMode: 'machete_h3', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(48, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'machete_h4', lampMode: 'belt' });

      // 49..53 Heavy Pipe Light (5f @ 16 FPS — heavy two-handed blunt swing)
      drawSurvivor(49, { leanX: -2, backFootX: -6, frontFootX: 5, weaponMode: 'pipe_l0', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(50, { leanX: 4, backFootX: -8, frontFootX: 8, weaponMode: 'pipe_l1', lampMode: 'belt', scarfLift: 4, cloakFlutter: -3 });
      drawSurvivor(51, { leanX: 3, backFootX: -7, frontFootX: 7, weaponMode: 'pipe_l2', lampMode: 'belt', scarfLift: 3, cloakFlutter: -2 });
      drawSurvivor(52, { leanX: 2, backFootX: -6, frontFootX: 6, weaponMode: 'pipe_l3', lampMode: 'belt', scarfLift: 1 });
      drawSurvivor(53, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'pipe_l4', lampMode: 'belt' });

      // 54..59 Heavy Pipe Heavy (6f @ 16 FPS — towering overhead heave -> earth-shattering slam)
      drawSurvivor(54, { leanX: -2, backFootX: -6, frontFootX: 5, weaponMode: 'pipe_h0', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(55, { leanX: -3, backFootX: -6, frontFootX: 5, weaponMode: 'pipe_h1', lampMode: 'belt', scarfLift: 3 });
      drawSurvivor(56, { leanX: 3, backFootX: -8, frontFootX: 8, weaponMode: 'pipe_h2', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(57, { crouch: true, leanX: 5, backFootX: -9, frontFootX: 8, weaponMode: 'pipe_h3', lampMode: 'belt', scarfLift: 5, cloakFlutter: -3 });
      drawSurvivor(58, { crouch: true, leanX: 4, backFootX: -8, frontFootX: 8, weaponMode: 'pipe_h4', lampMode: 'belt', scarfLift: 2 });
      drawSurvivor(59, { leanX: 1, backFootX: -5, frontFootX: 5, weaponMode: 'pipe_h5', lampMode: 'belt' });

      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  /**
   * Vaciado Errante (48x48, 12 frames) — Inspirado en Ref 1 & 3:
   * Túnicas/ropas urbanas hechas jirones colgando, espalda encorvada asimétrica,
   * rostro pálido fantasmal con leve brillo vacío, partículas de ceniza flotantes,
   * telegraph altísimo y arco de smear sucio en el ataque.
   */
  private static generateHollowedSheet(scene: Phaser.Scene,kind:string): void {
    const fw = 48;
    const fh = 48;
    const totalFrames = 18;

    this.createCanvas(scene, kind, fw * totalFrames, fh, (pc, tex) => {
      const drawHollowed = (
        idx: number,
        mode: 'trance0' | 'trance1' | 'walk' | 'telegraph0' | 'telegraph1' | 'attack0' | 'attack1' | 'stagger' | 'dead',
        stride = 0
      ): void => {
        const ox = idx * fw;
        const baseY = 46;
        const cx = ox + 22;

        if (mode === 'dead') {
          pc.ellipse(ox + 23, baseY - 3, 13, 3.5, PALETTE.WET_CONCRETE_DARK);
          pc.rect(ox + 14, baseY - 5, 16, 3, PALETTE.BRUTAL_SLATE);
          pc.ellipse(ox + 30, baseY - 4, 3.5, 2.5, PALETTE.ASH_MOTE);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.px(ox + 18, baseY - 8, PALETTE.FOG_VEIL);
          pc.px(ox + 26, baseY - 9, PALETTE.ASH_MOTE);
          return;
        }

        const hunchX = mode === 'stagger' ? -4 : 4+Math.round(stride/3);
        const torsoY = baseY - 25 + (mode==='stagger'||idx===12||idx===14||idx===16?1:idx===13||idx===15||idx===17?-1:0);
        const headX = cx + hunchX;
        const headY = torsoY-(mode==='stagger'?8:5);

        // Spindly asymmetric legs
        pc.line(cx - 2, baseY - 12, cx - 4 - stride, baseY - 1, PALETTE.WET_CONCRETE_DARK, 2);
        pc.line(cx + 2, baseY - 12, cx + 3 + stride, baseY - 1, PALETTE.BRUTAL_SLATE, 2);

        // Hunched tattered urban rags/coat with jagged hanging strips (Ref 1 & 2)
        for (let dy = 0; dy <= 15; dy++) {
          const t = dy / 15;
          const left = Math.round(cx - 5 - t * 2);
          const right = Math.round(cx + 5 + t * 2);
          const y = torsoY + dy;
          if (dy >= 12) {
            for (let x = left; x <= right; x++) {
              if ((x + dy) % 3 === 0) continue; // ragged hanging tatters
              pc.px(x, y, x < cx ? PALETTE.RUST_DEEP : PALETTE.WET_CONCRETE_DARK);
            }
            continue;
          }
          pc.rect(left, y, right - left + 1, 1, PALETTE.WET_CONCRETE_DARK);
          pc.rect(cx - 1, y, Math.max(1, right - cx), 1, PALETTE.BRUTAL_SLATE);
          pc.px(right, y, PALETTE.CONCRETE_MID);
        }

        for (let i=0;i<3;i++){
          pc.line(cx-4,torsoY+3+i*3,cx+2,torsoY+5+i*3,'#775248');
          pc.px(cx-3,torsoY+3+i*3,'#bd8964');
        }
        pc.line(cx-5,torsoY+1,cx-6,torsoY+10,'#738b95');
        // Pale gaunt mask-like skull/head (Ref 1 top row aesthetic!)
        pc.ellipse(headX, headY + 2, 4, 4.2, PALETTE.WET_CONCRETE_DARK);
        pc.ellipse(headX + 1, headY + 2, 3, 3.4, PALETTE.ASH_MOTE);
        pc.rect(headX, headY, 3, 4, PALETTE.BONE_PALE);
        // Dark hollow eyes (slight eerie amber glint on telegraph)
        pc.px(headX + 2, headY + 2, mode.startsWith('telegraph') ? PALETTE.FIRE_GOLD : PALETTE.ABYSS_VOID);

        // Elongated asymmetric arms
        if(kind.startsWith('mini_')){
          pc.line(cx-5,torsoY+2,cx-8,torsoY+11+stride,'#594456',3);
          pc.rect(cx-9,torsoY+11+stride,3,3,'#bfa181');
          pc.applyOutline(ox,0,fw,fh,PALETTE.ABYSS_VOID);
        }else if (mode === 'trance0' || mode === 'trance1') {
          const sway = mode === 'trance1' ? 1 : 0;
          pc.line(cx + 2, torsoY + 2, cx + 5 + sway, baseY - 8, PALETTE.ASH_MOTE, 2);
          pc.line(cx - 1, torsoY + 3, cx + 1 + sway, baseY - 7, PALETTE.CONCRETE_MID, 1);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
        } else if (mode === 'walk') {
          pc.line(cx + 2, torsoY + 2, cx + 11, torsoY + 7 + stride, PALETTE.ASH_MOTE, 2);
          pc.line(cx, torsoY + 4, cx + 8, torsoY + 12 - stride, PALETTE.CONCRETE_MID, 1);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
        } else if (mode === 'telegraph0' || mode === 'telegraph1') {
          // Dramatic overhead claw/pipe hoist for 6" mobile parry telegraph!
          const lift = mode === 'telegraph1' ? -18 : -14;
          pc.line(cx + 1, torsoY + 1, cx + 3, torsoY + lift, PALETTE.BONE_PALE, 2);
          pc.line(cx + 3, torsoY + lift, cx - 3, torsoY + lift - 5, PALETTE.OXIDE_MID, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          if (mode === 'telegraph1') {
            pc.line(cx + 1, torsoY + lift - 2, cx + 5, torsoY + lift - 2, PALETTE.FIRE_GOLD);
            pc.line(cx + 3, torsoY + lift - 4, cx + 3, torsoY + lift, PALETTE.FIRE_GOLD);
            pc.px(cx + 3, torsoY + lift - 2, PALETTE.SPARK_CORE);
          }
        } else if (mode === 'attack0' || mode === 'attack1') {
          const yEnd = mode === 'attack0' ? torsoY + 10 : torsoY + 15;
          pc.line(cx + 2, torsoY + 2, cx + 18, yEnd, PALETTE.BONE_PALE, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          if (mode === 'attack0') {
            // Dirty jagged crescent smear (Ref 4!)
            pc.crescentArc(
              cx + 4,
              torsoY + 2,
              18,
              5,
              -Math.PI * 0.78,
              Math.PI * 0.35,
              PALETTE.BONE_PALE,
              PALETTE.ASH_MOTE,
              PALETTE.FOG_VEIL,
              ox + 1,
              ox + fw - 2
            );
          }
        } else if (mode === 'stagger') {
          pc.line(cx - 2, torsoY + 2, cx - 12, torsoY - 2, PALETTE.ASH_MOTE, 2);
          pc.line(cx + 2, torsoY + 2, cx + 10, torsoY - 4, PALETTE.BONE_PALE, 2);
          pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);
          pc.px(headX + 1, headY - 4, PALETTE.FIRE_GOLD);
          pc.px(headX - 3, headY - 3, PALETTE.LAMP_AMBER);
        }

        revenant(pc,cx,torsoY,headX,headY,idx,kind,mode.startsWith('telegraph'),mode.startsWith('attack'));
        // Detached floating shadow/ash particles (Ref 3 atmospheric horror touch!)
        const pShift = idx % 3;
        pc.px(cx - 9, torsoY + 2 - pShift, PALETTE.ABYSS_VOID);
        pc.px(cx + 9, torsoY - 3 + pShift, PALETTE.FOG_VEIL);
        pc.px(cx - 7, headY - 1 + pShift, PALETTE.ASH_MOTE);
      };

      drawHollowed(0, 'trance0');
      drawHollowed(1, 'trance1');
      drawHollowed(2, 'walk', 3);
      drawHollowed(3, 'walk', 1);
      drawHollowed(4, 'walk', -3);
      drawHollowed(5, 'walk', -1);
      drawHollowed(6, 'telegraph0');
      drawHollowed(7, 'telegraph1');
      drawHollowed(8, 'attack0');
      drawHollowed(9, 'attack1');
      drawHollowed(10, 'stagger');
      drawHollowed(11, 'dead');
      drawHollowed(12,'trance0');drawHollowed(13,'trance1');
      [2,0,-2,0].forEach((stride,i)=>drawHollowed(14+i,'walk',stride));

      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  /**
   * Baba / Caimán Pálido (64x32, 6 frames):
   * Anatomía orgánica sinuosa en S, placas dorsales dentadas pálidas de alto contraste,
   * patas pegadas al tronco, fauces abiertas con dientes claros en lunge y ojos reflectantes.
   */
  private static generateCaimanSheet(scene: Phaser.Scene): void {
    const fw = 64;
    const fh = 32;
    const totalFrames = 6;

    this.createCanvas(scene, TEXTURE_KEYS.CAIMAN_SHEET, fw * totalFrames, fh, (pc, tex) => {
      const drawCaiman = (
        idx: number,
        tailPhase: number,
        jawOpen: boolean,
        ambushGlow: boolean,
        archY = 0
      ): void => {
        const ox = idx * fw;
        const baseY = 18 - archY;

        // Sinuous tapered S-curve tail & torso spine (pixels 5..44)
        for (let sx = 5; sx <= 44; sx++) {
          const norm = (sx - 5) / 39; // 0 = tail tip, 1 = neck
          const wave = Math.sin(norm * Math.PI * 1.8 + tailPhase) * (1 - norm) * 3.4;
          const cy = Math.round(baseY + wave);
          const halfH = Math.max(1, Math.round(1 + Math.sin(norm * Math.PI * 0.85) * 3.5));

          // Belly/flanks
          pc.rect(ox + sx, cy - halfH, 1, halfH * 2 + 1, PALETTE.WATER_MURK);
          // Upper armored flank
          pc.rect(ox + sx, cy - halfH, 1, Math.max(1, halfH), PALETTE.WATER_SURFACE);
          if(sx%4===0)pc.rect(ox+sx,cy-1,2,2,'#295056');
          if(sx%5===1)pc.px(ox+sx,cy+1,'#8db39d');
          // Serrated pale dorsal osteoderm plates (high readability under dark water!)
          if (sx % 3 === 0 && sx >= 9) {
            pc.rect(ox + sx, cy - halfH - 1, 2, 2, PALETTE.WATER_FOAM);
            pc.px(ox + sx, cy - halfH - 1, PALETTE.BONE_PALE);
          } else {
            pc.px(ox + sx, cy - halfH, PALETTE.WATER_FOAM);
          }
        }

        // Tucked webbed legs hugging flanks while swimming
        pc.ellipse(ox + 25, baseY + 4, 3.2, 2, PALETTE.WATER_DEPTH);
        pc.ellipse(ox + 38, baseY + 4, 3.2, 2, PALETTE.WATER_DEPTH);

        // Sculpted snout & jaws facing right
        const headY = baseY;
        if (!jawOpen) {
          pc.ellipse(ox + 49, headY, 8.5, 3.5, PALETTE.WATER_SURFACE);
          pc.rect(ox + 44, headY - 3, 13, 2, PALETTE.WATER_FOAM);
          pc.rect(ox + 44, headY + 1, 13, 2, PALETTE.WATER_MURK);
          // Interlocking pale teeth
          pc.px(ox + 48, headY + 1, PALETTE.BONE_PALE);
          pc.px(ox + 51, headY + 1, PALETTE.BONE_PALE);
          pc.px(ox + 54, headY + 1, PALETTE.BONE_PALE);
        } else {
          // Lunge: upper jaw thrown upward, lower jaw wide open
          pc.line(ox + 43, headY - 2, ox + 58, headY - 9, PALETTE.WATER_SURFACE, 3);
          pc.line(ox + 44, headY - 3, ox + 57, headY - 9, PALETTE.WATER_FOAM, 1);
          pc.line(ox + 43, headY + 2, ox + 57, headY + 6, PALETTE.WATER_MURK, 3);
          pc.line(ox + 44, headY + 2, ox + 56, headY + 5, PALETTE.WATER_SURFACE, 1);
          // Throat & razor teeth
          pc.rect(ox + 43, headY - 2, 6, 4, PALETTE.BLOOD_CLOT);
          pc.px(ox + 48, headY - 4, PALETTE.BONE_PALE);
          pc.px(ox + 52, headY - 6, PALETTE.BONE_PALE);
          pc.px(ox + 55, headY - 7, PALETTE.SPARK_CORE);
          pc.px(ox + 49, headY + 3, PALETTE.BONE_PALE);
          pc.px(ox + 53, headY + 4, PALETTE.BONE_PALE);
        }

        // Reflective pale/amber eye ridge
        pc.rect(ox + 43, headY - 5, 3, 2, PALETTE.WATER_FOAM);
        pc.px(ox + 44, headY - 5, ambushGlow ? PALETTE.FIRE_GOLD : PALETTE.SPARK_CORE);

        pc.applyOutline(ox, 0, fw, fh, PALETTE.WATER_ABYSS);

        // Water spray & warning bubbles outside outline
        if (jawOpen) {
          pc.px(ox + 60, headY - 10, PALETTE.WATER_FOAM);
          pc.px(ox + 59, headY + 7, PALETTE.WATER_FOAM);
          pc.px(ox + 47, headY - 11, PALETTE.BONE_PALE);
        } else if (ambushGlow) {
          pc.rect(ox + 48, headY - 11, 2, 2, PALETTE.WATER_FOAM);
          pc.px(ox + 53, headY - 14, PALETTE.BONE_PALE);
          pc.px(ox + 38, headY - 10, PALETTE.WATER_FOAM);
        }
      };

      drawCaiman(0, 0.0, false, false, 0);
      drawCaiman(1, 2.1, false, false, 0);
      drawCaiman(2, 4.2, false, false, 0);
      drawCaiman(3, 1.2, false, true, 2);
      drawCaiman(4, 3.0, true, true, 4);
      drawCaiman(5, 5.0, true, false, 1);

      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  /**
   * Jefe Final: EL SILBÓN — Rediseño Fiel al Arte Llanero-Gótico del Usuario (96x96, 12 frames).
   * - Silueta extremadamente delgada, alargada y asimétrica (#0B0B0E + contorno frío #5A5E66).
   * - Fase 1 (0..5): encorvado bajo el peso brutal del saco (un brazo agarrando el bulto al hombro;
   *   brazo contrario larguísimo y esquelético cayendo casi hasta la rodilla sosteniendo un cráneo).
   * - Sombrero deformado fusionado con gran cornamenta de venado + fetiches/huesecillos oscilantes;
   *   bajo el ala vacío #0B0B0E con DOS ojos diminutos blanco brillante (#FFFFFF; carmesí #FF4D5A en Fase 3)
   *   y mechones ralos de cabello cayendo por un costado.
   * - Vestimenta llanera decadente: pantalón remangado raído gris ceniza (#8F9399), pantorrillas con
   *   vendas sucias (#C8C2B8) y alpargatas gastadas; saco enorme fundido con la espalda oscura,
   *   rasgado abajo mostrando cráneos y fémures en blanco hueso (#C8C2B8) + polvo fino cayendo.
   * - Fases 2 y 3 (6, 10..11): endereza la columna y estira extremidades hasta el tope del canvas (96 px).
   * - Fase 3 (El Mandador, 10..11): espalda y borde del saco agrietados con surcos diagonales ardientes
   *   (#FF7A2F, #FFB347, #8C1D18) y chispas de ceniza.
   */
  private static generateBossMachinistSheet(scene: Phaser.Scene): void {
    const fw = 96;
    const fh = 96;
    const totalFrames = 25;
    const INK_VOID = '#0B0B0E';
    const COLD_RIM = '#5A5E66';
    const PANT_ASH = '#8F9399';
    const BONE_WHITE = '#C8C2B8';
    const EYE_WHITE = '#FFFFFF';
    const EYE_CRIMSON = '#FF4D5A';
    const WHIP_BRIGHT = '#FFB347';
    const WHIP_EMBER = '#FF7A2F';
    const WHIP_CRIMSON = '#8C1D18';

    this.createCanvas(scene, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, fw * totalFrames, fh, (pc, tex) => {
      const drawSkull = (x: number, y: number, highlight: boolean): void => {
        pc.ellipse(x, y, 4.2, 3.8, highlight ? EYE_WHITE : BONE_WHITE);
        pc.rect(x - 2, y + 2, 5, 2, PANT_ASH);
        pc.px(x - 2, y, INK_VOID);
        pc.px(x + 1, y, INK_VOID);
        pc.px(x, y + 2, INK_VOID);
      };

      const drawSilbon = (
        idx: number,
        opts: {
          bob?: number;
          stride?: number;
          pose?: 'idle' | 'telegraph' | 'attack' | 'phase2' | 'stagger' | 'count' | 'phase3' | 'phase3_attack';
          sway?: number;
          dead?: boolean;
        }
      ): void => {
        const ox = idx * fw;
        const baseY = 94;
        const cx = ox + 48;
        const bob = opts.bob ?? 0;
        const sway = opts.sway ?? 0;

        if (opts.dead) {
          // Drops bone sack, kneels facing valley, empty antlered hat dissolving in white ash
          pc.ellipse(cx - 22, baseY - 7, 13, 7, BONE_WHITE);
          drawSkull(cx - 26, baseY - 9, false);
          drawSkull(cx - 17, baseY - 6, false);
          pc.line(cx - 32, baseY - 3, cx - 10, baseY - 2, BONE_WHITE, 2);
          pc.ellipse(cx + 4, baseY - 14, 9, 13, INK_VOID);
          pc.ellipse(cx + 6, baseY - 29, 4.2, 4.2, INK_VOID);
          pc.line(cx + 3, baseY - 20, cx + 14, baseY - 5, BONE_WHITE, 2);
          pc.rect(cx + 18, baseY - 4, 22, 3, INK_VOID);
          pc.rect(cx + 25, baseY - 10, 8, 6, INK_VOID);
          pc.applyOutline(ox, 0, fw, fh, INK_VOID);
          pc.line(cx + 28, baseY - 12, cx + 31, baseY - 28, EYE_WHITE);
          pc.px(cx + 24, baseY - 16, BONE_WHITE);
          pc.px(cx + 8, baseY - 38, EYE_WHITE);
          return;
        }

        const stride = opts.stride ?? 0;
        const pose = opts.pose ?? 'idle';
        const isPhase2 = pose === 'phase2';
        const isPhase3 = pose === 'phase3' || pose === 'phase3_attack';
        const isCount = pose === 'count';
        const isStretched = isPhase2 || isPhase3;

        // Phase 2 & 3 straighten spine & stretch limbs to top of 96px canvas; Phase 1 hunched under brutal sack weight
        const stretchY = isStretched ? -10 : isCount ? 18 : 0;
        const headTiltX =
          pose === 'telegraph' ? -5 : pose === 'stagger' ? -6 : pose === 'attack' || pose === 'phase3_attack' ? 5 : 0;
        const headY = Math.max(17, baseY - 68 + bob + stretchY + (pose === 'telegraph' ? -2 : 0));
        const headX = cx - (isStretched ? 1 : 6) + headTiltX;
        const torsoY = baseY - 58 + bob + stretchY;

        // 1. Decadent Llanero Legs: rolled-up tattered ash-gray trousers (#8F9399), dirty bandaged calves (#C8C2B8), worn alpargatas
        const drawLlaneroLeg = (hx: number, fx: number): void => {
          const lifted=idx>=14&&idx<=19&&((idx<17)===(hx<cx));
          const rise=lifted?(idx%3===0?5:3):0;
          const ground=baseY-rise;
          const legTop = isCount ? baseY - 20 : baseY - 34 + Math.round(stretchY * 0.45);
          const kx = Math.round((hx + fx) / 2) + (isCount ? 5 : 2)+rise;
          const ky = isCount ? baseY - 10 : baseY - 17 + Math.round(stretchY * 0.25)-rise;
          // Rolled-up tattered ash-gray trouser thigh (#8F9399)
          pc.line(hx, legTop, kx, ky, INK_VOID, 5);
          pc.line(hx + 1, legTop + 3, kx, ky, PANT_ASH, 4);
          pc.px(kx - 2, ky, PANT_ASH); // rolled cuff
          // Thin dirty bandaged calf (#C8C2B8)
          pc.line(kx, ky + 1, fx, ground - 4, BONE_WHITE, 2);
          for (let by = ky + 2; by < ground - 5; by += 3) {
            pc.px(Math.round(kx + ((fx - kx) * (by - ky)) / Math.max(1, ground - 4 - ky)), by, COLD_RIM);
          }
          pc.line(hx-1,legTop+3,kx-1,ky-1,'#505361');
          pc.line(kx-2,ky,kx+2,ky,'#ad927a');
          // Worn pointed alpargata shoe
          pc.rect(fx - 3, ground - 4, 10, 3, BONE_WHITE);
          pc.rect(fx - 2, ground - 2, 8, 1, PANT_ASH);
          pc.rect(fx - 3, ground - 1, 10, 1, INK_VOID);
        };
        drawLlaneroLeg(cx - 5, cx - 10 - stride);
        drawLlaneroLeg(cx + 4, cx + 8 + stride);

        // 2. Enormous Bone-Sack fused with dark hunched back (#0B0B0E), torn at bottom revealing #C8C2B8 skulls & femurs
        const sackX = cx - 17 + (pose === 'attack' || pose === 'phase3_attack' ? 11 : 0);
        const sackY = torsoY + (isCount ? 12 : 20);
        // Dark ink hump fused seamlessly into upper sack
        pc.ellipse(cx - 8, torsoY + 10, 14, 15, INK_VOID);
        pc.ellipse(sackX + 2, sackY - 6, 14, 12, INK_VOID);
        // Torn lower half overflowing with high-contrast pale bone (#C8C2B8) for 6" mobile combat readability
        pc.ellipse(sackX - 1, sackY + 4, 14, 14, BONE_WHITE);
        pc.ellipse(sackX + 2, sackY + 6, 11, 10, PANT_ASH);
        // Stained linen, woven binding and the torn mouth of the sack.
        pc.ellipse(sackX-1,sackY+4,13,13,'#675448');
        pc.ellipse(sackX+2,sackY+6,10,11,'#352e33');
        for(let j=-9;j<9;j+=3){
          pc.line(sackX+j,sackY-4,sackX+j-2,sackY+6,'#877565');
          pc.px(sackX+j,sackY-5,'#d2b992');
        }
        pc.line(sackX-11,sackY-5,sackX+9,sackY-2,'#b08e61');
        pc.line(sackX-10,sackY+7,sackX+8,sackY+12,'#bfa478');
        // High-contrast skulls, ribs & dangling femur
        drawSkull(sackX - 4, sackY + 1, isStretched);
        drawSkull(sackX + 4, sackY + 6, isStretched);
        pc.line(sackX - 8, sackY + 9, sackX - 10, sackY + 23, BONE_WHITE, 2);
        pc.circle(sackX - 10, sackY + 23, 2, EYE_WHITE);
        pc.line(sackX + 1, sackY + 11, sackX + 5, sackY + 21, BONE_WHITE, 1);
        // Fine bone dust falling from sack
        pc.px(sackX - 5, sackY + 24 + (idx % 3), BONE_WHITE);
        pc.px(sackX + 3, sackY + 25 - (idx % 2), PANT_ASH);

        // 3. Extremely thin, gaunt ink-black torso (#0B0B0E) with subtle cold rim (#5A5E66)
        pc.ellipse(cx, torsoY + 15, 7, isStretched ? 21 : 16, INK_VOID);
        pc.line(cx + 6, torsoY + 4, cx + 5, torsoY + (isStretched ? 32 : 25), COLD_RIM);

        for(let j=0;j<5;j++){
          pc.line(cx-3,torsoY+9+j*3,cx+3,torsoY+11+j*3,'#333544');
          pc.px(cx+3,torsoY+11+j*3,'#8c7662');
        }
        pc.line(cx-9,torsoY+2,cx+3,torsoY+18,'#78523b',2);
        // Rear arm gripping the sack strap over his shoulder (exact illustration pose!)
        pc.line(cx - 2, torsoY + 7, cx - 10, torsoY + 21, INK_VOID, 2);
        pc.line(cx - 10, torsoY + 21, cx - 7, torsoY + 7, INK_VOID, 2);
        pc.px(cx - 7, torsoY + 6, COLD_RIM); // hand gripping sack strap

        // Phase 3 (El Mandador): cracked back & sack rim burning with diagonal whip furrows
        if (isPhase3) {
          pc.line(cx - 12, torsoY + 3, cx + 4, torsoY + 15, WHIP_CRIMSON, 4);
          pc.line(cx - 11, torsoY + 4, cx + 3, torsoY + 14, WHIP_EMBER, 2);
          pc.line(cx - 10, torsoY + 5, cx + 2, torsoY + 13, WHIP_BRIGHT, 1);

          pc.line(cx - 13, torsoY + 12, cx + 3, torsoY + 24, WHIP_CRIMSON, 4);
          pc.line(cx - 12, torsoY + 13, cx + 2, torsoY + 23, WHIP_EMBER, 2);
          pc.line(cx - 11, torsoY + 14, cx + 1, torsoY + 22, WHIP_BRIGHT, 1);
        }

        // 4. Head: coal-black void (#0B0B0E) + TWO tiny bright eyes (#FFFFFF -> #FF4D5A in Phase 3) + sparse hair strands
        pc.ellipse(headX, headY + 4, 4.8, 4.8, INK_VOID);
        // Sparse ragged hair strands falling down one side of the face
        pc.line(headX - 4, headY + 3, headX - 11, headY + 14, INK_VOID, 1);
        pc.line(headX - 3, headY + 5, headX - 8, headY + 16, COLD_RIM, 1);
        pc.line(headX - 1, headY + 6, headX - 5, headY + 15, INK_VOID, 1);
        // TWO tiny piercing pinpoint eyes!
        const eyeCol = isPhase3 ? EYE_CRIMSON : EYE_WHITE;
        pc.px(headX + 1, headY + 4, eyeCol);
        pc.px(headX + 4, headY + 4, eyeCol);

        // Deformed wide-brimmed hat fused with large branching deer antlers
        pc.rect(headX - 18, headY - 1, 36, 3, INK_VOID);
        pc.rect(headX - 15, headY - 2, 30, 1, COLD_RIM);
        pc.rect(headX - 5, headY - 10, 10, 9, INK_VOID);
        pc.rect(headX - 4, headY - 9, 8, 1, COLD_RIM);

        pc.rect(headX-5,headY-4,10,2,'#733327');
        pc.line(headX-14,headY-2,headX-3,headY-2,'#ac805b');
        const aTopY = Math.max(8, headY - 6);
        // Left branching antler
        pc.line(headX - 3, aTopY, headX - 24, Math.max(2, aTopY - 13), INK_VOID, 2);
        pc.line(headX - 24, Math.max(2, aTopY - 13), headX - 31, Math.max(1, aTopY - 19), INK_VOID, 1);
        pc.line(headX - 11, aTopY - 5, headX - 13, Math.max(1, aTopY - 14), INK_VOID, 1);
        pc.line(headX - 18, aTopY - 9, headX - 17, Math.max(1, aTopY - 16), INK_VOID, 1);
        // Right branching antler
        pc.line(headX + 3, aTopY, headX + 24, Math.max(2, aTopY - 13), INK_VOID, 2);
        pc.line(headX + 24, Math.max(2, aTopY - 13), headX + 31, Math.max(1, aTopY - 19), INK_VOID, 1);
        pc.line(headX + 11, aTopY - 5, headX + 13, Math.max(1, aTopY - 14), INK_VOID, 1);
        pc.line(headX + 18, aTopY - 9, headX + 17, Math.max(1, aTopY - 16), INK_VOID, 1);

        // Tiny swaying fetishes / bone charms dangling from antlers
        pc.line(headX - 24, Math.max(3, aTopY - 12), headX - 25 + sway, aTopY + 1, COLD_RIM, 1);
        pc.rect(headX - 26 + sway, aTopY, 2, 4, BONE_WHITE);
        pc.line(headX + 24, Math.max(3, aTopY - 12), headX + 25 + sway, aTopY + 1, COLD_RIM, 1);
        pc.rect(headX + 23 + sway, aTopY - 1, 4, 6, INK_VOID);
        pc.px(headX + 24 + sway, aTopY, BONE_WHITE);

        silbon(pc,cx,torsoY,headX,headY,sackX,sackY,sway,isPhase3);
        // 5. Disproportionately Long Skeletal Opposite Arm clutching a Skull almost to the knee!
        if (isCount) {
          pc.line(cx + 3, torsoY + 12, cx + 16, baseY - 12, INK_VOID, 2);
          pc.line(cx - 2, torsoY + 12, cx + 10, baseY - 10, COLD_RIM, 2);
          drawSkull(cx + 19, baseY - 5, true);
          pc.line(cx + 8, baseY - 3, cx + 26, baseY - 2, BONE_WHITE, 2);
          pc.px(cx + 15, baseY - 9, EYE_WHITE);
        } else if (pose === 'attack' || pose === 'phase3_attack') {
          const high=idx===23||idx===24;
          const wristX=cx+(high?32:40), wristY=torsoY+(high?0:22);
          pc.line(cx + 4, torsoY + 12, wristX, wristY, INK_VOID, 3);
          pc.line(cx + 4, torsoY + 11, wristX, wristY-1, '#977052');
          drawSkull(wristX,wristY,true);
          pc.applyOutline(ox, 0, fw, fh, COLD_RIM);
          pc.crescentArc(
            cx + 8,
            torsoY + 14,
            39,
            11,
            -Math.PI * 0.74,
            Math.PI * 0.28,
            isPhase3 ? WHIP_BRIGHT : EYE_WHITE,
            isPhase3 ? WHIP_EMBER : BONE_WHITE,
            isPhase3 ? WHIP_CRIMSON : PANT_ASH,
            ox + 1,
            ox + fw - 2
          );
          return;
        } else if (pose === 'telegraph') {
          pc.line(cx + 2, torsoY + 10, cx - 14, torsoY - 8, INK_VOID, 2);
          drawSkull(cx - 16, torsoY - 10, true);
          pc.applyOutline(ox, 0, fw, fh, COLD_RIM);
          pc.crescentArc(headX + 7, headY + 5, 11, 2, -Math.PI * 0.35, Math.PI * 0.35, EYE_WHITE, BONE_WHITE, COLD_RIM, ox + 1, ox + fw - 2);
          pc.crescentArc(headX + 11, headY + 5, 17, 1, -Math.PI * 0.3, Math.PI * 0.3, BONE_WHITE, PANT_ASH, COLD_RIM, ox + 1, ox + fw - 2);
          return;
        } else {
          // Disproportionately long skeletal arm dropping almost to knee height holding a pale skull!
          const elbowX = cx + 17+sway;
          const elbowY = torsoY + 24;
          const handX = cx + 21 + sway;
          const handY = Math.min(baseY - 18, torsoY + (isStretched ? 46 : 38)+sway);
          pc.line(cx + 3, torsoY + 18, elbowX, elbowY, INK_VOID, 2);
          pc.line(elbowX, elbowY, handX, handY, INK_VOID, 2);
          drawSkull(handX, handY + 4, isStretched);
        }

        // Subtle cold #5A5E66 rim outline around silhouette so pitch-black figure pops against dark Caracas backgrounds!
        pc.applyOutline(ox, 0, fw, fh, COLD_RIM);

        if (isPhase2) {
          pc.px(cx - 26, torsoY + 10, EYE_WHITE);
          pc.px(cx + 25, torsoY + 8, BONE_WHITE);
          pc.px(cx + 20, headY + 4, EYE_WHITE);
        } else if (isPhase3) {
          pc.rect(cx - 24, torsoY + 6, 2, 2, WHIP_BRIGHT);
          pc.px(cx + 22, torsoY + 4, WHIP_EMBER);
          pc.px(cx - 16, torsoY + 24, WHIP_CRIMSON);
          pc.px(cx + 26, torsoY + 18, WHIP_BRIGHT);
        }
      };

      drawSilbon(0, { bob: 0, sway: 0, pose: 'idle' });
      drawSilbon(1, { bob: 1, sway: 1, pose: 'idle' });
      drawSilbon(2, { bob: 0, stride: 6, sway: -1, pose: 'idle' });
      drawSilbon(3, { bob: -1, stride: -6, sway: 1, pose: 'idle' });
      drawSilbon(4, { bob: -1, sway: -2, pose: 'telegraph' });
      drawSilbon(5, { bob: 1, stride: 5, sway: 2, pose: 'attack' });
      drawSilbon(6, { bob: -1, sway: 1, pose: 'phase2' });
      drawSilbon(7, { bob: 1, sway: -2, pose: 'stagger' });
      drawSilbon(8, { dead: true });
      drawSilbon(9, { bob: 0, sway: 0, pose: 'count' });
      drawSilbon(10, { bob: 0, sway: 1, pose: 'phase3' });
      drawSilbon(11, { bob: 1, stride: 6, sway: 2, pose: 'phase3_attack' });
      drawSilbon(12,{bob:2,sway:2});drawSilbon(13,{bob:-1,sway:-2});
      [4,0,-4,-4,0,4].forEach((stride,i)=>drawSilbon(14+i,{stride,bob:i%3===1?-2:0,sway:Math.round(stride/2)}));
      drawSilbon(21,{bob:1,sway:2,pose:'telegraph'});
      drawSilbon(22,{bob:2,sway:-2,pose:'count'});
      drawSilbon(23,{bob:-2,sway:2,pose:'attack'});
      drawSilbon(24,{bob:-1,sway:-2,pose:'phase3_attack'});
      drawSilbon(20,{bob:-2,sway:-2,pose:'phase3'});

      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  /**
   * El Tureco (48x32, 4 frames) — Perro espectral de ceniza oscura para Fase 3 de El Silbón.
   * Silueta corriendo a ras de suelo con costillas pálidas tenues y ojos/estela de brasa (#FF7A2F / #FFB347).
   */
  private static generateTurecoHoundSheet(scene: Phaser.Scene): void {
    const fw = 48;
    const fh = 32;
    const totalFrames = 4;
    const EMBER_EYE = '#FFB347';
    const EMBER_TRAIL = '#FF7A2F';

    this.createCanvas(scene, TEXTURE_KEYS.TURECO_HOUND_SHEET, fw * totalFrames, fh, (pc, tex) => {
      for (let f = 0; f < totalFrames; f++) {
        const ox = f * fw;
        const baseY = 30;
        const bob = f % 2 === 0 ? 0 : -2;
        const stride = f === 0 ? 6 : f === 1 ? 2 : f === 2 ? -6 : -2;

        // Spectral dark ash trailing tail
        pc.clothTail(ox + 14, baseY - 12 + bob, ox + 3, baseY - 14 + bob, 2, f * 1.5, 2.5, PALETTE.TUNNEL_SHADOW, PALETTE.WET_CONCRETE_DARK);
        // Gaunt running hound body
        pc.ellipse(ox + 24, baseY - 12 + bob, 11, 5, PALETTE.TUNNEL_SHADOW);
        pc.ellipse(ox + 27, baseY - 13 + bob, 7, 4, PALETTE.WET_CONCRETE_DARK);
        // Faint pale spectral ribs along flank
        pc.line(ox + 20, baseY - 14 + bob, ox + 20, baseY - 9 + bob, PALETTE.ASH_MOTE);
        pc.line(ox + 23, baseY - 14 + bob, ox + 23, baseY - 9 + bob, PALETTE.BONE_PALE);
        pc.line(ox + 26, baseY - 14 + bob, ox + 26, baseY - 9 + bob, PALETTE.ASH_MOTE);

        pc.line(ox+16,baseY-15+bob,ox+30,baseY-17+bob,'#7b7690');
        pc.line(ox+18,baseY-11+bob,ox+19+stride,baseY-3,'#564359',2);
        pc.line(ox+28,baseY-10+bob,ox+26-stride,baseY-4,'#77515c',2);
        // Agile running legs
        pc.line(ox + 16, baseY - 9 + bob, ox + 14 - stride, baseY - 1, PALETTE.TUNNEL_SHADOW, 2);
        pc.line(ox + 31, baseY - 9 + bob, ox + 33 + stride, baseY - 1, PALETTE.WET_CONCRETE_DARK, 2);

        // Snarling hound head & pointed ears
        pc.ellipse(ox + 37, baseY - 16 + bob, 5.5, 3.8, PALETTE.TUNNEL_SHADOW);
        pc.line(ox + 34, baseY - 19 + bob, ox + 32, baseY - 24 + bob, PALETTE.TUNNEL_SHADOW, 2);
        pc.line(ox + 37, baseY - 19 + bob, ox + 36, baseY - 23 + bob, PALETTE.WET_CONCRETE_DARK, 2);
        // Glowing ember eye & fangs
        pc.px(ox + 39, baseY - 17 + bob, EMBER_EYE);
        pc.px(ox + 41, baseY - 14 + bob, PALETTE.BONE_PALE);

        pc.applyOutline(ox, 0, fw, fh, PALETTE.ABYSS_VOID);

        // Ember ash trail pixels behind hound
        pc.px(ox + 6 + (f % 3), baseY - 16 + bob, EMBER_TRAIL);
        pc.px(ox + 10, baseY - 10 + bob, EMBER_EYE);
      }
      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  /**
   * Barril de Brasa (32x48, 5 frames):
   * Volumen de llama mejorado: núcleo blanco-ámbar, lenguas naranjas asimétricas,
   * humo sutil ascendente y reflejo cálido sobre el borde abollado del bidón.
   */
  private static generateBarrelSheet(scene: Phaser.Scene): void {
    const fw = 32;
    const fh = 48;
    const totalFrames = 5;

    this.createCanvas(scene, TEXTURE_KEYS.BARREL_SHEET, fw * totalFrames, fh, (pc, tex) => {
      for (let f = 0; f < totalFrames; f++) {
        const ox = f * fw;
        const lit = f > 0;
        const bx = ox + 8;
        const by = 24;

        // Ash mound & rubble base
        pc.rect(ox + 4, 44, 24, 3, PALETTE.ABYSS_VOID);
        pc.rect(ox + 6, 43, 20, 2, PALETTE.WET_CONCRETE_DARK);
        pc.px(ox + 9, 43, PALETTE.ASH_MOTE);
        pc.px(ox + 22, 44, PALETTE.CONCRETE_MID);

        // Oil drum body (16x22) with warm top rim reflection when lit
        pc.rect(bx - 1, by - 1, 18, 24, PALETTE.ABYSS_VOID);
        pc.rect(bx, by, 16, 22, PALETTE.RUST_DEEP);
        pc.rect(bx + 1, by + 1, 12, 20, PALETTE.OXIDE_MID);
        pc.rect(bx + 2, by + 1, 5, 20, lit ? PALETTE.TERRACOTTA_DULL : PALETTE.BRICK_SHADOW);

        // Drum horizontal ribs
        pc.rect(bx, by + 6, 16, 2, PALETTE.ABYSS_VOID);
        pc.rect(bx + 1, by + 6, 14, 1, lit ? PALETTE.LAMP_AMBER : PALETTE.CONCRETE_MID);
        pc.rect(bx, by + 14, 16, 2, PALETTE.ABYSS_VOID);
        pc.rect(bx + 1, by + 14, 14, 1, lit ? PALETTE.EMBER_GLOW : PALETTE.BRUTAL_SLATE);

        // Top rim
        pc.rect(bx, by, 16, 2, lit ? PALETTE.FIRE_GOLD : PALETTE.CONCRETE_MID);
        if (lit) {
          pc.rect(bx + 2, by, 12, 1, PALETTE.SPARK_CORE);
        }

        if (!lit) {
          pc.rect(bx + 2, by - 1, 12, 2, PALETTE.ASH_MOTE);
          pc.px(ox + 15, by - 5, PALETTE.FOG_VEIL);
          pc.px(ox + 16, by - 9, PALETTE.CALIMA_MID);
        } else {
          // Glowing rusted side slits
          pc.rect(bx + 4, by + 9, 3, 3, PALETTE.FIRE_GOLD);
          pc.px(bx + 5, by + 10, PALETTE.SPARK_CORE);
          pc.rect(bx + 10, by + 10, 2, 2, PALETTE.LAMP_AMBER);
          pc.px(bx + 4, by + 17, PALETTE.FIRE_DEEP);

          // Volumetric 4-frame organic licking flames + wispy smoke above
          const phase = f - 1;
          const sway = phase === 1 ? 2 : phase === 3 ? -2 : 0;
          const tipH = phase % 2 === 0 ? 19 : 16;

          // Subtle smoke wisps above flame
          pc.px(bx + 7 - sway, by - tipH - 3, PALETTE.FOG_VEIL);
          pc.px(bx + 9 + sway, by - tipH - 5, PALETTE.CALIMA_MID);

          // Outer deep orange tongues
          pc.ellipse(bx + 8, by - 4, 7, 5, PALETTE.FIRE_DEEP);
          pc.ellipse(bx + 8 + Math.round(sway * 0.5), by - 10, 5, 6, PALETTE.FIRE_DEEP);
          pc.line(bx + 7 + sway, by - 12, bx + 8 + sway, by - tipH, PALETTE.FIRE_DEEP, 3);
          pc.line(bx + 4, by - 8, bx + 2 + Math.min(0, sway), by - 14, PALETTE.FIRE_DEEP, 2);
          pc.line(bx + 12, by - 8, bx + 14 + Math.max(0, sway), by - 13, PALETTE.FIRE_DEEP, 2);

          // Mid amber flame body
          pc.ellipse(bx + 8, by - 4, 5.5, 4, PALETTE.LAMP_AMBER);
          pc.ellipse(bx + 8 + Math.round(sway * 0.5), by - 9, 3.5, 4.5, PALETTE.LAMP_AMBER);
          pc.line(bx + 8 + sway, by - 10, bx + 8 + sway, by - tipH + 3, PALETTE.LAMP_AMBER, 2);

          // Gold heart & incandescent white-amber core
          pc.ellipse(bx + 8, by - 3, 4, 3, PALETTE.FIRE_GOLD);
          pc.rect(bx + 6, by - 3, 4, 3, PALETTE.SPARK_CORE);

          // Rising glowing embers
          pc.px(bx + 3 + ((phase * 3) % 9), by - 19 - (phase % 3), PALETTE.FIRE_GOLD);
          pc.px(bx + 12 - ((phase * 2) % 7), by - 15 - ((phase + 1) % 4), PALETTE.SPARK_CORE);
        }
      }

      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  private static generateParryFlashSheet(scene: Phaser.Scene): void {
    const fw = 32;
    const fh = 32;
    const totalFrames = 4;

    this.createCanvas(scene, TEXTURE_KEYS.PARRY_FLASH_SHEET, fw * totalFrames, fh, (pc, tex) => {
      for (let f = 0; f < totalFrames; f++) {
        const cx = f * fw + 16;
        const cy = 16;
        if (f === 0) {
          pc.circle(cx, cy, 5, PALETTE.FIRE_GOLD);
          pc.circle(cx, cy, 3, PALETTE.SPARK_CORE);
          pc.line(cx - 12, cy, cx + 12, cy, PALETTE.SPARK_CORE);
          pc.line(cx, cy - 12, cx, cy + 12, PALETTE.SPARK_CORE);
        } else if (f === 1) {
          pc.circle(cx, cy, 8, PALETTE.LAMP_AMBER);
          pc.circle(cx, cy, 6, PALETTE.FIRE_GOLD);
          pc.circle(cx, cy, 4, PALETTE.SPARK_CORE);
          pc.line(cx - 15, cy, cx + 15, cy, PALETTE.SPARK_CORE, 2);
          pc.line(cx, cy - 15, cx, cy + 15, PALETTE.SPARK_CORE, 2);
          pc.line(cx - 10, cy - 10, cx + 10, cy + 10, PALETTE.FIRE_GOLD);
          pc.line(cx - 10, cy + 10, cx + 10, cy - 10, PALETTE.FIRE_GOLD);
        } else if (f === 2) {
          for (let a = 0; a < 16; a++) {
            const rad = (a / 16) * Math.PI * 2;
            pc.px(cx + Math.round(Math.cos(rad) * 11), cy + Math.round(Math.sin(rad) * 11), PALETTE.FIRE_GOLD);
          }
          pc.line(cx - 13, cy, cx - 6, cy, PALETTE.SPARK_CORE);
          pc.line(cx + 6, cy, cx + 13, cy, PALETTE.SPARK_CORE);
          pc.line(cx, cy - 13, cx, cy - 6, PALETTE.SPARK_CORE);
          pc.line(cx, cy + 6, cx, cy + 13, PALETTE.SPARK_CORE);
        } else {
          pc.px(cx - 12, cy - 9, PALETTE.LAMP_AMBER);
          pc.px(cx + 12, cy - 7, PALETTE.FIRE_GOLD);
          pc.px(cx - 10, cy + 11, PALETTE.FIRE_GOLD);
          pc.px(cx + 11, cy + 10, PALETTE.LAMP_AMBER);
        }
      }
      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  private static generateMaranaSheet(scene: Phaser.Scene): void {
    const fw = 48;
    const fh = 32;
    const totalFrames = 10;
    const CRIMSON_BRIGHT = '#FF384C';
    const CRIMSON_MID = '#C42430';
    const DARK_INK = '#08090C';
    const DARK_BODY = '#14171D';

    this.createCanvas(scene, TEXTURE_KEYS.MARANA_SHEET, fw * totalFrames, fh, (pc, tex) => {
      for (let f = 0; f < totalFrames; f++) {
        const ox = f * fw;
        const cx = ox + 24;
        const isTelegraph = f === 2 || f === 3;
        const isLunge = f === 4;
        const isDead = f === 5;
        const bob = f>=6 ? (f%2===0?1:-1) : f === 1 ? -1 : isTelegraph ? 2 : isLunge ? -1 : 0;
        const lungeX = isLunge ? 3 : isTelegraph ? -3 : 0;

        if (isDead) {
          pc.ellipse(cx, 28, 14, 3, DARK_INK);
          pc.ellipse(cx, 27, 10, 2, DARK_BODY);
          pc.px(cx - 5, 27, CRIMSON_MID);
          pc.px(cx + 3, 28, CRIMSON_MID);
          continue;
        }

        // Arachnid legs (4 pairs of shadow-cable legs)
        const step = [0,2,0,1,0,0,-2,-1,3,1][f]!;
        const legBaseY = 17 + bob;
        pc.line(cx - 8 + lungeX, legBaseY, cx - 16 + lungeX, 21 + bob, DARK_INK, 2);
        pc.line(cx - 16 + lungeX, 21 + bob, cx - 18 + lungeX + step, 30, DARK_INK, 2);
        pc.line(cx - 4 + lungeX, legBaseY + 2, cx - 9 + lungeX, 24, DARK_INK, 2);
        pc.line(cx - 9 + lungeX, 24, cx - 7 + lungeX - step, 30, DARK_INK, 2);
        pc.line(cx + 4 + lungeX, legBaseY + 2, cx + 10 + lungeX, 23, DARK_INK, 2);
        pc.line(cx + 10 + lungeX, 23, cx + 12 + lungeX + step, 30, DARK_INK, 2);
        pc.line(cx + 9 + lungeX, legBaseY, cx + 16 + lungeX, 20 + bob, DARK_INK, 2);
        pc.line(cx + 16 + lungeX, 20 + bob, cx + 19 + lungeX - step, 30, DARK_INK, 2);

        // Tangled subterranean cable-shadow carapace
        pc.ellipse(cx + lungeX, 16 + bob, 11, 7, DARK_INK);
        pc.ellipse(cx - 2 + lungeX, 14 + bob, 7, 5, DARK_BODY);
        pc.circle(cx - 7 + lungeX, 13 + bob, 4, DARK_INK);
        pc.circle(cx + 7 + lungeX, 12 + bob, 4, DARK_INK);
        pc.circle(cx + 1 + lungeX, 10 + bob, 4, DARK_INK);

        for(let j=-2;j<=2;j++){
          const xx=cx+lungeX+j*4,yy=12+bob+Math.abs(j)*2;
          pc.line(xx-2,yy+1,xx,yy-3,'#666583');
          pc.line(xx,yy-3,xx+2,yy-1,'#ba5262');
          pc.rect(xx-1,yy,3,3,'#30273f');
          pc.px(xx,yy,'#ff854d');
          pc.line(xx,yy+3,xx+2,yy+6,'#994352');
        }
        // Glowing crimson cable loops & eyes (intensify during 0.4s telegraph)
        const eyeCol = isTelegraph || isLunge ? CRIMSON_BRIGHT : CRIMSON_MID;
        pc.line(cx - 12 + lungeX, 13 + bob, cx - 9 + lungeX, 10 + bob, eyeCol, 1);
        pc.line(cx + 11 + lungeX, 15 + bob, cx + 13 + lungeX, 22 + bob, eyeCol, 1);
        pc.px(cx - 1 + lungeX, 10 + bob, eyeCol);
        pc.px(cx + 2 + lungeX, 9 + bob, eyeCol);
        pc.px(cx + 7 + lungeX, 12 + bob, eyeCol);
        pc.px(cx + 9 + lungeX, 13 + bob, eyeCol);
        pc.px(cx - 6 + lungeX, 14 + bob, eyeCol);
        pc.px(cx - 4 + lungeX, 18 + bob, eyeCol);

        if (isTelegraph) {
          pc.px(cx + 8 + lungeX, 11 + bob, '#FFE2E5');
          pc.px(cx + 1 + lungeX, 9 + bob, '#FFE2E5');
          pc.line(cx - 13 + lungeX, 15 + bob, cx - 10 + lungeX, 11 + bob, CRIMSON_BRIGHT, 1);
        }
        if (isLunge) {
          pc.line(cx + 14 + lungeX, 14 + bob, cx + 21 + lungeX, 17 + bob, CRIMSON_BRIGHT, 2);
          pc.px(cx + 20 + lungeX, 16 + bob, '#FFE2E5');
        }
      }
      this.registerGridFrames(tex, fw, fh, totalFrames);
    });
  }

  private static generateAnimaBrasaSheet(scene: Phaser.Scene): void {
    const fw = 32;
    const fh = 40;
    const totalFrames = 10;
    const HORN_DARK = '#0B1021';
    const BODY_PURPLE = '#24112B';
    const BODY_CRIMSON = '#6B1330';
    const FIRE_BRIGHT = '#FF1E42';
    const FIRE_CORE = '#FF7A8A';

    this.createCanvas(scene, TEXTURE_KEYS.ANIMA_BRASA_SHEET, fw * totalFrames, fh, (pc, tex) => {
      for (let f = 0; f < totalFrames; f++) {
        const ox = f * fw;
        const cx = ox + 16;
        const isCharge = f === 2 || f === 3;
        const isCast = f === 4;
        const isDead = f === 5;
        const bob = f>=6 ? [-1,-1,0,1][f-6]! : f === 1 ? -2 : isCharge ? -1 : 0;

        if (isDead) {
          pc.ellipse(cx, 34, 8, 2, BODY_PURPLE);
          pc.px(cx - 2, 33, FIRE_BRIGHT);
          pc.px(cx + 3, 34, FIRE_BRIGHT);
          continue;
        }

        // Curved dark horns (Image 3 silhouette)
        pc.line(cx - 4, 8 + bob, cx - 6, 4 + bob, HORN_DARK, 2);
        pc.px(cx - 5, 2 + bob, HORN_DARK);
        pc.line(cx + 4, 8 + bob, cx + 6, 4 + bob, HORN_DARK, 2);
        pc.px(cx + 5, 2 + bob, HORN_DARK);

        // Dark charcoal-purple floating mantle & head
        pc.rect(cx - 5, 8 + bob, 10, 9, HORN_DARK);
        pc.rect(cx - 4, 9 + bob, 8, 8, BODY_PURPLE);
        pc.ellipse(cx, 22 + bob, 9, 7, BODY_PURPLE);
        pc.ellipse(cx, 23 + bob, 7, 5, BODY_CRIMSON);

        // Faint crimson eyes
        pc.px(cx - 2, 13 + bob, isCharge ? FIRE_CORE : FIRE_BRIGHT);
        pc.px(cx + 3, 13 + bob, isCharge ? FIRE_CORE : FIRE_BRIGHT);

        // Dripping bright crimson fire along bottom tattered hem
        const dripShift = f>=6 ? [1,0,-1,1][f-6]! : f % 2;
        pc.rect(cx - 9, 25 + bob, 3, 5 + dripShift, FIRE_BRIGHT);
        pc.rect(cx - 5, 27 + bob, 2, 7 - dripShift, FIRE_BRIGHT);
        pc.rect(cx - 1, 28 + bob, 3, 8 + dripShift, FIRE_BRIGHT);
        pc.rect(cx + 4, 26 + bob, 3, 6 - dripShift, FIRE_BRIGHT);
        pc.rect(cx + 7, 24 + bob, 2, 5 + dripShift, FIRE_BRIGHT);
        pc.px(cx, 35 + bob, FIRE_CORE);
        pc.px(cx - 4, 32 + bob, FIRE_CORE);

        for(let side of [-1,1]){
          pc.line(cx+side*4,9+bob,cx+side*9,4+bob,'#a55dbb');
          pc.line(cx+side*9,4+bob,cx+side*9,2+bob,'#ffeead');
          pc.line(cx+side*3,16+bob,cx+side*10,21+bob,'#bb5595',2);
          pc.line(cx+side*10,21+bob,cx+side*8,26+bob,'#ffc68e');
          pc.line(cx+side*3,17+bob,cx,21+bob,'#ffbd83');
          pc.px(cx+side*2,13+bob,'#fff5ad');
        }
        pc.circle(cx,22+bob,3,'#eb4164');pc.circle(cx,22+bob,1,'#ffefb5');
        for(let i=0;i<4;i++){
          const a=cx-8+i*5;
          pc.line(a,26+bob,a+dripShift,29+bob+((i+f)%4),'#ff924a');
        }
        // Charging / casting crimson orb in front
        if (isCharge) {
          const r = f === 3 ? 4 : 2;
          pc.circle(cx + 10, 18 + bob, r, FIRE_BRIGHT);
          pc.circle(cx + 10, 18 + bob, Math.max(1, r - 2), '#FFF0F3');
        } else if (isCast) {
          pc.circle(cx + 12, 18 + bob, 3, FIRE_CORE);
          pc.line(cx + 6, 18 + bob, cx + 14, 18 + bob, FIRE_BRIGHT, 2);
        }
      }
      this.registerGridFrames(tex, fw, fh, totalFrames);
    });

    // 12x12 Crimson Orb Projectile (parryable!)
    this.createCanvas(scene, TEXTURE_KEYS.PROJECTILE_CRIMSON_ORB, 12, 12, (pc) => {
      pc.circle(6, 6, 5, '#8C1226');
      pc.circle(6, 6, 3, FIRE_BRIGHT);
      pc.circle(6, 6, 1, '#FFF2F4');
    });
  }

  private static generateTiles(scene: Phaser.Scene): void {
    // 1. Poured Brutalist Concrete Top (worn geometric platform tiles + creeping tropical vines, ZERO brands)
    this.createCanvas(scene, TEXTURE_KEYS.TILE_CONCRETE_TOP, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.WET_CONCRETE_DARK);
      pc.ditherRect(0, 4, 16, 12, PALETTE.WET_CONCRETE_DARK, PALETTE.BRUTAL_SLATE, 0.35);
      // Worn geometric station platform curb + blue-grey walkable rim for 6" mobile readability
      pc.rect(0, 0, 16, 1, '#8ba4b0');
      pc.rect(0, 1, 16, 1, PALETTE.CONCRETE_EDGE);
      pc.rect(0, 2, 16, 1, PALETTE.CONCRETE_MID);
      pc.px(7, 0, PALETTE.ABYSS_VOID); // worn slab joint
      pc.px(7, 1, PALETTE.TUNNEL_SHADOW);
      pc.px(3, 0, PALETTE.PALE_PLASTER);
      pc.px(12, 0, PALETTE.PALE_PLASTER);
      // Brutalist horizontal formwork line & recessed tie-rod holes
      pc.rect(0, 9, 16, 1, PALETTE.TUNNEL_SHADOW);
      pc.rect(3, 5, 2, 2, PALETTE.ABYSS_VOID);
      pc.rect(11, 5, 2, 2, PALETTE.ABYSS_VOID);
      // Vertical damp water streaks dripping from tie-rod holes
      pc.line(3, 7, 3, 14, PALETTE.TUNNEL_SHADOW);
      pc.line(11, 7, 11, 15, PALETTE.TUNNEL_SHADOW);
      // Creeping tropical roots & vines draping over broken concrete edge
      pc.rect(0, 2, 4, 2, PALETTE.MOSS_SHADOW);
      pc.line(1, 2, 2, 8, PALETTE.LICHEN_DARK);
      pc.px(1, 3, PALETTE.TROPIC_DAMP);
      pc.px(2, 6, PALETTE.MOSS_HIGHLIGHT);
      pc.line(13, 2, 15, 7, PALETTE.LICHEN_DARK);
      pc.px(14, 4, PALETTE.TROPIC_DAMP);
    });

    // Poured Brutalist Concrete Wall Panel (formwork seams, tie-rod holes, vertical moisture streaks — NO repetitive bricks!)
    this.createCanvas(scene, TEXTURE_KEYS.TILE_CONCRETE_BODY, 16, 16, (pc) => {
      pc.ditherRect(0, 0, 16, 16, PALETTE.WET_CONCRETE_DARK, PALETTE.TUNNEL_SHADOW, 0.42);
      // Poured formwork panel seams (subtle vertical & horizontal)
      pc.rect(0, 0, 16, 1, PALETTE.BRUTAL_SLATE);
      pc.rect(0, 15, 16, 1, PALETTE.ABYSS_VOID);
      pc.rect(15, 0, 1, 16, PALETTE.ABYSS_VOID);
      // Recessed tie-rod holes (classic Caracas brutalist concrete signature)
      pc.rect(4, 4, 2, 2, PALETTE.ABYSS_VOID);
      pc.px(5, 3, PALETTE.CONCRETE_MID);
      pc.rect(11, 10, 2, 2, PALETTE.ABYSS_VOID);
      // Vertical damp water seepage streaks
      pc.line(4, 6, 4, 14, PALETTE.TUNNEL_SHADOW);
      pc.line(11, 12, 11, 15, PALETTE.TUNNEL_SHADOW);
      pc.line(9, 1, 9, 7, PALETTE.MOSS_SHADOW);
      pc.px(9, 4, PALETTE.LICHEN_DARK);
    });

    // 2. Wet Red Brick Top & Body (Caracas hillside brick texture)
    this.createCanvas(scene, TEXTURE_KEYS.TILE_BRICK_TOP, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.RUST_DEEP);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        const offset = (row % 2) * 4;
        for (let bx = -4; bx < 16; bx += 8) {
          const fill = row === 0 ? PALETTE.TERRACOTTA_DULL : (bx + row) % 3 === 0 ? PALETTE.OXIDE_MID : PALETTE.BRICK_SHADOW;
          pc.rect(bx + offset, y + 1, 7, 3, fill);
        }
      }
      pc.rect(0, 0, 16, 1, PALETTE.TERRACOTTA_DULL);
      pc.px(2, 0, PALETTE.PALE_PLASTER);
      pc.px(10, 0, PALETTE.PALE_PLASTER);
      pc.rect(11, 1, 3, 2, PALETTE.LICHEN_DARK);
      pc.px(12, 1, PALETTE.TROPIC_DAMP);
    });

    this.createCanvas(scene, TEXTURE_KEYS.TILE_BRICK_BODY, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.ABYSS_VOID);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        const offset = (row % 2) * 4;
        for (let bx = -4; bx < 16; bx += 8) {
          const fill = (bx + row) % 2 === 0 ? PALETTE.BRICK_SHADOW : PALETTE.RUST_DEEP;
          pc.rect(bx + offset, y + 1, 7, 3, fill);
        }
      }
    });

    // 3. Industrial Rusted Metal Top & Body
    this.createCanvas(scene, TEXTURE_KEYS.TILE_METAL_TOP, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.WET_CONCRETE_DARK);
      pc.rect(0, 0, 16, 2, PALETTE.CONCRETE_EDGE);
      pc.rect(0, 2, 16, 1, PALETTE.OXIDE_MID);
      pc.rect(1, 4, 14, 10, PALETTE.BRUTAL_SLATE);
      pc.px(2, 5, PALETTE.PALE_PLASTER);
      pc.px(13, 5, PALETTE.PALE_PLASTER);
      pc.px(2, 12, PALETTE.OXIDE_MID);
      pc.px(13, 12, PALETTE.OXIDE_MID);
      pc.rect(0, 15, 16, 1, PALETTE.ABYSS_VOID);
    });

    this.createCanvas(scene, TEXTURE_KEYS.TILE_METAL_BODY, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.TUNNEL_SHADOW);
      pc.rect(1, 1, 14, 14, PALETTE.WET_CONCRETE_DARK);
      pc.line(1, 1, 14, 14, PALETTE.RUST_DEEP);
      pc.px(2, 2, PALETTE.CONCRETE_MID);
      pc.px(13, 13, PALETTE.OXIDE_MID);
    });

    // 4. Wood Top & Body
    this.createCanvas(scene, TEXTURE_KEYS.TILE_WOOD_TOP, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.RUST_DEEP);
      pc.rect(0, 0, 16, 2, PALETTE.WOOD_DRY);
      pc.rect(0, 2, 16, 4, PALETTE.OXIDE_MID);
      pc.rect(0, 6, 16, 1, PALETTE.ABYSS_VOID);
      pc.rect(0, 7, 16, 8, PALETTE.BRICK_SHADOW);
      pc.px(3, 1, PALETTE.PALE_PLASTER);
      pc.px(12, 1, PALETTE.PALE_PLASTER);
    });

    this.createCanvas(scene, TEXTURE_KEYS.TILE_WOOD_BODY, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 16, PALETTE.RUST_DEEP);
      pc.rect(2, 0, 3, 16, PALETTE.BRICK_SHADOW);
      pc.rect(11, 0, 3, 16, PALETTE.BRICK_SHADOW);
      pc.rect(0, 7, 16, 2, PALETTE.ABYSS_VOID);
    });

    // 5. One-way Wood Scaffolding & Fragile Planks
    this.createCanvas(scene, TEXTURE_KEYS.PLATFORM_WOOD, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 6, PALETTE.ABYSS_VOID);
      pc.rect(0, 0, 16, 2, PALETTE.WOOD_DRY);
      pc.rect(0, 2, 16, 3, PALETTE.OXIDE_MID);
      pc.px(2, 1, PALETTE.PALE_PLASTER);
      pc.px(13, 1, PALETTE.PALE_PLASTER);
      pc.rect(1, 6, 2, 4, PALETTE.RUST_DEEP);
      pc.rect(13, 6, 2, 4, PALETTE.RUST_DEEP);
    });

    this.createCanvas(scene, TEXTURE_KEYS.PLATFORM_WOOD_FRAGILE, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 6, PALETTE.ABYSS_VOID);
      pc.rect(0, 0, 7, 2, PALETTE.WOOD_DRY);
      pc.rect(9, 0, 7, 2, PALETTE.WOOD_DRY);
      pc.rect(0, 2, 16, 3, PALETTE.RUST_DEEP);
      pc.line(7, 0, 9, 5, PALETTE.ABYSS_VOID, 2);
      pc.px(6, 5, PALETTE.OXIDE_MID);
      pc.px(10, 6, PALETTE.OXIDE_MID);
    });

    this.createCanvas(scene, TEXTURE_KEYS.PLATFORM_WOOD_FRAGILE_LIT, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 6, PALETTE.ABYSS_VOID);
      pc.rect(0, 0, 7, 2, PALETTE.TERRACOTTA_DULL);
      pc.rect(9, 0, 7, 2, PALETTE.TERRACOTTA_DULL);
      pc.rect(0, 2, 16, 3, PALETTE.OXIDE_MID);
      pc.line(7, 0, 9, 5, PALETTE.ABYSS_VOID, 2);
      pc.px(6, 1, PALETTE.FIRE_GOLD);
      pc.px(10, 1, PALETTE.FIRE_GOLD);
      pc.px(8, 3, PALETTE.LAMP_AMBER);
    });

    this.createCanvas(scene, TEXTURE_KEYS.PLATFORM_METAL, 16, 16, (pc) => {
      pc.rect(0, 0, 16, 6, PALETTE.ABYSS_VOID);
      pc.rect(0, 0, 16, 2, PALETTE.CONCRETE_EDGE);
      pc.rect(0, 2, 16, 3, PALETTE.BRUTAL_SLATE);
      for (let x = 2; x < 16; x += 4) {
        pc.rect(x, 2, 2, 2, PALETTE.ABYSS_VOID);
      }
      pc.rect(0, 4, 16, 1, PALETTE.OXIDE_MID);
    });

    // 6. Rusted Steel Ladder (16x16 tileable)
    this.createCanvas(scene, TEXTURE_KEYS.TILE_LADDER, 16, 16, (pc) => {
      pc.rect(2, 0, 3, 16, PALETTE.ABYSS_VOID);
      pc.rect(3, 0, 1, 16, PALETTE.CONCRETE_EDGE);
      pc.rect(11, 0, 3, 16, PALETTE.ABYSS_VOID);
      pc.rect(12, 0, 1, 16, PALETTE.CONCRETE_EDGE);
      pc.rect(4, 3, 8, 2, PALETTE.ABYSS_VOID);
      pc.rect(4, 3, 8, 1, PALETTE.OXIDE_MID);
      pc.rect(4, 11, 8, 2, PALETTE.ABYSS_VOID);
      pc.rect(4, 11, 8, 1, PALETTE.OXIDE_MID);
      pc.px(6, 3, PALETTE.PALE_PLASTER);
      pc.px(9, 11, PALETTE.PALE_PLASTER);
      for(const y of [3,11]){
        pc.rect(4,y,8,1,'#d4a16c');
        pc.rect(5,y,3,1,'#f6dc9a');
        pc.rect(3,y-1,1,3,'#b28252');
        pc.rect(12,y-1,1,3,'#aa6536');
      }
    });
  }

  private static generateProps(scene: Phaser.Scene): void {
    // 1. Half-submerged derelict subterranean transit car U-042 (ZERO real logos/liveries)
    // Enhanced with richer creeping tropical roots, moss streaks & corrosion
    this.createCanvas(scene, TEXTURE_KEYS.PROP_SUNKEN_TRAIN, 128, 56, (pc) => {
      for (let x = 4; x < 122; x++) {
        const drop = Math.floor(((x - 4) / 118) * 14);
        const topY = 6 + drop;
        const h = 38;
        pc.rect(x, topY - 1, 1, h + 2, PALETTE.ABYSS_VOID);
        pc.rect(x, topY, 1, h, PALETTE.BRUTAL_SLATE);
        pc.rect(x, topY, 1, 4, PALETTE.CONCRETE_EDGE);
        pc.rect(x, topY + 23, 1, 4, PALETTE.OXIDE_MID);
        pc.rect(x, topY + 24, 1, 1, PALETTE.TERRACOTTA_DULL);
        pc.rect(x, topY + 31, 1, 7, PALETTE.WET_CONCRETE_DARK);
      }
      for (let w = 0; w < 4; w++) {
        const wx = 12 + w * 24;
        const drop = Math.floor(((wx - 4) / 118) * 14);
        const wy = 14 + drop;
        if (w === 2) {
          pc.rect(wx, wy - 1, 18, 26, PALETTE.WET_CONCRETE_DARK);
          pc.rect(wx + 2, wy + 1, 6, 12, PALETTE.ABYSS_VOID);
          pc.rect(wx + 10, wy + 1, 6, 12, PALETTE.ABYSS_VOID);
          pc.line(wx + 9, wy - 1, wx + 9, wy + 25, PALETTE.ABYSS_VOID);
        } else {
          pc.rect(wx, wy, 18, 12, PALETTE.ABYSS_VOID);
          pc.rect(wx + 1, wy + 1, 16, 10, PALETTE.TUNNEL_SHADOW);
          pc.line(wx + 2, wy + 2, wx + 6, wy + 9, PALETTE.CONCRETE_MID);
        }
      }
      // Front cab nose & dead amber-stained headlights
      pc.rect(108, 22, 14, 30, PALETTE.WET_CONCRETE_DARK);
      pc.rect(111, 25, 9, 10, PALETTE.ABYSS_VOID);
      pc.rect(110, 40, 3, 3, PALETTE.EMBER_GLOW);
      pc.px(111, 41, PALETTE.LAMP_AMBER);
      pc.rect(117, 40, 3, 3, PALETTE.EMBER_GLOW);
      pc.px(118, 41, PALETTE.LAMP_AMBER);
      // Fictionalized unit code U-042
      drawMicroText(pc, 'U-042', 14, 30, PALETTE.PALE_PLASTER, 3);
      // Creeping tropical vines, roots & rust streaks reclaiming the carriage
      pc.ditherRect(8, 7, 30, 9, 'rgba(0,0,0,0)', PALETTE.MOSS_SHADOW, 0.45);
      pc.line(18, 8, 24, 24, PALETTE.LICHEN_DARK, 2);
      pc.line(24, 24, 20, 36, PALETTE.TROPIC_DAMP, 1);
      pc.px(21, 16, PALETTE.MOSS_HIGHLIGHT);
      pc.line(74, 14, 80, 29, PALETTE.LICHEN_DARK, 1);
      pc.px(77, 21, PALETTE.MOSS_HIGHLIGHT);
      pc.ditherRect(58, 27, 34, 13, 'rgba(0,0,0,0)', PALETTE.RUST_DEEP, 0.38);
    });

    // 2. Fictionalized Corroded Industrial Signage (ZERO real station/metro/city names!)
    const makeSign = (key: string, w: number, h: number, label: string, bg: string, fg: string): void => {
      this.createCanvas(scene, key, w, h, (pc) => {
        pc.rect(0, 0, w, h, PALETTE.ABYSS_VOID);
        pc.rect(1, 1, w - 2, h - 2, bg);
        pc.rect(1, 1, w - 2, 1, PALETTE.CONCRETE_EDGE);
        pc.rect(1, h - 2, w - 2, 1, PALETTE.RUST_DEEP);
        pc.px(2, 2, PALETTE.PALE_PLASTER);
        pc.px(w - 3, 2, PALETTE.PALE_PLASTER);
        pc.px(2, h - 3, PALETTE.OXIDE_MID);
        pc.px(w - 3, h - 3, PALETTE.OXIDE_MID);
        const textW = label.length * 4 - 1;
        const tx = Math.max(4, Math.floor((w - textW) / 2));
        const ty = Math.floor((h - 5) / 2);
        drawMicroText(pc, label, tx + 1, ty + 1, PALETTE.ABYSS_VOID, 7);
        drawMicroText(pc, label, tx, ty, fg, 7);
      });
    };

    makeSign(TEXTURE_KEYS.PROP_SIGN_ESTACION_04, 82, 15, 'ESTACION 04 - SUR', PALETTE.RUST_DEEP, PALETTE.PALE_PLASTER);
    makeSign(TEXTURE_KEYS.PROP_SIGN_COMPUERTA_B2, 66, 15, 'COMPUERTA B-2', PALETTE.WET_CONCRETE_DARK, PALETTE.BONE_PALE);
    makeSign(TEXTURE_KEYS.PROP_SIGN_NIVEL_02, 48, 13, 'NIVEL -02', PALETTE.BRUTAL_SLATE, PALETTE.PALE_PLASTER);
    this.createCanvas(scene, TEXTURE_KEYS.PROP_SIGN_PROHIBIDO, 52, 20, (pc) => {
      pc.rect(0, 0, 52, 20, PALETTE.ABYSS_VOID);
      pc.rect(1, 1, 50, 18, PALETTE.WOOD_DRY);
      pc.ditherRect(1, 1, 50, 18, PALETTE.WOOD_DRY, PALETTE.OXIDE_MID, 0.35);
      drawMicroText(pc, 'ACCESO', 14, 3, PALETTE.BLOOD_CLOT, 2);
      drawMicroText(pc, 'RESTRINGIDO', 4, 11, PALETTE.BLOOD_CLOT, 5);
    });

    // 3. Broken Brutalist Concrete Pillar with Exposed Rebar & Tropical Vines
    this.createCanvas(scene, TEXTURE_KEYS.PROP_BROKEN_PILLAR, 32, 64, (pc) => {
      pc.rect(6, 8, 20, 56, PALETTE.ABYSS_VOID);
      pc.ditherRect(7, 10, 18, 54, PALETTE.BRUTAL_SLATE, PALETTE.WET_CONCRETE_DARK, 0.45);
      pc.rect(7, 10, 2, 54, PALETTE.CONCRETE_EDGE);
      pc.rect(7, 6, 7, 5, PALETTE.CONCRETE_MID);
      pc.rect(18, 8, 6, 4, PALETTE.WET_CONCRETE_DARK);
      pc.line(10, 1, 12, 8, PALETTE.OXIDE_MID);
      pc.line(15, 3, 14, 10, PALETTE.RUST_DEEP);
      pc.line(21, 2, 19, 9, PALETTE.OXIDE_MID);
      // Richer creeping tropical roots & leaves
      pc.line(6, 13, 15, 29, PALETTE.LICHEN_DARK, 2);
      pc.line(15, 29, 8, 47, PALETTE.TROPIC_DAMP, 2);
      pc.line(19, 16, 13, 35, PALETTE.MOSS_SHADOW, 1);
      pc.px(11, 22, PALETTE.MOSS_HIGHLIGHT);
      pc.px(13, 36, PALETTE.MOSS_HIGHLIGHT);
      pc.px(9, 44, PALETTE.MOSS_HIGHLIGHT);
    });

    // 4. Exposed Rebar Cluster
    this.createCanvas(scene, TEXTURE_KEYS.PROP_REBAR_CLUSTER, 32, 24, (pc) => {
      pc.rect(0, 6, 12, 14, PALETTE.WET_CONCRETE_DARK);
      pc.rect(0, 6, 10, 2, PALETTE.CONCRETE_EDGE);
      pc.line(9, 8, 28, 4, PALETTE.OXIDE_MID, 1);
      pc.line(10, 12, 30, 14, PALETTE.RUST_DEEP, 2);
      pc.line(10, 12, 29, 13, PALETTE.OXIDE_MID, 1);
      pc.line(8, 16, 25, 21, PALETTE.OXIDE_MID, 1);
    });

    // 5. Giant Rusted Hydraulic Machinery Wheel
    this.createCanvas(scene, TEXTURE_KEYS.PROP_MACHINERY_WHEEL, 64, 64, (pc) => {
      const cx = 32;
      const cy = 32;
      for (let a = 0; a < 64; a++) {
        const rad = (a / 64) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(rad) * 26);
        const y = Math.round(cy + Math.sin(rad) * 26);
        pc.rect(x - 2, y - 2, 4, 4, PALETTE.WET_CONCRETE_DARK);
        pc.px(x - 1, y - 1, PALETTE.CONCRETE_MID);
        if (a % 4 === 0) {
          const tx = Math.round(cx + Math.cos(rad) * 30);
          const ty = Math.round(cy + Math.sin(rad) * 30);
          pc.rect(tx - 1, ty - 1, 3, 3, PALETTE.OXIDE_MID);
        }
      }
      for (let s = 0; s < 6; s++) {
        const rad = (s / 6) * Math.PI * 2;
        pc.line(
          cx,
          cy,
          Math.round(cx + Math.cos(rad) * 25),
          Math.round(cy + Math.sin(rad) * 25),
          PALETTE.BRUTAL_SLATE,
          2
        );
      }
      pc.circle(cx, cy, 7, PALETTE.ABYSS_VOID);
      pc.circle(cx, cy, 5, PALETTE.OXIDE_MID);
      pc.circle(cx, cy, 2, PALETTE.CONCRETE_EDGE);
    });

    // 6. Hanging Power Cables
    this.createCanvas(scene, TEXTURE_KEYS.PROP_HANGING_CABLES, 64, 32, (pc) => {
      for (let x = 0; x < 64; x++) {
        const norm = (x - 32) / 32;
        const y1 = Math.round(4 + (1 - norm * norm) * 16);
        const y2 = Math.round(2 + (1 - norm * norm) * 22);
        pc.px(x, y1, PALETTE.ABYSS_VOID);
        pc.px(x, y2, PALETTE.WET_CONCRETE_DARK);
      }
    });

    // 7. Destructible Wood/Metal Barricade
    this.createCanvas(scene, TEXTURE_KEYS.PROP_BARRICADE, 24, 40, (pc) => {
      pc.rect(2, 2, 4, 38, PALETTE.RUST_DEEP);
      pc.rect(18, 2, 4, 38, PALETTE.RUST_DEEP);
      for (let y = 6; y <= 30; y += 8) {
        pc.rect(0, y, 24, 5, PALETTE.ABYSS_VOID);
        pc.rect(1, y + 1, 22, 3, PALETTE.OXIDE_MID);
        pc.rect(1, y + 1, 22, 1, PALETTE.WOOD_DRY);
      }
      pc.line(2, 4, 21, 36, PALETTE.TERRACOTTA_DULL, 2);
    });

    // 8. Shortcut Lever / Hydraulic Valve B-2 (Locked & Unlocked)
    const makeLever = (key: string, unlocked: boolean): void => {
      this.createCanvas(scene, key, 24, 32, (pc) => {
        pc.rect(5, 22, 14, 10, PALETTE.ABYSS_VOID);
        pc.rect(6, 23, 12, 8, PALETTE.BRUTAL_SLATE);
        pc.rect(7, 23, 10, 1, PALETTE.CONCRETE_EDGE);
        const tipX = unlocked ? 19 : 5;
        pc.line(12, 24, tipX, 8, PALETTE.OXIDE_MID, 2);
        pc.circle(tipX, 7, 3, unlocked ? PALETTE.FIRE_GOLD : PALETTE.TERRACOTTA_DULL);
        pc.px(tipX, 7, unlocked ? PALETTE.SPARK_CORE : PALETTE.PALE_PLASTER);
      });
    };
    makeLever(TEXTURE_KEYS.PROP_SHORTCUT_LOCKED, false);
    makeLever(TEXTURE_KEYS.PROP_SHORTCUT_UNLOCKED, true);

    // 9. Marca de Ceniza (Player Death Marker)
    this.createCanvas(scene, TEXTURE_KEYS.PROP_ASH_MARK, 24, 32, (pc) => {
      pc.rect(5, 28, 14, 4, PALETTE.WET_CONCRETE_DARK);
      pc.rect(7, 27, 10, 2, PALETTE.ASH_MOTE);
      pc.line(12, 27, 11, 10, PALETTE.BONE_PALE, 2);
      pc.line(11, 10, 13, 4, PALETTE.SPARK_CORE, 1);
      pc.px(9, 16, PALETTE.ASH_MOTE);
      pc.px(15, 13, PALETTE.BONE_PALE);
      pc.px(10, 6, PALETTE.FIRE_GOLD);
    });

    // 10. Subtle Ash-Pale Pickup Gleam
    this.createCanvas(scene, TEXTURE_KEYS.PROP_PICKUP, 16, 16, (pc) => {
      pc.circle(8, 10, 3, PALETTE.FOG_VEIL);
      pc.circle(8, 10, 2, PALETTE.BONE_PALE);
      pc.px(8, 10, PALETTE.SPARK_CORE);
      pc.line(8, 5, 8, 13, PALETTE.BONE_PALE);
      pc.line(5, 10, 11, 10, PALETTE.BONE_PALE);
    });

    // 11. Wooden Scaffolding Stilts going into water
    this.createCanvas(scene, TEXTURE_KEYS.PROP_WOODEN_STILT, 16, 48, (pc) => {
      pc.rect(2, 0, 3, 48, PALETTE.ABYSS_VOID);
      pc.rect(3, 0, 1, 48, PALETTE.RUST_DEEP);
      pc.rect(11, 0, 3, 48, PALETTE.ABYSS_VOID);
      pc.rect(12, 0, 1, 48, PALETTE.OXIDE_MID);
      pc.line(3, 8, 12, 26, PALETTE.RUST_DEEP, 2);
      pc.line(12, 8, 3, 26, PALETTE.BRICK_SHADOW, 1);
    });

    // 12. Submerged Rusted Water Grate
    this.createCanvas(scene, TEXTURE_KEYS.PROP_WATER_GRATE, 24, 36, (pc) => {
      pc.rect(0, 0, 24, 36, PALETTE.WATER_ABYSS);
      pc.rect(2, 2, 20, 32, PALETTE.ABYSS_VOID);
      for (let x = 5; x <= 19; x += 4) {
        pc.rect(x, 2, 1, 32, PALETTE.RUST_DEEP);
      }
      for (let y = 8; y <= 28; y += 10) {
        pc.rect(2, y, 20, 1, PALETTE.OXIDE_MID);
      }
    });

    // 13. Calcified Bone Pile on frosted concrete (El Silbón Arena prop)
    this.createCanvas(scene, TEXTURE_KEYS.PROP_BONE_PILE, 24, 16, (pc) => {
      pc.ellipse(12, 13, 10, 3, PALETTE.WET_CONCRETE_DARK);
      pc.line(4, 12, 20, 13, PALETTE.BONE_PALE, 2);
      pc.line(7, 10, 17, 14, PALETTE.ASH_MOTE, 1);
      pc.ellipse(10, 9, 3.5, 3, PALETTE.BONE_PALE);
      pc.px(9, 9, PALETTE.ABYSS_VOID);
      pc.px(11, 9, PALETTE.ABYSS_VOID);
      pc.px(16, 11, '#EEF2F4');
      pc.applyOutline(0, 0, 24, 16, PALETTE.ABYSS_VOID);
    });
  }

  private static generateHudIcons(scene: Phaser.Scene): void {
    this.createCanvas(scene, 'icon_cana', 12, 12, (pc) => {
      pc.line(2,10,9,3,'#a6d760',2);
      for(const n of [3,6,9]) pc.line(n-1,11-n,n+1,13-n,'#ffe283',1);
      pc.line(9,3,7,0,'#c8f784',1);
      pc.line(9,3,11,2,'#c8f784',1);
    });
    this.createCanvas(scene, TEXTURE_KEYS.ICON_WEAPON_REBAR, 12, 12, (pc) => {
      pc.line(2, 10, 10, 2, PALETTE.OXIDE_MID, 2);
      pc.line(2, 9, 9, 2, PALETTE.PALE_PLASTER, 1);
      pc.px(3, 9, PALETTE.BLOOD_DRY);
      pc.px(4, 8, PALETTE.BLOOD_DRY);
    });

    this.createCanvas(scene, TEXTURE_KEYS.ICON_WEAPON_MACHETE, 12, 12, (pc) => {
      pc.line(2, 10, 4, 8, PALETTE.WOOD_DRY, 2);
      pc.line(4, 8, 10, 2, PALETTE.CONCRETE_EDGE, 2);
      pc.line(5, 7, 10, 2, PALETTE.BONE_PALE, 1);
      pc.px(7, 4, PALETTE.ABYSS_VOID);
    });

    this.createCanvas(scene, TEXTURE_KEYS.ICON_WEAPON_PIPE, 12, 12, (pc) => {
      pc.line(2, 10, 9, 3, PALETTE.BRUTAL_SLATE, 2);
      pc.rect(7, 1, 4, 4, PALETTE.OXIDE_MID);
      pc.px(8, 2, PALETTE.PALE_PLASTER);
    });

    const makeLampIcon = (key: string, on: boolean): void => {
      this.createCanvas(scene, key, 20, 20, (pc) => {
        if (on) {
          pc.circle(10, 11, 8, hexToRgba(PALETTE.EMBER_GLOW, 0.45));
          pc.circle(10, 11, 5, hexToRgba(PALETTE.LAMP_AMBER, 0.55));
        }
        pc.rect(8, 2, 4, 1, on ? PALETTE.TERRACOTTA_DULL : PALETTE.CONCRETE_MID);
        pc.px(7, 3, on ? PALETTE.OXIDE_MID : PALETTE.BRUTAL_SLATE);
        pc.px(12, 3, on ? PALETTE.OXIDE_MID : PALETTE.BRUTAL_SLATE);
        pc.rect(6, 5, 8, 2, on ? PALETTE.OXIDE_MID : PALETTE.BRUTAL_SLATE);
        pc.rect(6, 7, 8, 8, PALETTE.ABYSS_VOID);
        if (on) {
          pc.rect(7, 8, 6, 6, PALETTE.LAMP_AMBER);
          pc.rect(8, 9, 4, 4, PALETTE.FIRE_GOLD);
          pc.rect(9, 10, 2, 2, PALETTE.SPARK_CORE);
        } else {
          pc.rect(7, 8, 6, 6, PALETTE.WET_CONCRETE_DARK);
          pc.rect(9, 11, 2, 3, PALETTE.CONCRETE_MID);
        }
        pc.rect(5, 15, 10, 3, on ? PALETTE.OXIDE_MID : PALETTE.BRUTAL_SLATE);
        pc.rect(6, 15, 8, 1, on ? PALETTE.TERRACOTTA_DULL : PALETTE.CONCRETE_EDGE);
      });
    };
    makeLampIcon(TEXTURE_KEYS.ICON_LAMP_ON, true);
    makeLampIcon(TEXTURE_KEYS.ICON_LAMP_OFF, false);
  }

  private static generateLightMasks(scene: Phaser.Scene): void {
    const makeRadialMask = (key: string, radius: number, colorHex: string, maxAlpha: number): void => {
      const size = radius * 2;
      this.createCanvas(scene, key, size, size, (pc) => {
        const cx = radius;
        const cy = radius;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const dist = Math.hypot(x - cx, y - cy);
            if (dist > radius) continue;
            const norm = 1 - dist / radius;
            const scaled = norm * 4;
            const band = Math.floor(scaled);
            const frac = scaled - band;
            const ditheredBand = band + (frac > bayerThreshold(x, y) ? 1 : 0);
            const alpha = (Math.min(4, ditheredBand) / 4) * maxAlpha;
            if (alpha > 0.01) {
              pc.px(x, y, hexToRgba(colorHex, alpha));
            }
          }
        }
      });
    };

    const makeConeMask = (
      key: string,
      rangePx: number,
      halfAngleDeg: number,
      facingRight: boolean,
      colorHex: string,
      maxAlpha: number
    ): void => {
      const halfAngleRad = (halfAngleDeg * Math.PI) / 180;
      const w = rangePx + 12;
      const h = Math.ceil(Math.sin(halfAngleRad) * rangePx * 2) + 16;
      const ox = facingRight ? 6 : w - 6;
      const oy = Math.floor(h / 2);

      this.createCanvas(scene, key, w, h, (pc) => {
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dx = facingRight ? x - ox : ox - x;
            const dy = y - oy;
            if (dx < 0) continue;
            const dist = Math.hypot(dx, dy);
            if (dist > rangePx) continue;
            const angle = Math.abs(Math.atan2(dy, dx));
            if (angle > halfAngleRad) continue;

            const radialFactor = 1 - dist / rangePx;
            const angularFactor = 1 - Math.pow(angle / halfAngleRad, 1.8);
            const strength = Math.max(0, Math.min(1, radialFactor * angularFactor));

            const scaled = strength * 4;
            const band = Math.floor(scaled);
            const frac = scaled - band;
            const ditheredBand = band + (frac > bayerThreshold(x, y) ? 1 : 0);
            const alpha = (Math.min(4, ditheredBand) / 4) * maxAlpha;
            if (alpha > 0.01) {
              pc.px(x, y, hexToRgba(colorHex, alpha));
            }
          }
        }
      });
    };

    makeRadialMask(TEXTURE_KEYS.LIGHT_MASK_LAMP_HALO, 96, '#FFFFFF', 1.0);
    makeConeMask(TEXTURE_KEYS.LIGHT_MASK_LAMP_CONE_R, 152, 32.5, true, '#FFFFFF', 0.92);
    makeConeMask(TEXTURE_KEYS.LIGHT_MASK_LAMP_CONE_L, 152, 32.5, false, '#FFFFFF', 0.92);
    makeRadialMask(TEXTURE_KEYS.LIGHT_MASK_LAMP_OFF, 34, '#FFFFFF', 0.82);
    makeRadialMask(TEXTURE_KEYS.LIGHT_MASK_BARREL, 164, '#FFFFFF', 1.0);

    this.createCanvas(scene, TEXTURE_KEYS.LIGHT_MASK_SHAFT, 112, 220, (pc) => {
      for (let y = 0; y < 220; y++) {
        const halfW = 18 + (y / 220) * 34;
        const vertFade = 1 - (y / 220) * 0.45;
        for (let x = 0; x < 112; x++) {
          const dx = Math.abs(x - 56);
          if (dx > halfW) continue;
          const horizFade = 1 - dx / halfW;
          const strength = horizFade * vertFade;
          const scaled = strength * 3;
          const band = Math.floor(scaled);
          const dithered = band + (scaled - band > bayerThreshold(x, y) ? 1 : 0);
          const alpha = (Math.min(3, dithered) / 3) * 0.55;
          if (alpha > 0.02) {
            pc.px(x, y, hexToRgba('#FFFFFF', alpha));
          }
        }
      }
    });

    makeRadialMask(TEXTURE_KEYS.LIGHT_WARM_RADIAL, 96, PALETTE.LAMP_AMBER, 0.32);
    makeConeMask(TEXTURE_KEYS.LIGHT_WARM_CONE_R, 152, 32.5, true, PALETTE.LAMP_AMBER, 0.24);
    makeConeMask(TEXTURE_KEYS.LIGHT_WARM_CONE_L, 152, 32.5, false, PALETTE.LAMP_AMBER, 0.24);
  }

  private static registerAnimations(scene: Phaser.Scene): void {
    const createAnim = (
      key: string,
      textureKey: string,
      frames: number[],
      frameRate: number,
      repeat: number
    ): void => {
      if(textureKey===TEXTURE_KEYS.HOLLOWED_SHEET){
        for(const id of ['mini_remachador','mini_campanera']) createAnim(id+'_'+key,id,frames,frameRate,repeat);
      }
      if(textureKey===TEXTURE_KEYS.PLAYER_SHEET) createAnim('cane_'+key,'player_cane',frames,frameRate,repeat);
      if (scene.anims.exists(key)) return;
      scene.anims.create({
        key,
        frames: frames.map((frame) => ({ key: textureKey, frame })),
        frameRate,
        repeat
      });
    };

    // Protagonist (high-fluidity combat animations matched to reference video!)
    createAnim(ANIM_KEYS.PLAYER_IDLE, TEXTURE_KEYS.PLAYER_SHEET, [0, 60, 1, 61, 2, 62, 3, 63], 8, -1);
    createAnim(ANIM_KEYS.PLAYER_RUN, TEXTURE_KEYS.PLAYER_SHEET, [4, 64, 5, 65, 6, 66, 7, 67, 8, 68, 9, 69], 24, -1);
    createAnim(ANIM_KEYS.PLAYER_JUMP, TEXTURE_KEYS.PLAYER_SHEET, [10], 10, 0);
    createAnim(ANIM_KEYS.PLAYER_FALL, TEXTURE_KEYS.PLAYER_SHEET, [11], 10, -1);
    createAnim(ANIM_KEYS.PLAYER_CROUCH, TEXTURE_KEYS.PLAYER_SHEET, [12], 6, -1);
    createAnim(ANIM_KEYS.PLAYER_CLIMB, TEXTURE_KEYS.PLAYER_SHEET, [13, 14], 8, -1);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_LIGHT, TEXTURE_KEYS.PLAYER_SHEET, [15, 16, 17, 18, 19, 20], 18, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_HEAVY, TEXTURE_KEYS.PLAYER_SHEET, [21, 22, 23, 24, 25, 26, 27], 16, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_LIGHT_REBAR, TEXTURE_KEYS.PLAYER_SHEET, [15, 16, 17, 18, 19, 20], 18, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_HEAVY_REBAR, TEXTURE_KEYS.PLAYER_SHEET, [21, 22, 23, 24, 25, 26, 27], 16, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_LIGHT_MACHETE, TEXTURE_KEYS.PLAYER_SHEET, [39, 40, 41, 42, 43], 18, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_HEAVY_MACHETE, TEXTURE_KEYS.PLAYER_SHEET, [44, 45, 46, 47, 48], 18, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_LIGHT_PIPE, TEXTURE_KEYS.PLAYER_SHEET, [49, 50, 51, 52, 53], 16, 0);
    createAnim(ANIM_KEYS.PLAYER_ATTACK_HEAVY_PIPE, TEXTURE_KEYS.PLAYER_SHEET, [54, 55, 56, 57, 58, 59], 16, 0);
    createAnim(ANIM_KEYS.PLAYER_ROLL, TEXTURE_KEYS.PLAYER_SHEET, [28, 29], 16, -1);
    createAnim(ANIM_KEYS.PLAYER_PARRY, TEXTURE_KEYS.PLAYER_SHEET, [30], 16, 0);
    createAnim(ANIM_KEYS.PLAYER_HEAL, TEXTURE_KEYS.PLAYER_SHEET, [31], 10, 0);
    createAnim(ANIM_KEYS.PLAYER_HURT, TEXTURE_KEYS.PLAYER_SHEET, [32], 12, 0);
    createAnim(ANIM_KEYS.PLAYER_DEATH, TEXTURE_KEYS.PLAYER_SHEET, [33, 34, 35, 36, 37, 38], 10, 0);

    // Vaciado
    createAnim(ANIM_KEYS.HOLLOWED_TRANCE, TEXTURE_KEYS.HOLLOWED_SHEET, [0, 12, 1, 13], 5, -1);
    createAnim(ANIM_KEYS.HOLLOWED_WALK, TEXTURE_KEYS.HOLLOWED_SHEET, [2, 14, 3, 15, 4, 16, 5, 17], 12, -1);
    createAnim(ANIM_KEYS.HOLLOWED_TELEGRAPH, TEXTURE_KEYS.HOLLOWED_SHEET, [6, 7], 8, 0);
    createAnim(ANIM_KEYS.HOLLOWED_ATTACK, TEXTURE_KEYS.HOLLOWED_SHEET, [8, 9], 14, 0);
    createAnim(ANIM_KEYS.HOLLOWED_STAGGERED, TEXTURE_KEYS.HOLLOWED_SHEET, [10], 8, -1);
    createAnim(ANIM_KEYS.HOLLOWED_DEAD, TEXTURE_KEYS.HOLLOWED_SHEET, [11], 6, 0);

    // Caimán / Baba Pálida
    createAnim(ANIM_KEYS.CAIMAN_SWIM, TEXTURE_KEYS.CAIMAN_SHEET, [0, 1, 2, 1], 7, -1);
    createAnim(ANIM_KEYS.CAIMAN_AMBUSH, TEXTURE_KEYS.CAIMAN_SHEET, [3], 10, -1);
    createAnim(ANIM_KEYS.CAIMAN_LUNGE, TEXTURE_KEYS.CAIMAN_SHEET, [4, 5], 14, 0);

    // Mini-Jefe: El Maquinista del Andén Sumergido
    createAnim(ANIM_KEYS.BOSS_IDLE, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [0, 1, 12, 1, 0, 13], 6, -1);
    createAnim(ANIM_KEYS.BOSS_WALK, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [2, 14, 15, 16, 3, 17, 18, 19], 12, -1);
    createAnim(ANIM_KEYS.BOSS_TELEGRAPH, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [21, 4], 8, -1);
    createAnim(ANIM_KEYS.BOSS_ATTACK, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [23, 5], 24, 0);
    createAnim(ANIM_KEYS.BOSS_PHASE2, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [6], 8, 0);
    createAnim(ANIM_KEYS.BOSS_COUNT_BONES, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [9, 22], 4, -1);
    createAnim(ANIM_KEYS.BOSS_PHASE3, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [10, 20], 5, -1);
    createAnim(ANIM_KEYS.BOSS_PHASE3_ATTACK, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [24, 11], 28, 0);
    createAnim(ANIM_KEYS.BOSS_STAGGERED, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [7], 8, -1);
    createAnim(ANIM_KEYS.BOSS_DEAD, TEXTURE_KEYS.BOSS_MACHINIST_SHEET, [8], 6, 0);

    // El Tureco (Fase 3)
    createAnim(ANIM_KEYS.TURECO_RUN, TEXTURE_KEYS.TURECO_HOUND_SHEET, [0, 1, 2, 3], 14, -1);

    // La Maraña (Melee Arácnido)
    createAnim(ANIM_KEYS.MARANA_PATROL, TEXTURE_KEYS.MARANA_SHEET, [0, 6, 7, 1, 8, 9], 15, -1);
    createAnim(ANIM_KEYS.MARANA_TELEGRAPH, TEXTURE_KEYS.MARANA_SHEET, [2, 3], 10, 0);
    createAnim(ANIM_KEYS.MARANA_LUNGE, TEXTURE_KEYS.MARANA_SHEET, [4], 14, 0);
    createAnim(ANIM_KEYS.MARANA_DEAD, TEXTURE_KEYS.MARANA_SHEET, [5], 6, 0);

    // Ánima de Brasa (Rango / Mage)
    createAnim(ANIM_KEYS.ANIMA_FLOAT, TEXTURE_KEYS.ANIMA_BRASA_SHEET, [0, 6, 1, 7, 8, 9], 9, -1);
    createAnim(ANIM_KEYS.ANIMA_CHARGE, TEXTURE_KEYS.ANIMA_BRASA_SHEET, [2, 3], 8, 0);
    createAnim(ANIM_KEYS.ANIMA_CAST, TEXTURE_KEYS.ANIMA_BRASA_SHEET, [4], 12, 0);
    createAnim(ANIM_KEYS.ANIMA_DEAD, TEXTURE_KEYS.ANIMA_BRASA_SHEET, [5], 6, 0);

    // Barril de Brasa & Parry Flash
    createAnim(ANIM_KEYS.BARREL_UNLIT, TEXTURE_KEYS.BARREL_SHEET, [0], 2, -1);
    createAnim(ANIM_KEYS.BARREL_LIT, TEXTURE_KEYS.BARREL_SHEET, [1, 2, 3, 4], 10, -1);
    createAnim(ANIM_KEYS.PARRY_FLASH, TEXTURE_KEYS.PARRY_FLASH_SHEET, [0, 1, 2, 3], 18, 0);
  }
}
