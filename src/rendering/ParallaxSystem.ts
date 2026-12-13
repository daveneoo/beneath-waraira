import Phaser from 'phaser';
import { PALETTE, RENDER_DEPTHS, hexToRgba } from './Palette';

const LAYER_KEYS = {
  SKY_MOUNTAIN: 'px_parallax_sky_mountain',
  TELEFERICO_FAR: 'px_parallax_teleferico_far',
  VALLEY_SKYLINE: 'px_parallax_valley_skyline',
  MIDGROUND_INFRA: 'px_parallax_midground_infra',
  LOW_MIST: 'px_parallax_low_mist',
  FOREGROUND: 'px_parallax_foreground'
} as const;

const BAYER_2X2: readonly (readonly number[])[] = [
  [0, 2],
  [3, 1]
];

const PANORAMA_W = 600;
const PANORAMA_H = 270;

/**
 * Sky & Caracas brick tonal accents calibrated for Dark Souls III nocturnal readability:
 * Slate-ash sky (#121A22 -> #1E2B36 -> #2C3D4B) creates crisp silhouette separation
 * without violating the desaturated dark atmosphere.
 */
const SKY_TONES = {
  ZENITH: '#121A22',
  UPPER_SLATE: '#18232E',
  MID_HORIZON: '#1E2B36',
  CREST_GLOW: '#2C3D4B',
  MIST_BAND: '#5B707D',
  BARRIO_BRICK_DARK: '#4A2A22',
  BARRIO_BRICK_MID: '#5D3429',
  BARRIO_BRICK_WARM: '#6E3C2D'
} as const;

/**
 * Monumental piecewise profile of El Ávila / Waraira Repano (seamless across [0, 600)).
 * Fills the upper ~65% of open sky with the unmistakable Caracas northern range:
 * Western shoulder -> Cylindrical Hotel crest -> Pico Occidental -> concave La Silla dip -> towering Pico Oriental.
 */
const AVILA_CONTROL_POINTS: readonly (readonly [number, number])[] = [
  [0, 74],
  [44, 62],
  [88, 50],
  [126, 38], // Crest shoulder crowned by the abandoned cylindrical hotel
  [154, 34],
  [192, 22], // Pico Occidental
  [226, 40],
  [264, 56], // La Silla (unmistakable concave saddle depression)
  [302, 42],
  [338, 22],
  [368, 14], // Pico Oriental (highest dramatic peak)
  [408, 28],
  [452, 40],
  [502, 52],
  [552, 64],
  [600, 74] // Seamless wrap to x = 0
];

function sampleAvilaRidgeY(x: number): number {
  const wx = ((x % PANORAMA_W) + PANORAMA_W) % PANORAMA_W;
  for (let i = 0; i < AVILA_CONTROL_POINTS.length - 1; i++) {
    const [x0, y0] = AVILA_CONTROL_POINTS[i]!;
    const [x1, y1] = AVILA_CONTROL_POINTS[i + 1]!;
    if (wx >= x0 && wx <= x1) {
      const t = (wx - x0) / Math.max(1, x1 - x0);
      const smooth = (1 - Math.cos(t * Math.PI)) * 0.5;
      const base = y0 + (y1 - y0) * smooth;
      const rad = (wx / PANORAMA_W) * Math.PI * 2;
      const crag = Math.sin(rad * 11 + 0.7) * 1.6 + Math.cos(rad * 19 - 0.4) * 0.9;
      return Math.round(base + crag);
    }
  }
  return 74;
}

/**
 * 6-layer procedural pixel-art Caracas valley parallax system (v2):
 * 1. Nocturnal slate-ash sky + Monumental El Ávila / Silla de Caracas + Cylindrical Hotel + mid-slope cloud bands
 * 2. Stalled Cable-Car Lattice Pylons, Catenary Wires, 2 Motionless Rounded Gondolas + Distant Broken Viaduct
 * 3. Valley Skyline: Tall Twin Ribbed Brutalist Towers with Skybridge + Dense Terraced Red-Brick Barrios (zinc roofs, stairs, water tanks, faint ember specks) + Superbloque
 * 4. Midground Infrastructure: Curved Concrete Distributor/Overpass + Rusted Steel Lattice Footbridge + Tropical Palms/Trees + Utility Poles & Cables
 * 5. Rolling Low Calima Mist over the river canal
 * 6. Subtle Ceiling/Bottom Edge Silhouettes (never obstructing combat Y=48..205)
 */
export class ParallaxSystem {
  private readonly scene: Phaser.Scene;
  private skyMountain!: Phaser.GameObjects.TileSprite;
  private telefericoFar!: Phaser.GameObjects.TileSprite;
  private valleySkyline!: Phaser.GameObjects.TileSprite;
  private midgroundInfra!: Phaser.GameObjects.TileSprite;
  private lowMist!: Phaser.GameObjects.TileSprite;
  private foreground!: Phaser.GameObjects.TileSprite;

  private mistTime = 0;
  private currentOpenSkyAlpha = 1;
  private targetOpenSkyAlpha = 1;

  constructor(scene: Phaser.Scene, viewportWidth = 600, viewportHeight = 270) {
    this.scene = scene;
    this.generateTextures();
    this.createLayers(viewportWidth, viewportHeight);
  }

  private generateTextures(): void {
    this.generateLayer1SkyAndAvila();
    this.generateLayer2TelefericoAndFarViaduct();
    this.generateLayer3ValleySkylineAndBarrios();
    this.generateLayer4MidgroundInfrastructure();
    this.generateLayer5LowMist();
    this.generateLayer6ForegroundSilhouettes();
  }

  private createCanvas(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void
  ): void {
    if (this.scene.textures.exists(key)) return;
    const tex = this.scene.textures.createCanvas(key, w, h);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    tex.refresh();
  }

