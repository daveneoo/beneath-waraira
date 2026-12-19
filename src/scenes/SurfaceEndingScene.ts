import Phaser from 'phaser';
import { gameServices } from '../entities/GameServices';
import { PALETTE, PALETTE_INT } from '../rendering/Palette';
import { PlaytestSurveyOverlay } from '../ui/PlaytestSurveyOverlay';
import { SCENE_KEYS } from './BootScene';

interface EndingAsh {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  ember: boolean;
}

interface SmokePlume {
  x: number;
  y: number;
  phase: number;
  height: number;
}

/**
 * Fase 6 · La superficie — Cinemática de 35 segundos ("Lantern Above Ashen Caracas").
 * 10 planos pixel-art independientes (480x270 nearest-neighbor, reloj independiente de FPS),
 * sin zoom sobre PNG plano, preservando encuadre 16:9 (personaje, Torres Parque Central, Humboldt).
 */
export class SurfaceEndingScene extends Phaser.Scene {
  private elapsedSec = 0;
  private finished = false;
  private skippedToEnd = false;

  private cloudsImg!: Phaser.GameObjects.TileSprite;
  private warairaImg!: Phaser.GameObjects.Image;
  private farCityImg!: Phaser.GameObjects.Image;
  private towersImg!: Phaser.GameObjects.Image;
  private nearCityImg!: Phaser.GameObjects.Image;
  private fgStairsImg!: Phaser.GameObjects.Image;

  private smokeGfx!: Phaser.GameObjects.Graphics;
  private charGfx!: Phaser.GameObjects.Graphics;
  private ashGfx!: Phaser.GameObjects.Graphics;
  private fadeGfx!: Phaser.GameObjects.Graphics;

  private captionText!: Phaser.GameObjects.Text;
  private titleText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;

  private overlayEl: HTMLDivElement | null = null;
  private skipBtnEl: HTMLButtonElement | null = null;
  private readonly survey = new PlaytestSurveyOverlay();
  private readonly ashPool: EndingAsh[] = [];
  private readonly smokePlumes: SmokePlume[] = [
    { x: 142, y: 162, phase: 0.2, height: 22 },
    { x: 288, y: 148, phase: 1.7, height: 18 },
    { x: 448, y: 155, phase: 3.1, height: 26 }
  ];

  private readonly baseW = 480;
  private readonly baseH = 270;

  constructor() {
    super({ key: SCENE_KEYS.SURFACE_ENDING });
  }

  public create(): void {
    this.elapsedSec = 0;
    this.finished = false;
    this.skippedToEnd = false;

    const vw = this.scale.width;
    const vh = this.scale.height;
    const offsetX = Math.round((vw - this.baseW) * 0.5);
    const offsetY = Math.round((vh - this.baseH) * 0.5);

    this.cameras.main.setBackgroundColor(PALETTE_INT.ABYSS_VOID);

    // Hide HUD, touch controls & fade boss music down to summit wind only
    gameServices.input.setTouchControlsVisible(false);
    gameServices.input.setKeyboardEnabled(false);
    gameServices.setUtilityBarVisible(true);
    gameServices.audio.setBossMusicState('off');
    gameServices.audio.setAcousticZone('canal');
    gameServices.audio.setLampState(true);
    gameServices.audio.setBarrelProximity(0);

    this.generateLayeredTextures();

    // Planes 1-2: Orange horizon sky + drifting blue-grey clouds
    this.add
      .image(offsetX, offsetY, 'ending_sky')
      .setOrigin(0, 0)
      .setDepth(1);
    this.cloudsImg = this.add
      .tileSprite(offsetX, offsetY, this.baseW, 110, 'ending_clouds')
      .setOrigin(0, 0)
      .setDepth(2);

    // Plane 3: Waraira ash-dusted ridge + Hotel Humboldt on crest
    this.warairaImg = this.add
      .image(offsetX, offsetY, 'ending_waraira')
      .setOrigin(0, 0)
      .setDepth(3);

    // Planes 4-6: Distant valley city, Parque Central Twin Towers, nearer hillside buildings
    this.farCityImg = this.add
      .image(offsetX, offsetY, 'ending_far_city')
      .setOrigin(0, 0)
      .setDepth(4);
    this.towersImg = this.add
      .image(offsetX, offsetY, 'ending_towers')
      .setOrigin(0, 0)
      .setDepth(5);
    this.nearCityImg = this.add
      .image(offsetX, offsetY, 'ending_near_city')
      .setOrigin(0, 0)
      .setDepth(6);

    // Plane 7: Haze & rising isolated smoke plumes
    this.smokeGfx = this.add.graphics().setDepth(7);

    // Plane 8: Foreground broken station stairs, red tile stripe, rusted railing & rebar
    this.fgStairsImg = this.add
      .image(offsetX, offsetY, 'ending_fg_stairs')
      .setOrigin(0, 0)
      .setDepth(8);

    // Plane 9: Protagonist at left third overlooking valley (breathing, red scarf, warm lantern)
    this.charGfx = this.add.graphics().setDepth(9);

    // Plane 10: Coherent drifting ash & sparse warm embers
    this.ashGfx = this.add.graphics().setDepth(10);
    this.initAshPool();

    // Blackout / fade-to-black veil (28-35s)
    this.fadeGfx = this.add.graphics().setDepth(15);

    // Letterbox bars if viewport > 480x270 (preserves exact 16:9 composition)
    if (offsetX > 0) {
      const pillar = this.add.graphics().setDepth(20);
      pillar.fillStyle(PALETTE_INT.ABYSS_VOID, 1);
      pillar.fillRect(0, 0, offsetX, vh);
      pillar.fillRect(offsetX + this.baseW, 0, vw - (offsetX + this.baseW), vh);
    }

    const cx = Math.round(vw * 0.5);
    const cy = Math.round(vh * 0.5);

    this.captionText = this.add
      .text(cx, offsetY + this.baseH - 32, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '11px',
        color: PALETTE.BONE_PALE,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 3,
        align: 'center',
        wordWrap: { width: this.baseW - 60 }
      })
      .setOrigin(0.5, 0.5)
      .setDepth(16)
      .setAlpha(0)
      .setResolution(2);