  /**
   * CAPA 1: Cielo nocturno azul-pizarra (#121A22 -> #1E2B36 -> #2C3D4B) + El Ávila MONUMENTAL
   * (Pico Occidental -> La Silla -> Pico Oriental) + Hotel Cilíndrico con antena en la cresta
   * + quebradas diagonales sombreadas + bandas horizontales de neblina blanca-azulada a media ladera.
   */
  private generateLayer1SkyAndAvila(): void {
    const w = PANORAMA_W;
    const h = PANORAMA_H;
    this.createCanvas(LAYER_KEYS.SKY_MOUNTAIN, w, h, (ctx) => {
      // 1. High-contrast nocturnal ash-slate sky with Bayer 2x2 dithering
      const bands: readonly { y: number; h: number; c1: string; c2: string }[] = [
        { y: 0, h: 28, c1: SKY_TONES.ZENITH, c2: SKY_TONES.UPPER_SLATE },
        { y: 28, h: 36, c1: SKY_TONES.UPPER_SLATE, c2: SKY_TONES.MID_HORIZON },
        { y: 64, h: 52, c1: SKY_TONES.MID_HORIZON, c2: SKY_TONES.CREST_GLOW },
        { y: 116, h: 154, c1: SKY_TONES.CREST_GLOW, c2: PALETTE.MIST_DEEP }
      ];

      for (const band of bands) {
        ctx.fillStyle = band.c1;
        ctx.fillRect(0, band.y, w, band.h);
        const dStart = band.y + band.h - 14;
        for (let py = dStart; py < band.y + band.h; py++) {
          const ratio = (py - dStart) / 14;
          for (let px = 0; px < w; px++) {
            const thresh = (BAYER_2X2[py & 1]![px & 1]! + 0.5) / 4;
            if (ratio > thresh) {
              ctx.fillStyle = band.c2;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }

      // 2. Luminous misty rim behind the Ávila crest so the mountain & hotel cut sharply against the sky
      for (let x = 0; x < w; x++) {
        const ridgeY = sampleAvilaRidgeY(x);
        const glowTop = Math.max(0, ridgeY - 22);
        for (let py = glowTop; py < ridgeY; py++) {
          const ratio = (py - glowTop) / 22;
          const thresh = (BAYER_2X2[py & 1]![x & 1]! + 0.5) / 4;
          if (ratio * 0.85 > thresh) {
            ctx.fillStyle = hexToRgba(SKY_TONES.MIST_BAND, 0.34);
            ctx.fillRect(x, py, 1, 1);
          }
        }
      }

      // 3. Faint ash motes / nocturnal stars above the peaks
      for (let i = 0; i < 32; i++) {
        const sx = (i * 89 + 23) % w;
        const sy = (i * 19 + 4) % 48;
        if (sy < sampleAvilaRidgeY(sx) - 5) {
          ctx.fillStyle = i % 3 === 0 ? PALETTE.ASH_MOTE : PALETTE.FOG_VEIL;
          ctx.fillRect(sx, sy, 1, 1);
        }
      }

      // 4. Abandoned Cylindrical Hotel + slender antenna crowning the western ridge crest
      const hotelX = 128;
      const hotelBaseY = sampleAvilaRidgeY(hotelX + 6) + 4;
      const hotelW = 13;
      const hotelH = 26;
      const hotelTopY = hotelBaseY - hotelH;

      // Subtle cool mist backlight around the cylindrical drum
      ctx.fillStyle = hexToRgba(PALETTE.ASH_MOTE, 0.22);
      ctx.fillRect(hotelX - 4, hotelTopY - 3, hotelW + 8, hotelH + 5);

      // Slender summit antenna mast
      ctx.fillStyle = PALETTE.ASH_MOTE;
      ctx.fillRect(hotelX + 6, hotelTopY - 8, 1, 8);
      ctx.fillStyle = PALETTE.FOG_VEIL;
      ctx.fillRect(hotelX + 4, hotelTopY - 5, 5, 1);

      // Cylindrical concrete drum with crisp 3-tone curved shading
      ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
      ctx.fillRect(hotelX, hotelTopY, hotelW, hotelH);
      ctx.fillStyle = PALETTE.FOG_VEIL;
      ctx.fillRect(hotelX, hotelTopY, 2, hotelH);
      ctx.fillStyle = PALETTE.ASH_MOTE;
      ctx.fillRect(hotelX, hotelTopY, 1, hotelH - 2);
      ctx.fillStyle = PALETTE.CALIMA_MID;
      ctx.fillRect(hotelX + 2, hotelTopY, 3, hotelH);
      ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
      ctx.fillRect(hotelX + hotelW - 4, hotelTopY + 1, 4, hotelH - 1);

      // Circular crown ring / observation terrace cap
      ctx.fillStyle = PALETTE.ASH_MOTE;
      ctx.fillRect(hotelX - 1, hotelTopY, hotelW + 2, 2);
      ctx.fillStyle = PALETTE.BRUTAL_SLATE;
      ctx.fillRect(hotelX - 1, hotelTopY + 2, hotelW + 2, 1);

      // Horizontal dark unlit glass bands
      ctx.fillStyle = PALETTE.ABYSS_VOID;
      for (let fy = hotelTopY + 4; fy < hotelBaseY - 4; fy += 3) {
        ctx.fillRect(hotelX + 2, fy, hotelW - 5, 1);
      }

      // 5. Monumental El Ávila / Waraira Repano mountain mass
      for (let x = 0; x < w; x++) {
        const py = sampleAvilaRidgeY(x);
        ctx.fillStyle = PALETTE.MIST_DEEP;
        ctx.fillRect(x, py, 1, h - py);
        // Crisp cold mist highlight along the entire ridge silhouette
        ctx.fillStyle = PALETTE.ASH_MOTE;
        ctx.fillRect(x, py, 1, 1);
        ctx.fillStyle = SKY_TONES.MIST_BAND;
        ctx.fillRect(x, py + 1, 1, 2);
      }

      // 6. Diagonal shaded gullies (quebradas) & illuminated mountain spurs
      const spurs: readonly { x: number; dx: number; width: number }[] = [
        { x: 52, dx: -0.34, width: 18 },
        { x: 136, dx: -0.26, width: 26 },
        { x: 194, dx: 0.24, width: 32 },
        { x: 264, dx: -0.18, width: 24 },
        { x: 368, dx: 0.32, width: 36 },
        { x: 454, dx: -0.24, width: 26 },
        { x: 540, dx: 0.22, width: 22 }
      ];
      for (const s of spurs) {
        const startY = sampleAvilaRidgeY(s.x) + 3;
        for (let dy = 0; dy < 140; dy++) {
          const y = startY + dy;
          if (y >= h) break;
          const cx = Math.round(s.x + dy * s.dx);
          const span = Math.round(s.width * (0.4 + dy / 120));
          // Deep shaded ravine wall
          ctx.fillStyle = hexToRgba(PALETTE.TUNNEL_SHADOW, 0.56);
          ctx.fillRect(((cx % w) + w) % w, y, Math.max(3, Math.floor(span * 0.55)), 1);
          // Cool sunlit/mist-lit ridge rib beside the ravine
          ctx.fillStyle = hexToRgba(PALETTE.CALIMA_MID, 0.45);
          ctx.fillRect((((cx - 4) % w) + w) % w, y, 4, 1);
        }
      }

      // 7. Iconic Caracas horizontal blue-white cloud/mist bands clinging to mid-slope of El Ávila!
      const cloudBands: readonly { y: number; thickness: number; freq: number; phase: number; alpha: number }[] = [
        { y: 74, thickness: 11, freq: 2, phase: 0.4, alpha: 0.32 },
        { y: 98, thickness: 14, freq: 3, phase: 1.7, alpha: 0.28 },
        { y: 126, thickness: 16, freq: 2, phase: 2.9, alpha: 0.24 }
      ];
      for (const cb of cloudBands) {
        for (let x = 0; x < w; x++) {
          const rad = (x / w) * Math.PI * 2;
          const topY = Math.round(cb.y + Math.sin(rad * cb.freq + cb.phase) * 4);
          const ridgeY = sampleAvilaRidgeY(x);
          if (topY < ridgeY + 6) continue;
          for (let dy = 0; dy < cb.thickness; dy++) {
            const py = topY + dy;
            const norm = dy / cb.thickness;
            const envelope = Math.sin(norm * Math.PI);
            const thresh = (BAYER_2X2[py & 1]![x & 1]! + 0.5) / 4;
            if (envelope * 0.9 > thresh * 0.72) {
              ctx.fillStyle =
                dy < cb.thickness * 0.45
                  ? hexToRgba(PALETTE.ASH_MOTE, cb.alpha)
                  : hexToRgba(SKY_TONES.MIST_BAND, cb.alpha * 0.85);
              ctx.fillRect(x, py, 1, 1);
            }
          }
        }
      }

      // 8. Secondary lower foothill mass
      for (let x = 0; x < w; x++) {
        const rad = (x / w) * Math.PI * 2;
        const footY = Math.round(
          132 + Math.sin(rad * 2 + 0.5) * 9 + Math.cos(rad * 3 - 0.7) * 5
        );
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(x, footY, 1, h - footY);
        ctx.fillStyle = PALETTE.CALIMA_MID;
        ctx.fillRect(x, footY, 1, 1);
      }
    });
  }

  /**
   * CAPA 2: Teleférico visible bajando la ladera norte (torres metálicas reticuladas,
   * cables en catenaria nítidos y 2 cabinas redondeadas colgando sobre la niebla) + Viaducto lejano partido.
   */
  private generateLayer2TelefericoAndFarViaduct(): void {
    const w = PANORAMA_W;
    const h = PANORAMA_H;
    this.createCanvas(LAYER_KEYS.TELEFERICO_FAR, w, h, (ctx) => {
      const drawPylon = (cx: number, topY: number, botY: number, halfBase: number): void => {
        // Crossarm & sheave wheels
        ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
        ctx.fillRect(cx - 20, topY + 3, 40, 3);
        ctx.fillRect(cx - 23, topY + 1, 6, 7);
        ctx.fillRect(cx + 17, topY + 1, 6, 7);
        // Mist-lit upper steel rim for clarity against the mountain
        ctx.fillStyle = PALETTE.ASH_MOTE;
        ctx.fillRect(cx - 20, topY + 2, 40, 1);

        // Tapered steel lattice legs + X-bracing
        const height = botY - topY;
        for (let y = topY + 6; y < botY; y++) {
          const t = (y - topY) / height;
          const spread = Math.round(4 + t * (halfBase - 4));
          ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
          ctx.fillRect(cx - spread, y, 2, 1);
          ctx.fillRect(cx + spread - 1, y, 2, 1);
          ctx.fillStyle = PALETTE.FOG_VEIL;
          ctx.fillRect(cx - spread, y, 1, 1);

          const local = (y - topY) % 13;
          if (local === 0) {
            ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
            ctx.fillRect(cx - spread, y, spread * 2, 1);
          } else {
            const frac = local / 13;
            const d1 = Math.round(-spread + frac * spread * 2);
            const d2 = Math.round(spread - frac * spread * 2);
            ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
            ctx.fillRect(cx + d1, y, 1, 1);
            ctx.fillRect(cx + d2, y, 1, 1);
          }
        }
      };

      const p1x = 166;
      const p1Top = 44;
      const p2x = 424;
      const p2Top = 76;
      drawPylon(p1x, p1Top, 168, 16);
      drawPylon(p2x, p2Top, 194, 15);

      // Seamless catenary cables wrapping [0, 600)
      const cableYAt = (x: number): number => {
        const wx = ((x % w) + w) % w;
        if (wx >= p1x && wx <= p2x) {
          const t = (wx - p1x) / (p2x - p1x);
          const linear = p1Top + 4 + (p2Top - p1Top) * t;
          const sag = Math.sin(t * Math.PI) * 26;
          return Math.round(linear + sag);
        }
        const dist = wx > p2x ? wx - p2x : wx + (w - p2x);
        const span = w - (p2x - p1x);
        const t = dist / span;
        const linear = p2Top + 4 + (p1Top - p2Top) * t;
        const sag = Math.sin(t * Math.PI) * 32;
        return Math.round(linear + sag);
      };

      for (let x = 0; x < w; x++) {
        const cy = cableYAt(x);
        // Dark traction wire + subtle cool sheen so cables read clearly over both sky and slope
        ctx.fillStyle = PALETTE.ABYSS_VOID;
        ctx.fillRect(x, cy, 1, 1);
        ctx.fillStyle = PALETTE.FOG_VEIL;
        ctx.fillRect(x, cy + 1, 1, 1);
        // Parallel haul cable
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(x, cy + 4, 1, 1);
      }

      // Rounded hanging gondolas (retro Caracas cable-car silhouette, zero branding)
      const drawGondola = (gx: number, scale: 'large' | 'small'): void => {
        const wireY = cableYAt(gx);
        const armH = scale === 'large' ? 11 : 8;
        const cw = scale === 'large' ? 18 : 13;
        const ch = scale === 'large' ? 13 : 10;
        const topY = wireY + armH;
        const leftX = gx - Math.floor(cw / 2);

        // Overhead carriage clamp + curved hanger arm
        ctx.fillStyle = PALETTE.ABYSS_VOID;
        ctx.fillRect(gx - 3, wireY - 1, 7, 3);
        ctx.fillRect(gx - 1, wireY + 2, 2, armH);
        ctx.fillStyle = PALETTE.ASH_MOTE;
        ctx.fillRect(gx - 2, wireY - 1, 5, 1);

        // Rounded cabin silhouette (beveled corners)
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(leftX + 2, topY, cw - 4, ch);
        ctx.fillRect(leftX + 1, topY + 1, cw - 2, ch - 2);
        ctx.fillRect(leftX, topY + 3, cw, ch - 5);

        // Mist rim on curved roof
        ctx.fillStyle = PALETTE.BONE_PALE;
        ctx.fillRect(leftX + 3, topY, cw - 6, 1);
        ctx.fillStyle = PALETTE.FOG_VEIL;
        ctx.fillRect(leftX + 1, topY + 1, cw - 2, 1);

        // Dark hollow panoramic windows
        ctx.fillStyle = PALETTE.ABYSS_VOID;
        if (scale === 'large') {
          ctx.fillRect(leftX + 2, topY + 3, 4, 4);
          ctx.fillRect(leftX + 7, topY + 3, 4, 4);
          ctx.fillRect(leftX + 12, topY + 3, 4, 4);
        } else {
          ctx.fillRect(leftX + 2, topY + 3, 3, 3);
          ctx.fillRect(leftX + 8, topY + 3, 3, 3);
        }

        // Weathered lower cabin band
        ctx.fillStyle = PALETTE.OXIDE_MID;
        ctx.fillRect(leftX + 1, topY + ch - 3, cw - 2, 2);
      };

      drawGondola(296, 'large');
      drawGondola(76, 'small');

      // Distant fractured concrete viaduct spanning the valley floor mist
      const viaY = 158;
      ctx.fillStyle = PALETTE.MIST_DEEP;
      ctx.fillRect(0, viaY, 356, 8);
      ctx.fillRect(408, viaY, w - 408, 8);
      ctx.fillStyle = PALETTE.FOG_VEIL;
      ctx.fillRect(0, viaY, 356, 1);
      ctx.fillRect(408, viaY, w - 408, 1);

      // Broken slab & exposed rebar
      ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
      ctx.fillRect(356, viaY + 1, 5, 5);
      ctx.fillRect(403, viaY + 2, 5, 5);
      ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(361 + i * 2, viaY + 2 + i, 2, 1);
        ctx.fillRect(399 - i, viaY + 3 + i, 2, 1);
      }

      const piers = [36, 134, 232, 326, 444, 542];
      for (const px of piers) {
        ctx.fillStyle = PALETTE.MIST_DEEP;
        ctx.fillRect(px - 2, viaY + 8, 16, 4);
        ctx.fillRect(px, viaY + 12, 12, h - viaY);
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(px + 8, viaY + 12, 4, h - viaY);
      }
    });
  }

  /**
   * CAPA 3: Skyline Inconfundible del Valle de Caracas:
   * - Laderas densas de Barrios Escalonados de Ladrillo Rojo (Petare / San Agustín vibe, 0 política):
   *   ladrillo terracota apagado (#4A2A22, #5D3429), techos de zinc grises, escalinatas zig-zag,
   *   tanques de agua en azoteas y unos pocos puntitos cálidos tenues de brasas/ventanas en la bruma.
   * - Torres Brutalistas Gemelas muy altas con costillas verticales marcadas, terrazas hundidas y pasarela aérea.
   * - Superbloque brutalista lateral con vegetación tropical colgante.
   */
  private generateLayer3ValleySkylineAndBarrios(): void {
    const w = PANORAMA_W;
    const h = PANORAMA_H;
    this.createCanvas(LAYER_KEYS.VALLEY_SKYLINE, w, h, (ctx) => {
      // 1. Dense Cascading Red-Brick Hillside Barrios climbing high up the valley flanks
      const drawBarrioHillside = (
        startX: number,
        endX: number,
        crestSide: 'left' | 'right'
      ): void => {
        // 7 dense overlapping terrace rows climbing from the foothills up the cerro
        for (let row = 0; row < 7; row++) {
          const baseY = 92 + row * 17;
          let cx = startX + (row % 2) * 4;
          while (cx < endX - 9) {
            const hash = ((cx * 41 + row * 83 + 17) >>> 0) % 100;
            const bw = 11 + (hash % 11);
            const bh = 16 + ((hash * 3) % 15);
            const slopeT = (cx - startX) / Math.max(1, endX - startX);
            const hillCurve =
              crestSide === 'left'
                ? Math.round(Math.pow(slopeT, 1.15) * 34)
                : Math.round(Math.pow(1 - slopeT, 1.15) * 34);
            const y = baseY + hillCurve - (hash % 6);

            // Desaturated terracotta red-brick walls (unmistakably Caracas!)
            const brickColor =
              row <= 1
                ? SKY_TONES.BARRIO_BRICK_DARK
                : hash % 5 === 0
                  ? SKY_TONES.BARRIO_BRICK_WARM
                  : hash % 2 === 0
                    ? SKY_TONES.BARRIO_BRICK_MID
                    : SKY_TONES.BARRIO_BRICK_DARK;
            ctx.fillStyle = brickColor;
            ctx.fillRect(cx, y, bw, h - y);

            // Concrete corner columns & brick face shading
            ctx.fillStyle = PALETTE.RUST_DEEP;
            ctx.fillRect(cx + bw - 3, y, 3, h - y);
            if (hash % 3 === 0) {
              ctx.fillStyle = PALETTE.BRUTAL_SLATE;
              ctx.fillRect(cx, y + 1, 1, Math.min(bh, h - y));
            }
            // Occasional weathered terracotta catch-light
            if (row >= 2 && hash % 4 === 0) {
              ctx.fillStyle = PALETTE.TERRACOTTA_DULL;
              ctx.fillRect(cx + 1, y + 2, 2, 5);
            }

            // Corrugated grey zinc roof plates (distinctive metallic rim)
            ctx.fillStyle = PALETTE.CONCRETE_MID;
            ctx.fillRect(cx - 1, y, bw + 2, 2);
            ctx.fillStyle = PALETTE.CONCRETE_EDGE;
            ctx.fillRect(cx, y, bw - 1, 1);

            // Rooftop cylindrical water tanks (classic Caracas hillside silhouette)
            if (hash % 3 === 1 && bw >= 13) {
              const tx = cx + 2 + (hash % 5);
              ctx.fillStyle = PALETTE.BRUTAL_SLATE;
              ctx.fillRect(tx, y - 4, 4, 4);
              ctx.fillStyle = PALETTE.WATER_SURFACE;
              ctx.fillRect(tx + 1, y - 4, 2, 3);
            }

            // Dark hollow unlit windows + very rare faint distant ember/oil-lamp specks in the mist
            for (let wy = y + 4; wy < Math.min(h - 4, y + bh - 2); wy += 6) {
              for (let wx = cx + 2; wx < cx + bw - 4; wx += 5) {
                const winHash = ((wx * 19 + wy * 37) >>> 0) % 97;
                if (row >= 1 && row <= 5 && winHash === 7) {
                  // Tiny dim ember/lamp pinpoint in the fog (never bright neon)
                  ctx.fillStyle = PALETTE.FIRE_DEEP;
                  ctx.fillRect(wx, wy, 2, 2);
                  ctx.fillStyle = PALETTE.LAMP_AMBER;
                  ctx.fillRect(wx, wy, 1, 1);
                } else {
                  ctx.fillStyle = PALETTE.ABYSS_VOID;
                  ctx.fillRect(wx, wy, 2, 3);
                }
              }
            }

            cx += bw - 1;
          }
        }

        // Narrow zigzagging concrete hillside staircases (escalinatas) cutting up the barrio
        const stairAnchorX =
          crestSide === 'left'
            ? Math.round(startX + (endX - startX) * 0.44)
            : Math.round(startX + (endX - startX) * 0.56);
        for (let step = 0; step < 34; step++) {
          const sx = stairAnchorX + Math.round(Math.sin(step * 0.32) * 6);
          const sy = 114 + step * 4;
          if (sy >= h) break;
          ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
          ctx.fillRect(sx - 1, sy, 6, 4);
          ctx.fillStyle = PALETTE.CONCRETE_EDGE;
          ctx.fillRect(sx, sy, 4, 1);
        }
      };

      // Expansive left and right hillside barrio cascades framing the Twin Towers
      drawBarrioHillside(58, 224, 'left');
      drawBarrioHillside(342, 536, 'right');

      // 2. Towering Twin Ribbed Brutalist Towers (center valley icon, zero logos)
      const drawBrutalistTwinTower = (
        x: number,
        topY: number,
        tw: number,
        hasSpire: boolean
      ): void => {
        const th = h - topY;
        // Monolithic concrete core
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(x, topY, tw, th);
        // Mist-lit western facade
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(x, topY, tw - 9, th);

        // Stepped mechanical crown & communications mast
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(x + 5, topY - 8, tw - 10, 8);
        ctx.fillStyle = PALETTE.CONCRETE_EDGE;
        ctx.fillRect(x + 5, topY - 8, tw - 10, 1);
        if (hasSpire) {
          ctx.fillStyle = PALETTE.CONCRETE_EDGE;
          ctx.fillRect(x + Math.floor(tw / 2), topY - 22, 1, 14);
          ctx.fillRect(x + Math.floor(tw / 2) - 2, topY - 13, 5, 1);
        }

        // Bold vertical concrete structural ribs (costillas verticales)
        for (let rx = x + 2; rx < x + tw - 2; rx += 5) {
          ctx.fillStyle = rx < x + tw - 9 ? PALETTE.CONCRETE_MID : PALETTE.BRUTAL_SLATE;
          ctx.fillRect(rx, topY, 2, th);
          ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
          ctx.fillRect(rx + 2, topY + 2, 1, th - 2);
        }

        // Deep recessed terrace/mechanical floors + dense hollow window grid
        for (let wy = topY + 6; wy < h - 18; wy += 6) {
          const isRecessedTerrace = (wy - topY) % 36 === 0;
          if (isRecessedTerrace) {
            ctx.fillStyle = PALETTE.ABYSS_VOID;
            ctx.fillRect(x + 1, wy, tw - 2, 5);
            ctx.fillStyle = PALETTE.CONCRETE_EDGE;
            ctx.fillRect(x, wy - 1, tw, 1);
          } else {
            ctx.fillStyle = PALETTE.ABYSS_VOID;
            for (let wx = x + 4; wx < x + tw - 4; wx += 5) {
              ctx.fillRect(wx, wy, 2, 3);
            }
          }
        }

        // Crisp parapet edge highlight
        ctx.fillStyle = PALETTE.CONCRETE_EDGE;
        ctx.fillRect(x, topY, tw - 5, 1);
      };

      const twinLeftX = 232;
      const twinRightX = 286;
      drawBrutalistTwinTower(twinLeftX, 46, 40, true);
      drawBrutalistTwinTower(twinRightX, 50, 40, false);

      // Iconic elevated skybridge linking the twin towers
      ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
      ctx.fillRect(twinLeftX + 40, 114, twinRightX - (twinLeftX + 40), 9);
      ctx.fillStyle = PALETTE.CONCRETE_EDGE;
      ctx.fillRect(twinLeftX + 40, 114, twinRightX - (twinLeftX + 40), 1);
      ctx.fillStyle = PALETTE.CONCRETE_MID;
      ctx.fillRect(twinLeftX + 40, 115, twinRightX - (twinLeftX + 40), 1);
      ctx.fillStyle = PALETTE.ABYSS_VOID;
      for (let bx = twinLeftX + 42; bx < twinRightX - 2; bx += 4) {
        ctx.fillRect(bx, 117, 2, 3);
      }

      // 3. Modernist Brutalist Superbloque slabs wrapping the outer panorama seam (x: 0..56 & 538..600)
      const superblocks: readonly { x: number; y: number; bw: number }[] = [
        { x: 0, y: 82, bw: 56 },
        { x: 538, y: 80, bw: 62 }
      ];
      for (const sb of superblocks) {
        const sh = h - sb.y;
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(sb.x, sb.y, sb.bw, sh);
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(sb.x, sb.y, sb.bw - 8, sh);
        ctx.fillStyle = PALETTE.CONCRETE_EDGE;
        ctx.fillRect(sb.x, sb.y, sb.bw, 1);

        // Horizontal balcony bands & dark hollow apartments
        for (let by = sb.y + 8; by < h - 20; by += 11) {
          ctx.fillStyle = PALETTE.CONCRETE_MID;
          ctx.fillRect(sb.x + 2, by + 6, sb.bw - 4, 2);
          ctx.fillStyle = PALETTE.ABYSS_VOID;
          for (let bx = sb.x + 4; bx < sb.x + sb.bw - 8; bx += 10) {
            ctx.fillRect(bx, by, 7, 6);
          }
        }

        // Tropical creeping vines spilling from broken balconies
        ctx.fillStyle = PALETTE.MOSS_SHADOW;
        ctx.fillRect(sb.x + 6, sb.y + 2, 16, 6);
        ctx.fillStyle = PALETTE.LICHEN_DARK;
        ctx.fillRect(sb.x + 8, sb.y + 6, 3, 24);
        ctx.fillRect(sb.x + 17, sb.y + 5, 2, 16);
        ctx.fillStyle = PALETTE.TROPIC_DAMP;
        ctx.fillRect(sb.x + 9, sb.y + 11, 1, 10);
      }
    });
  }

  /**
   * CAPA 4: Infraestructura Media Caraqueña:
   * - Distribuidor / viaducto curvo elevado de concreto con pilares acanalados altos
   * - Pasarela peatonal metálica oxidada en celosía sobre el canal
   * - Siluetas de árboles tropicales y palmas (chaguaramos/palmas reales) reclamando el borde del concreto
   * - Postes inclinados con marañas de cables eléctricos
   */
  private generateLayer4MidgroundInfrastructure(): void {
    const w = PANORAMA_W;
    const h = PANORAMA_H;
    this.createCanvas(LAYER_KEYS.MIDGROUND_INFRA, w, h, (ctx) => {
      // 1. Classic Caracas Rusted Steel Lattice Pedestrian Footbridge (Pasarela Peatonal en Celosía)
      const bridgeX0 = 332;
      const bridgeX1 = 532;
      const bridgeTopY = 116;
      const bridgeH = 19;
      const bridgeBotY = bridgeTopY + bridgeH;

      // Support stair towers
      for (const tx of [bridgeX0 - 12, bridgeX1]) {
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(tx, bridgeTopY - 2, 12, h - bridgeTopY);
        ctx.fillStyle = PALETTE.RUST_DEEP;
        ctx.fillRect(tx + 2, bridgeTopY + 4, 8, h - bridgeTopY);
        ctx.fillStyle = PALETTE.OXIDE_MID;
        for (let sy = bridgeTopY + 14; sy < h - 16; sy += 12) {
          ctx.fillRect(tx + 2, sy, 8, 2);
        }
      }

      // Rusted corrugated roof & bottom steel deck beam
      ctx.fillStyle = PALETTE.RUST_DEEP;
      ctx.fillRect(bridgeX0, bridgeTopY, bridgeX1 - bridgeX0, 3);
      ctx.fillRect(bridgeX0, bridgeBotY - 3, bridgeX1 - bridgeX0, 4);
      ctx.fillStyle = PALETTE.TERRACOTTA_DULL;
      ctx.fillRect(bridgeX0, bridgeTopY, bridgeX1 - bridgeX0, 1);
      ctx.fillStyle = PALETTE.OXIDE_MID;
      ctx.fillRect(bridgeX0, bridgeBotY - 3, bridgeX1 - bridgeX0, 1);

      // Crisp X-truss iron lattice bays
      const bay = 12;
      for (let bx = bridgeX0; bx < bridgeX1; bx += bay) {
        ctx.fillStyle = PALETTE.RUST_DEEP;
        ctx.fillRect(bx, bridgeTopY + 3, 2, bridgeH - 6);
        for (let i = 0; i < bay; i++) {
          const dy = Math.round((i / bay) * (bridgeH - 6));
          ctx.fillStyle = PALETTE.OXIDE_MID;
          ctx.fillRect(bx + i, bridgeTopY + 3 + dy, 1, 1);
          ctx.fillStyle = PALETTE.BRICK_SHADOW;
          ctx.fillRect(bx + i, bridgeBotY - 4 - dy, 1, 1);
        }
      }

      // 2. Curved Brutalist Elevated Highway / Distribuidor (seamless across 600px)
      const deckYAt = (x: number): number => {
        const rad = (x / w) * Math.PI * 2;
        return Math.round(166 - Math.sin(rad) * 11 - Math.cos(rad * 2) * 3);
      };

      const pierXs = [52, 174, 294, 424, 548];
      for (const px of pierXs) {
        const dy = deckYAt(px);
        // Flared T-capital
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(px - 10, dy + 10, 36, 6);
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(px - 8, dy + 10, 26, 4);
        // Tall fluted concrete column
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(px, dy + 16, 16, h - dy);
        ctx.fillStyle = PALETTE.CONCRETE_MID;
        ctx.fillRect(px + 2, dy + 16, 3, h - dy);
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(px + 7, dy + 16, 3, h - dy);
        ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
        ctx.fillRect(px + 13, dy + 16, 3, h - dy);
      }

      for (let x = 0; x < w; x++) {
        const dy = deckYAt(x);
        // Seismic fracture notch with exposed rebar
        if (x >= 234 && x <= 244) {
          if (x % 2 === 0) {
            ctx.fillStyle = PALETTE.OXIDE_MID;
            ctx.fillRect(x, dy + 3, 1, 3);
          }
          continue;
        }
        ctx.fillStyle = PALETTE.CONCRETE_EDGE;
        ctx.fillRect(x, dy, 1, 1);
        ctx.fillStyle = PALETTE.CONCRETE_MID;
        ctx.fillRect(x, dy + 1, 1, 3);
        ctx.fillStyle = PALETTE.BRUTAL_SLATE;
        ctx.fillRect(x, dy + 4, 1, 5);
        ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
        ctx.fillRect(x, dy + 9, 1, 3);
      }

      // 3. Tropical Palms (Chaguaramos) & Broad-Canopy Valley Trees reclaiming the concrete canal edge
      const drawPalm = (px: number, baseY: number, trunkH: number, lean: number): void => {
        const topX = px + lean;
        const topY = baseY - trunkH;
        // Slightly curved palm trunk
        for (let i = 0; i <= trunkH; i++) {
          const t = i / Math.max(1, trunkH);
          const tx = Math.round(px + lean * t * t);
          const ty = baseY - i;
          ctx.fillStyle = PALETTE.MOSS_SHADOW;
          ctx.fillRect(tx, ty, 3, 1);
          ctx.fillStyle = PALETTE.LICHEN_DARK;
          ctx.fillRect(tx, ty, 1, 1);
        }
        // Arching tropical palm fronds (silhouette in damp forest greens)
        const fronds: readonly { dx: number; dy: number; drop: number }[] = [
          { dx: -16, dy: -5, drop: 7 },
          { dx: -12, dy: -10, drop: 5 },
          { dx: -4, dy: -12, drop: 3 },
          { dx: 6, dy: -12, drop: 3 },
          { dx: 13, dy: -9, drop: 5 },
          { dx: 17, dy: -4, drop: 7 }
        ];
        for (const f of fronds) {
          const steps = 12;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const fx = Math.round(topX + f.dx * t);
            const fy = Math.round(topY + f.dy * t + f.drop * t * t);
            ctx.fillStyle = s % 3 === 0 ? PALETTE.TROPIC_DAMP : PALETTE.LICHEN_DARK;
            ctx.fillRect(fx, fy, 2, 2);
            if (s > 3) {
              ctx.fillStyle = PALETTE.MOSS_SHADOW;
              ctx.fillRect(fx, fy + 2, 1, 2);
            }
          }
        }
      };

      const drawTropicalCanopy = (cx: number, baseY: number, radiusX: number, radiusY: number): void => {
        // Trunk
        ctx.fillStyle = PALETTE.MOSS_SHADOW;
        ctx.fillRect(cx - 2, baseY - 14, 4, 16);
        // Organic layered foliage crown
        for (let dy = -radiusY; dy <= radiusY; dy++) {
          for (let dx = -radiusX; dx <= radiusX; dx++) {
            const nx = dx / radiusX;
            const ny = dy / radiusY;
            const d2 = nx * nx + ny * ny;
            const wobble = Math.sin(dx * 0.55 + dy * 0.3) * 0.14;
            if (d2 + wobble <= 1) {
              const py = baseY - 14 + dy;
              ctx.fillStyle =
                dy < -radiusY * 0.35
                  ? PALETTE.TROPIC_DAMP
                  : dy < radiusY * 0.25
                    ? PALETTE.LICHEN_DARK
                    : PALETTE.MOSS_SHADOW;
              ctx.fillRect(cx + dx, py, 1, 1);
            }
          }
        }
      };

      drawPalm(82, 212, 46, -4);
      drawPalm(98, 214, 38, 5);
      drawPalm(312, 214, 48, 3);
      drawPalm(518, 212, 42, -5);
      drawTropicalCanopy(22, 214, 18, 12);
      drawTropicalCanopy(210, 214, 22, 14);
      drawTropicalCanopy(388, 214, 20, 12);
      drawTropicalCanopy(576, 214, 18, 13);

      // 4. Leaning Utility Poles + Tangled Electrical Cable Bundles
      const poles: readonly { x: number; topY: number }[] = [
        { x: 118, topY: 98 },
        { x: 266, topY: 102 },
        { x: 562, topY: 98 }
      ];
      for (const p of poles) {
        ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
        ctx.fillRect(p.x, p.topY, 3, h - p.topY);
        ctx.fillStyle = PALETTE.CONCRETE_MID;
        ctx.fillRect(p.x, p.topY, 1, h - p.topY);
        ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
        ctx.fillRect(p.x - 9, p.topY + 6, 21, 2);
        ctx.fillRect(p.x - 7, p.topY + 13, 17, 2);
        // Cylindrical transformer drum
        ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
        ctx.fillRect(p.x + 3, p.topY + 18, 5, 9);
        ctx.fillStyle = PALETTE.CONCRETE_MID;
        ctx.fillRect(p.x + 4, p.topY + 18, 2, 8);
      }

      const drawCableSpan = (x0: number, y0: number, x1: number, y1: number, sag: number): void => {
        const span = x1 > x0 ? x1 - x0 : x1 + w - x0;
        for (let i = 0; i <= span; i++) {
          const t = i / Math.max(1, span);
          const x = (x0 + i) % w;
          const y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag);
          ctx.fillStyle = PALETTE.TUNNEL_SHADOW;
          ctx.fillRect(x, y, 1, 1);
        }
      };

      drawCableSpan(118, 105, 266, 109, 17);
      drawCableSpan(118, 112, 266, 116, 24);
      drawCableSpan(266, 109, 332, 118, 11);
      drawCableSpan(532, 118, 562, 105, 8);
      drawCableSpan(562, 105, 118, 105, 21);

      // 5. Canal concrete embankment lip & rusted cyclone-fence posts
      ctx.fillStyle = PALETTE.WET_CONCRETE_DARK;
      ctx.fillRect(0, 212, w, h - 212);
      ctx.fillStyle = PALETTE.BRUTAL_SLATE;
      ctx.fillRect(0, 212, w, 2);
      ctx.fillStyle = PALETTE.RUST_DEEP;
      for (let fx = 14; fx < w; fx += 28) {
        ctx.fillRect(fx, 202, 2, 10);
      }
      ctx.fillStyle = hexToRgba(PALETTE.OXIDE_MID, 0.45);
      ctx.fillRect(0, 205, w, 1);
    });
  }

  /**
   * CAPA 5: Niebla Baja de Calima deslizándose sobre el canal fluvial.
   */
  private generateLayer5LowMist(): void {
    const w = 512;
    const h = 110;
    this.createCanvas(LAYER_KEYS.LOW_MIST, w, h, (ctx) => {
      for (let x = 0; x < w; x++) {
        const t = (x / w) * Math.PI * 2;
        const crest = Math.round(24 + Math.sin(t * 2) * 12 + Math.cos(t * 5) * 6);
        for (let y = crest; y < h; y++) {
          const vertNorm = (y - crest) / Math.max(1, h - crest);
          const fade = Math.sin(vertNorm * Math.PI);
          const thresh = (BAYER_2X2[y & 1]![x & 1]! + 0.5) / 4;
          if (fade * 0.8 > thresh * 0.74) {
            ctx.fillStyle =
              y < crest + 26
                ? hexToRgba(PALETTE.FOG_VEIL, 0.22)
                : hexToRgba(PALETTE.CALIMA_MID, 0.2);
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    });
  }

  /**
   * CAPA 6: Siluetas de Primer Plano (estrictamente en el borde superior Y < 26 y borde inferior Y > 258
   * para enmarcar sin obstruir jamás la zona jugable Y = 48..205 ni el agua).
   */
  private generateLayer6ForegroundSilhouettes(): void {
    const w = PANORAMA_W;
    const h = PANORAMA_H;
    this.createCanvas(LAYER_KEYS.FOREGROUND, w, h, (ctx) => {
      ctx.fillStyle = PALETTE.ABYSS_VOID;
      ctx.fillRect(28, 0, 114, 8);
      ctx.fillRect(46, 8, 12, 12);
      ctx.fillRect(356, 0, 142, 7);
      ctx.fillRect(440, 7, 11, 13);

      // Dangling tropical aerial roots along ceiling edge
      ctx.fillStyle = PALETTE.MOSS_SHADOW;
      ctx.fillRect(68, 8, 2, 14);
      ctx.fillRect(74, 8, 1, 10);
      ctx.fillRect(418, 7, 2, 15);
      ctx.fillRect(424, 7, 1, 11);

      // Overhead cables strictly near top edge
      ctx.fillStyle = PALETTE.ABYSS_VOID;
      for (let x = 138; x < 360; x++) {
        const sag = Math.round(Math.sin(((x - 138) / 222) * Math.PI) * 16);
        ctx.fillRect(x, 4 + sag, 1, 2);
      }
      for (let x = 494; x < w + 30; x++) {
        const t = (x - 494) / 136;
        const sag = Math.round(Math.sin(t * Math.PI) * 13);
        ctx.fillRect(x % w, 3 + sag, 1, 1);
      }

      // Subtle bottom edge rusted railing stubs (Y >= 258 only)
      ctx.fillStyle = PALETTE.ABYSS_VOID;
      for (let rx = 24; rx < w; rx += 96) {
        ctx.fillRect(rx, 258, 3, 12);
        ctx.fillRect(rx + 42, 261, 2, 9);
      }
      ctx.fillRect(0, 266, w, 4);
    });
  }

  private createLayers(w: number, h: number): void {
    const makeTile = (key: string, y: number, tileH: number, depth: number): Phaser.GameObjects.TileSprite => {
      const sprite = this.scene.add.tileSprite(0, y, w, tileH, key);
      sprite.setOrigin(0, 0);
      sprite.setScrollFactor(0, 0);
      sprite.setDepth(depth);
      return sprite;
    };

    this.skyMountain = makeTile(LAYER_KEYS.SKY_MOUNTAIN, 0, h, RENDER_DEPTHS.PARALLAX_SKY);
    this.telefericoFar = makeTile(LAYER_KEYS.TELEFERICO_FAR, 0, h, RENDER_DEPTHS.PARALLAX_SKY + 1);
    this.valleySkyline = makeTile(LAYER_KEYS.VALLEY_SKYLINE, 0, h, RENDER_DEPTHS.PARALLAX_DISTANT);
    this.midgroundInfra = makeTile(LAYER_KEYS.MIDGROUND_INFRA, 0, h, RENDER_DEPTHS.PARALLAX_MID);
    this.lowMist = makeTile(LAYER_KEYS.LOW_MIST, h - 118, 110, RENDER_DEPTHS.PARALLAX_MIST);
    this.foreground = makeTile(LAYER_KEYS.FOREGROUND, 0, h, RENDER_DEPTHS.FOREGROUND_SILHOUETTES);
    this.foreground.setAlpha(0.72);
  }

  /**
   * 1.0 = brecha abierta (El Canal Hondo / Andén Sumergido), ~0.32-0.34 = bóvedas subterráneas / intro.
   */
  setOpenSkyVisibility(targetAlpha: number): void {
    this.targetOpenSkyAlpha = Math.max(0.22, Math.min(1, targetAlpha));
  }

  update(cameraScrollX: number, cameraScrollY: number, dtSec: number): void {
    this.mistTime += dtSec;

    const lerpRate = Math.min(1, dtSec * 3.5);
    this.currentOpenSkyAlpha += (this.targetOpenSkyAlpha - this.currentOpenSkyAlpha) * lerpRate;

    // Keep Caracas skyline clearly readable even in intro (0.32) and monumental in S03/S07 (1.0)
    const skyAlpha = Math.min(1, 0.34 + this.currentOpenSkyAlpha * 0.66);
    const farAlpha = Math.min(1, 0.28 + this.currentOpenSkyAlpha * 0.72);
    const skylineAlpha = Math.min(1, 0.32 + this.currentOpenSkyAlpha * 0.68);
    const midAlpha = Math.min(1, 0.38 + this.currentOpenSkyAlpha * 0.62);

    this.skyMountain.tilePositionX = Math.round(cameraScrollX * 0.04);
    this.skyMountain.tilePositionY = Math.round(cameraScrollY * 0.015);
    this.skyMountain.setAlpha(skyAlpha);

    this.telefericoFar.tilePositionX = Math.round(cameraScrollX * 0.1);
    this.telefericoFar.tilePositionY = Math.round(cameraScrollY * 0.04);
    this.telefericoFar.setAlpha(farAlpha);

    this.valleySkyline.tilePositionX = Math.round(cameraScrollX * 0.2);
    this.valleySkyline.tilePositionY = Math.round(cameraScrollY * 0.08);
    this.valleySkyline.setAlpha(skylineAlpha);

    this.midgroundInfra.tilePositionX = Math.round(cameraScrollX * 0.36);
    this.midgroundInfra.tilePositionY = Math.round(cameraScrollY * 0.15);
    this.midgroundInfra.setAlpha(midAlpha);

    this.lowMist.tilePositionX = Math.round(cameraScrollX * 0.48 + this.mistTime * 9);
    this.lowMist.setAlpha(0.5 + this.currentOpenSkyAlpha * 0.5);

    this.foreground.tilePositionX = Math.round(cameraScrollX * 1.15);
  }

  resize(width: number, height: number): void {
    this.skyMountain.setSize(width, height);
    this.telefericoFar.setSize(width, height);
    this.valleySkyline.setSize(width, height);
    this.midgroundInfra.setSize(width, height);
    this.lowMist.setSize(width, 110);
    this.lowMist.setY(height - 118);
    this.foreground.setSize(width, height);
  }

  destroy(): void {
    this.skyMountain.destroy();
    this.telefericoFar.destroy();
    this.valleySkyline.destroy();
    this.midgroundInfra.destroy();
    this.lowMist.destroy();
    this.foreground.destroy();
  }
}