    this.titleText = this.add
      .text(cx, cy - 12, 'BENEATH WARAIRA', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '20px',
        fontStyle: 'bold',
        letterSpacing: 4,
        color: PALETTE.FIRE_GOLD,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 3
      })
      .setOrigin(0.5, 0.5)
      .setDepth(17)
      .setAlpha(0)
      .setResolution(2);

    this.subtitleText = this.add
      .text(cx, cy + 12, 'Ceniza en el Valle', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '10px',
        fontStyle: 'italic',
        letterSpacing: 2,
        color: PALETTE.BONE_PALE
      })
      .setOrigin(0.5, 0.5)
      .setDepth(17)
      .setAlpha(0)
      .setResolution(2);

    this.mountSkipButton();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
  }

  public override update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    if (!this.skippedToEnd) {
      this.elapsedSec += dtSec;
    }

    const t = this.elapsedSec;
    const vw = this.scale.width;
    const vh = this.scale.height;
    const ox = Math.round((vw - this.baseW) * 0.5);
    const oy = Math.round((vh - this.baseH) * 0.5);

    // 0-5s: complete climb; 5-12s: smooth camera pull-back revealing panoramic Caracas; 12-18s: reference still frame
    const revealProgress = Phaser.Math.Clamp((t - 5) / 7, 0, 1);
    const easedReveal = 1 - Math.pow(1 - revealProgress, 3);
    const panOffset = (1 - easedReveal) * 26;

    this.cloudsImg.tilePositionX += dtSec * 3.5;
    this.warairaImg.setPosition(ox + Math.round(panOffset * 0.12), oy);
    this.farCityImg.setPosition(ox + Math.round(panOffset * 0.35), oy);
    this.towersImg.setPosition(ox + Math.round(panOffset * 0.55), oy);
    this.nearCityImg.setPosition(ox + Math.round(panOffset * 0.78), oy);
    this.fgStairsImg.setPosition(ox + Math.round(panOffset * 1.15), oy);

    this.drawSmokePlumes(ox + Math.round(panOffset * 0.45), oy, t);
    this.drawProtagonist(ox + Math.round(panOffset * 1.15), oy, t);
    this.updateAndDrawAsh(ox, oy, dtSec);

    // Timed script (exact literal lines, zero quotes)
    let fadeAlpha = 0;
    if (t < 1.5) {
      fadeAlpha = 1 - t / 1.5;
    } else if (t >= 28 && t < 31) {
      fadeAlpha = (t - 28) / 3;
    } else if (t >= 31) {
      fadeAlpha = 1;
    }

    this.fadeGfx.clear();
    if (fadeAlpha > 0.01) {
      this.fadeGfx.fillStyle(PALETTE_INT.ABYSS_VOID, Math.min(1, fadeAlpha));
      this.fadeGfx.fillRect(0, 0, vw, vh);
    }

    if (t >= 18 && t < 22) {
      this.captionText.setText('El valle había olvidado nuestros nombres.');
      const a = t < 19 ? t - 18 : t > 21 ? 22 - t : 1;
      this.captionText.setAlpha(Phaser.Math.Clamp(a, 0, 1));
    } else if (t >= 24 && t < 28) {
      this.captionText.setText('La montaña todavía los recordaba.');
      const a = t < 25 ? t - 24 : t > 27 ? 28 - t : 1;
      this.captionText.setAlpha(Phaser.Math.Clamp(a, 0, 1));
    } else {
      this.captionText.setAlpha(0);
    }

    if (t >= 31) {
      const titleAlpha = Phaser.Math.Clamp((t - 31) / 1.4, 0, 1);
      this.titleText.setAlpha(titleAlpha);
      this.subtitleText.setAlpha(titleAlpha * 0.88);
    } else {
      this.titleText.setAlpha(0);
      this.subtitleText.setAlpha(0);
    }

    if (t >= 35 && !this.finished) {
      this.finished = true;
      this.unmountSkipButton();
      this.mountEndOverlay();
    }
  }

  private drawSmokePlumes(ox: number, oy: number, t: number): void {
    const g = this.smokeGfx;
    g.clear();
    for (const p of this.smokePlumes) {
      for (let i = 0; i < 6; i++) {
        const prog = ((t * 0.22 + p.phase + i * 0.17) % 1);
        const sx = Math.round(ox + p.x + prog * 14 + Math.sin(t * 1.4 + i) * 2);
        const sy = Math.round(oy + p.y - prog * p.height);
        const r = 1 + Math.round(prog * 3);
        g.fillStyle(0x88939e, (1 - prog) * 0.26);
        g.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
      // Faint distant ember pinpoint at base
      g.fillStyle(PALETTE_INT.LAMP_AMBER, 0.55 + Math.sin(t * 5 + p.phase) * 0.2);
      g.fillRect(ox + p.x, oy + p.y, 2, 1);
    }
  }

  private drawProtagonist(ox: number, oy: number, t: number): void {
    const g = this.charGfx;
    g.clear();

    // 0-4.2s: walks up last steps onto the broken overlook ledge (106, 224)
    const walkProg = Phaser.Math.Clamp(t / 4.2, 0, 1);
    const feetX = Math.round(ox + Phaser.Math.Linear(52, 114, walkProg));
    const feetY = Math.round(oy + Phaser.Math.Linear(248, 224, walkProg));
    const walking = walkProg < 1;
    const breath = walking ? Math.round(Math.sin(t * 10)) : Math.sin(t * 2.1) > 0.4 ? -1 : 0;

    // Warm irregular amber lantern glow on broken concrete floor
    const flicker = 0.24 + Math.sin(t * 9.5) * 0.04 + Math.cos(t * 16) * 0.02;
    g.fillStyle(PALETTE_INT.LAMP_AMBER, flicker);
    g.fillEllipse(feetX + 8, feetY + 2, 42, 12);
    g.fillStyle(PALETTE_INT.FIRE_GOLD, flicker * 1.2);
    g.fillEllipse(feetX + 8, feetY + 2, 20, 6);

    // Boots & dark legs
    const stepL = walking ? Math.round(Math.sin(t * 10) * 2) : 0;
    g.fillStyle(0x111317, 1);
    g.fillRect(feetX - 5, feetY - 11 + stepL, 4, 11 - stepL);
    g.fillRect(feetX + 1, feetY - 11 - stepL, 4, 11 + stepL);

    // Coat & weathered backpack (facing away toward Caracas)
    g.fillStyle(0x272f38, 1);
    g.fillRect(feetX - 7, feetY - 26 + breath, 14, 16);
    g.fillStyle(0x181e24, 1);
    g.fillRect(feetX - 7, feetY - 26 + breath, 3, 16);
    g.fillStyle(0x6c5b4b, 1); // backpack
    g.fillRect(feetX - 5, feetY - 24 + breath, 9, 11);
    g.fillStyle(0x4b3d31, 1);
    g.fillRect(feetX - 5, feetY - 19 + breath, 9, 2);

    // Flowing red-rust scarf blowing to the left in coherent summit wind
    const wave1 = Math.round(Math.sin(t * 5.2) * 2);
    const wave2 = Math.round(Math.sin(t * 5.2 - 1.1) * 3);
    g.fillStyle(0x9a2c26, 1);
    g.fillRect(feetX - 6, feetY - 27 + breath, 12, 3);
    g.fillRect(feetX - 15, feetY - 26 + breath + wave1, 10, 3);
    g.fillRect(feetX - 24, feetY - 25 + breath + wave2, 10, 2);
    g.fillStyle(0xc63f35, 1);
    g.fillRect(feetX - 14, feetY - 26 + breath + wave1, 8, 1);

    // Tousled dark hair silhouette
    g.fillStyle(0x0c0e12, 1);
    g.fillRect(feetX - 5, feetY - 35 + breath, 10, 8);
    g.fillRect(feetX - 6, feetY - 33 + breath, 2, 4);
    g.fillRect(feetX + 4, feetY - 34 + breath, 2, 4);
    g.fillRect(feetX - 3, feetY - 37 + breath, 6, 2);

    // Right arm holding warm glowing lantern with slight sway
    const sway = Math.round(Math.sin(t * 3.1));
    g.fillStyle(0x1d232b, 1);
    g.fillRect(feetX + 6, feetY - 24 + breath, 3, 11);
    const lx = feetX + 8 + sway;
    const ly = feetY - 12 + breath;
    g.fillStyle(0x2e251e, 1);
    g.fillRect(lx - 2, ly - 3, 5, 7);
    g.fillStyle(PALETTE_INT.LAMP_AMBER, 1);
    g.fillRect(lx - 1, ly - 1, 3, 4);
    g.fillStyle(PALETTE_INT.SPARK_CORE, 1);
    g.fillRect(lx, ly, 1, 2);
  }

  private initAshPool(): void {
    this.ashPool.length = 0;
    for (let i = 0; i < 48; i++) {
      const ember = i < 6;
      this.ashPool.push({
        x: Math.random() * this.baseW,
        y: Math.random() * this.baseH,
        vx: -(12 + Math.random() * 22),
        vy: 5 + Math.random() * 12,
        size: ember ? 2 : i % 3 === 0 ? 2 : 1,
        alpha: ember ? 0.75 : 0.25 + Math.random() * 0.4,
        ember
      });
    }
  }

  private updateAndDrawAsh(ox: number, oy: number, dtSec: number): void {
    const g = this.ashGfx;
    g.clear();
    for (const a of this.ashPool) {
      a.x += a.vx * dtSec;
      a.y += a.vy * dtSec;
      if (a.x < -4) a.x = this.baseW + 2;
      if (a.y > this.baseH + 4) {
        a.y = -2;
        a.x = Math.random() * this.baseW;
      }
      g.fillStyle(a.ember ? PALETTE_INT.LAMP_AMBER : PALETTE_INT.BONE_PALE, a.alpha);
      g.fillRect(Math.round(ox + a.x), Math.round(oy + a.y), a.size, a.size);
    }
  }

  private generateLayeredTextures(): void {
    const makeTex = (
      key: string,
      w: number,
      h: number,
      draw: (ctx: CanvasRenderingContext2D) => void
    ): void => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, w, h);
      if (!tex) return;
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      draw(ctx);
      tex.refresh();
    };

    // Plane 1: Sunset-ash sky with warm orange horizon band
    makeTex('ending_sky', this.baseW, this.baseH, (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 120);
      grad.addColorStop(0, '#1e2430');
      grad.addColorStop(0.45, '#3b4354');
      grad.addColorStop(0.72, '#8b5a4e');
      grad.addColorStop(0.9, '#d98448');
      grad.addColorStop(1, '#e8a25e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.baseW, 130);
      ctx.fillStyle = '#242d38';
      ctx.fillRect(0, 130, this.baseW, this.baseH - 130);
    });

    // Plane 2: Drifting blue-grey ash clouds
    makeTex('ending_clouds', this.baseW, 110, (ctx) => {
      const cols = ['#252c38', '#333d4d', '#465164'];
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = cols[i % cols.length]!;
        const x = (i * 47) % this.baseW;
        const y = 6 + ((i * 19) % 44);
        const rw = 36 + ((i * 13) % 42);
        const rh = 10 + ((i * 7) % 14);
        ctx.fillRect(x, y, rw, rh);
        ctx.fillRect(x + 8, y - 4, rw - 16, 6);
      }
    });

    // Plane 3: Waraira ash-dusted mountain wall + cylindrical Hotel Humboldt
    makeTex('ending_waraira', this.baseW, this.baseH, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, 180);
      const ridge: Array<[number, number]> = [
        [0, 92], [58, 76], [116, 86], [186, 66], [244, 62],
        [304, 56], [336, 52], [380, 64], [430, 58], [480, 74]
      ];
      for (const [rx, ry] of ridge) ctx.lineTo(rx, ry);
      ctx.lineTo(480, 180);
      ctx.closePath();
      ctx.fillStyle = '#38434f';
      ctx.fill();

      // Ash-dusted ravines (quebradas) along northern slopes
      ctx.fillStyle = '#62707c';
      for (let x = 22; x < 460; x += 28) {
        const yTop = 66 + ((x * 7) % 24);
        ctx.fillRect(x, yTop, 10, 46);
        ctx.fillStyle = '#8b97a0';
        ctx.fillRect(x + 2, yTop + 6, 4, 34);
        ctx.fillStyle = '#62707c';
      }

      // Iconic cylindrical Hotel Humboldt perched on the ridge crest (x=332, y=45)
      ctx.fillStyle = '#d5dadf';
      ctx.fillRect(330, 45, 7, 8);
      ctx.fillStyle = '#7e8994';
      ctx.fillRect(334, 45, 3, 8);
      ctx.fillStyle = '#e5ebf0';
      ctx.fillRect(333, 41, 1, 4); // spire
    });

    // Plane 4: Distant Caracas valley city haze
    makeTex('ending_far_city', this.baseW, this.baseH, (ctx) => {
      for (let x = 18; x < 474; x += 9) {
        const bh = 14 + ((x * 13) % 34);
        const by = 178 - bh;
        ctx.fillStyle = x % 2 === 0 ? '#3a4654' : '#4a5664';
        ctx.fillRect(x, by, 7, bh + 40);
      }
      ctx.fillStyle = 'rgba(72, 86, 102, 0.35)';
      ctx.fillRect(0, 145, this.baseW, 45);
    });

    // Plane 5: Parque Central-inspired Twin Brutalist Towers (right third) + low superbloques
    makeTex('ending_towers', this.baseW, this.baseH, (ctx) => {
      const drawTwin = (tx: number, ty: number): void => {
        // Side shadow face + concrete main face
        ctx.fillStyle = '#252d36';
        ctx.fillRect(tx, ty, 5, 92);
        ctx.fillStyle = '#9aa3ac';
        ctx.fillRect(tx + 5, ty, 24, 92);
        ctx.fillStyle = '#6f7983';
        ctx.fillRect(tx + 8, ty + 2, 18, 88);
        // Dark horizontal window bands & recessed mechanical floor
        ctx.fillStyle = '#2c343d';
        for (let wy = ty + 4; wy < ty + 88; wy += 4) {
          ctx.fillRect(tx + 8, wy, 18, 2);
        }
        ctx.fillStyle = '#1b2128';
        ctx.fillRect(tx + 5, ty + 34, 24, 5);
        // Roof spires
        ctx.fillStyle = '#7e8892';
        ctx.fillRect(tx + 14, ty - 14, 1, 14);
        ctx.fillRect(tx + 20, ty - 9, 1, 9);
      };

      drawTwin(314, 106);
      drawTwin(356, 108);

      // Horizontal residential slab blocks around the twin towers
      const blocks = [
        [242, 180, 68, 24],
        [324, 186, 52, 22],
        [384, 182, 56, 26]
      ];
      for (const [bx, by, bw, bh] of blocks) {
        ctx.fillStyle = '#8d969f';
        ctx.fillRect(bx!, by!, bw!, bh!);
        ctx.fillStyle = '#2b333d';
        for (let wy = by! + 3; wy < by! + bh! - 2; wy += 4) {
          ctx.fillRect(bx! + 2, wy, bw! - 4, 2);
        }
      }
    });

    // Plane 6: Nearer terraced Caracas buildings & dark green hillside foliage
    makeTex('ending_near_city', this.baseW, this.baseH, (ctx) => {
      for (let x = 160; x < 480; x += 18) {
        const bh = 22 + ((x * 11) % 32);
        const by = 258 - bh;
        ctx.fillStyle = (x / 18) % 3 === 0 ? '#5c463d' : '#4a535e';
        ctx.fillRect(x, by, 14, bh + 20);
        ctx.fillStyle = '#1f262e';
        for (let wy = by + 4; wy < 262; wy += 6) {
          ctx.fillRect(x + 2, wy, 3, 3);
          ctx.fillRect(x + 8, wy, 3, 3);
        }
      }
      // Dark tropical trees along lower right slopes
      ctx.fillStyle = '#1d2d25';
      for (let x = 350; x < 480; x += 14) {
        ctx.fillRect(x, 226 + ((x * 5) % 24), 16, 44);
      }
    });

    // Plane 8: Broken concrete station stairs, red tile stripe, rusted railing & bent rebar
    makeTex('ending_fg_stairs', this.baseW, this.baseH, (ctx) => {
      // Left station column with worn red architectural stripe & broken ceiling overhang
      ctx.fillStyle = '#272b30';
      ctx.fillRect(0, 0, 34, 220);
      ctx.fillStyle = '#4f555c';
      ctx.fillRect(0, 42, 28, 170);
      ctx.fillStyle = '#7e2a29'; // weathered red transit stripe (zero text/logos)
      ctx.fillRect(0, 124, 28, 14);
      ctx.fillStyle = '#14171b';
      ctx.fillRect(0, 0, 96, 36);
      ctx.fillRect(0, 36, 52, 22);

      // Stepped broken stairs descending bottom-left to overlook ledge
      ctx.fillStyle = '#1b1f24';
      ctx.fillRect(0, 224, 198, 46);
      ctx.fillStyle = '#4e545b';
      ctx.fillRect(88, 224, 110, 6);
      for (let s = 0; s < 6; s++) {
        const sy = 264 - s * 7;
        ctx.fillStyle = '#3c4249';
        ctx.fillRect(0, sy, 92 - s * 10, 6);
        ctx.fillStyle = '#606870';
        ctx.fillRect(0, sy, 92 - s * 10, 1);
      }

      // Rusted diagonal railing & bent exposed rebar on cliff edge
      ctx.strokeStyle = '#3b2b25';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 178);
      ctx.lineTo(68, 222);
      ctx.stroke();

      ctx.strokeStyle = '#251c19';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(162, 224);
      ctx.lineTo(170, 206);
      ctx.moveTo(174, 224);
      ctx.lineTo(186, 210);
      ctx.moveTo(200, 266);
      ctx.lineTo(222, 248);
      ctx.stroke();
    });
  }

  private mountSkipButton(): void {
    if (typeof document === 'undefined') return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'SALTAR';
    btn.style.cssText = [
      'position:fixed',
      'bottom:max(16px, env(safe-area-inset-bottom, 0px))',
      'right:max(18px, env(safe-area-inset-right, 0px))',
      'z-index:55',
      'padding:7px 14px',
      'background:rgba(14,18,23,0.82)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      `color:${PALETTE.BONE_PALE}`,
      'font-family:Georgia,"Times New Roman",serif',
      'font-size:11px',
      'letter-spacing:1.6px',
      'cursor:pointer'
    ].join(';');
    btn.addEventListener('click', () => {
      this.skippedToEnd = true;
      this.elapsedSec = 35.1;
      this.finished = true;
      this.unmountSkipButton();
      this.mountEndOverlay();
    });
    document.body.appendChild(btn);
    this.skipBtnEl = btn;
  }

  private unmountSkipButton(): void {
    this.skipBtnEl?.remove();
    this.skipBtnEl = null;
  }

  private mountEndOverlay(): void {
    if (typeof document === 'undefined' || this.overlayEl) return;
    const save = gameServices.activeSave;
    const engraved = save.player.engravedName || 'SIN NOMBRE';
    const root = document.createElement('div');
    root.id = 'bw-ending-menu';
    root.style.cssText = [
      'position:fixed',
      'left:0',
      'right:0',
      'bottom:max(24px, env(safe-area-inset-bottom, 0px))',
      'z-index:58',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'gap:9px',
      'padding:0 16px',
      'text-align:center',
      'font-family:Georgia,"Times New Roman",serif'
    ].join(';');

    const endLabel = document.createElement('div');
    endLabel.textContent = 'ELIGE TU DESENLACE';
    endLabel.style.cssText = `font-size:11px;letter-spacing:2.4px;color:${PALETTE.FIRE_GOLD};text-transform:uppercase;`;

    const epilogue = document.createElement('div');
    epilogue.style.cssText = `max-width:460px;font-size:11px;line-height:1.45;font-style:italic;color:${PALETTE.BONE_PALE};min-height:18px;`;

    const choiceRow = document.createElement('div');
    choiceRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';

    const witnessBtn = document.createElement('button');
    witnessBtn.type = 'button';
    witnessBtn.textContent = 'FINAL A · EL TESTIGO';
    witnessBtn.style.cssText = `padding:8px 13px;background:rgba(18,24,30,0.92);border:1px solid ${PALETTE.CONCRETE_EDGE};color:${PALETTE.BONE_PALE};font-family:Georgia,serif;font-size:10px;letter-spacing:1.3px;cursor:pointer;`;
    witnessBtn.addEventListener('click', () => {
      gameServices.audio.playSfx('lamp_off');
      endLabel.textContent = 'FINAL A · EL TESTIGO';
      epilogue.textContent = `${engraved} cierra su lámpara y se sienta a mirar Caracas dormida, recordando quién fue mientras la lluvia lava la ceniza de sus hombros.`;
    });

    const mountainBtn = document.createElement('button');
    mountainBtn.type = 'button';
    mountainBtn.textContent = 'FINAL B · LA SENDA DE LA MONTAÑA';
    mountainBtn.style.cssText = `padding:8px 13px;background:rgba(122,50,20,0.52);border:1px solid ${PALETTE.LAMP_AMBER};color:${PALETTE.FIRE_GOLD};font-family:Georgia,serif;font-size:10px;letter-spacing:1.3px;cursor:pointer;`;
    mountainBtn.addEventListener('click', () => {
      gameServices.audio.playSfx('barrel_ignite');
      endLabel.textContent = 'FINAL B · LA SENDA DE LA MONTAÑA';
      epilogue.textContent = `${engraved} vuelca todas las Brasas en la cumbre. La placa se funde en hierro liso; abajo, en la Estación 04, algo despierta buscando un clavo.`;
    });

    choiceRow.append(witnessBtn, mountainBtn);

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center;';

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.textContent = 'VOLVER AL MENÚ PRINCIPAL';
    menuBtn.style.cssText = `padding:8px 14px;background:${PALETTE.EMBER_GLOW};border:1px solid ${PALETTE.LAMP_AMBER};color:${PALETTE.SPARK_CORE};font-family:Georgia,serif;font-size:10px;letter-spacing:1.4px;cursor:pointer;`;
    menuBtn.addEventListener('click', () => {
      this.scene.start(SCENE_KEYS.NAME_ENGRAVING);
    });

    const surveyBtn = document.createElement('button');
    surveyBtn.type = 'button';
    surveyBtn.textContent = 'ENCUESTA PLAYTEST';
    surveyBtn.style.cssText = `padding:8px 14px;background:rgba(20,25,31,0.9);border:1px solid ${PALETTE.UI_FRAME};color:${PALETTE.BONE_PALE};font-family:Georgia,serif;font-size:10px;letter-spacing:1.3px;cursor:pointer;`;
    surveyBtn.addEventListener('click', () => {
      const wInfo = gameServices.lore.starterWeapons.find((w) => w.id === save.player.equippedWeaponId);
      this.survey.open(
        {
          engravedName: save.player.engravedName,
          weaponName: wInfo?.name ?? gameServices.getItemName(save.player.equippedWeaponId),
          deathCount: save.deathCount,
          deviceType: /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'Móvil' : 'PC'
        },
        () => {
          // Stay on ending screen after survey closes
        }
      );
    });

    row.append(menuBtn, surveyBtn);
    root.append(endLabel, epilogue, choiceRow, row);
    document.body.appendChild(root);
    this.overlayEl = root;
  }

  private cleanup(): void {
    this.unmountSkipButton();
    this.overlayEl?.remove();
    this.overlayEl = null;
    this.survey.close();
  }
}
