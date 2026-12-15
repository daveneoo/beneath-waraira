import Phaser from 'phaser';
import type { HudState, WeaponId } from '../core/Types';
import { PALETTE, PALETTE_INT, RENDER_DEPTHS } from './Palette';
import { TEXTURE_KEYS } from './PixelTextureFactory';

export type BannerStyle = 'ember' | 'death' | 'memory' | 'sector';

interface ActiveBanner {
  title: string;
  subtitle: string;
  style: BannerStyle;
  elapsedMs: number;
  durationMs: number;
}

export class HudRenderer {
  private readonly rootContainer: Phaser.GameObjects.Container;
  private readonly barsGraphics: Phaser.GameObjects.Graphics;
  private readonly weaponIcon: Phaser.GameObjects.Image;
  private readonly lampIcon: Phaser.GameObjects.Image;
  private readonly nameShadowText: Phaser.GameObjects.Text;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly weaponLabelText: Phaser.GameObjects.Text;
  private readonly embersText: Phaser.GameObjects.Text;
  private readonly savePulseText: Phaser.GameObjects.Text;
  private savePulseRemainingMs = 0;

  // Context prompt
  private readonly promptBg: Phaser.GameObjects.Graphics;
  private readonly promptText: Phaser.GameObjects.Text;

  // Mini-Boss HP bar
  private readonly bossContainer: Phaser.GameObjects.Container;
  private readonly bossGraphics: Phaser.GameObjects.Graphics;
  private readonly bossNameText: Phaser.GameObjects.Text;

  // Solemn Dark Souls III center banner
  private readonly bannerContainer: Phaser.GameObjects.Container;
  private readonly bannerBg: Phaser.GameObjects.Graphics;
  private readonly bannerTitle: Phaser.GameObjects.Text;
  private readonly bannerSubtitle: Phaser.GameObjects.Text;

  private viewportW: number;
  private viewportH: number;
  private safeInsetLeft: number;

  private ghostHpRatio = 1;
  private elapsedSec = 0;
  private currentWeaponId: WeaponId = 'weapon_forged_rebar';
  private currentLampOn = true;
  private activeBanner: ActiveBanner | null = null;
  private readonly bannerQueue: ActiveBanner[] = [];
  private lastSectorName = '';

  constructor(
    scene: Phaser.Scene,
    viewportWidth = 480,
    viewportHeight = 270,
    safeInsetLeft = 0,
    _safeInsetRight = 0
  ) {
    this.viewportW = viewportWidth;
    this.viewportH = viewportHeight;
    this.safeInsetLeft = safeInsetLeft;

    const originX = Math.round(this.safeInsetLeft + 10);
    const originY = 10;

    // 1. Top-Left Pixel-Exact HUD Block (106 x 32 px — ZERO overlap per QA CRIT-02)
    this.rootContainer = scene.add.container(originX, originY);
    this.rootContainer.setScrollFactor(0, 0);
    this.rootContainer.setDepth(RENDER_DEPTHS.HUD_BASE);

    this.barsGraphics = scene.add.graphics();
    this.rootContainer.add(this.barsGraphics);

    // Phase 1 HUD Audit: reserve [NOMBRE] & weapon details for Intro / Pause / Rest.
    // Gameplay HUD prioritizes HP, Stamina, Lamp (separated), Thermos pips, and Embers.
    this.weaponIcon = scene.add
      .image(7, 22, TEXTURE_KEYS.ICON_WEAPON_REBAR)
      .setOrigin(0.5, 0.5)
      .setVisible(false);
    this.rootContainer.add(this.weaponIcon);

    const nameFontStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: PALETTE.BONE_PALE
    };
    this.nameShadowText = scene.add
      .text(19, 19, 'SIN NOMBRE', { ...nameFontStyle, color: PALETTE.ABYSS_VOID })
      .setOrigin(0, 0)
      .setResolution(1)
      .setVisible(false);
    this.nameText = scene.add
      .text(18, 18, 'SIN NOMBRE', nameFontStyle)
      .setOrigin(0, 0)
      .setResolution(1)
      .setVisible(false);
    this.rootContainer.add([this.nameShadowText, this.nameText]);

    // Lamp Status Icon cleanly separated at (82, 0) 22x22 frame -> center (93, 11)
    this.lampIcon = scene.add
      .image(93, 11, TEXTURE_KEYS.ICON_LAMP_ON)
      .setOrigin(0.5, 0.5);
    this.rootContainer.add(this.lampIcon);

    this.weaponLabelText = scene.add
      .text(originX, 42, 'CABILLA · EQUIL.', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '7px',
        fontStyle: 'bold',
        color: PALETTE.FIRE_GOLD,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2
      })
      .setOrigin(0, 0)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE)
      .setResolution(1)
      .setVisible(false);

    this.embersText = scene.add
      .text(originX, 27, 'BRASAS 0', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '7px',
        color: PALETTE.ASH_MOTE,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2
      })
      .setOrigin(0, 0)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE)
      .setResolution(1);

    // Subtle silent auto-save ember indicator (top-left below BRASAS)
    this.savePulseText = scene.add
      .text(originX, 37, '● GUARDADO', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '6px',
        color: PALETTE.LAMP_AMBER,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2
      })
      .setOrigin(0, 0)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE)
      .setAlpha(0)
      .setResolution(1);

    // 2. Context Interaction Prompt (centered above water/touch zone)
    this.promptBg = scene.add
      .graphics()
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE);
    this.promptText = scene.add
      .text(Math.round(viewportWidth / 2), viewportHeight - 66, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '8px',
        color: PALETTE.BONE_PALE,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE + 1)
      .setResolution(1);

    // 3. Mini-Boss HP Bar (bottom-center above edge, never colliding with side thumbs)
    this.bossContainer = scene.add
      .container(Math.round(viewportWidth / 2), viewportHeight - 44)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE)
      .setVisible(false);
    this.bossGraphics = scene.add.graphics();
    this.bossNameText = scene.add
      .text(0, -10, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '8px',
        color: PALETTE.BONE_PALE,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2
      })
      .setOrigin(0.5, 0.5)
      .setResolution(1);
    this.bossContainer.add([this.bossGraphics, this.bossNameText]);

    // 4. Solemn Dark Souls III Center Banner
    this.bannerContainer = scene.add
      .container(0, Math.round(viewportHeight * 0.4))
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BANNERS)
      .setAlpha(0)
      .setVisible(false);
    this.bannerBg = scene.add.graphics();
    this.bannerTitle = scene.add
      .text(Math.round(viewportWidth / 2), -4, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.FIRE_GOLD,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 3,
        letterSpacing: 2,
        align: 'center',
        wordWrap: { width: Math.max(180, viewportWidth - 64) }
      })
      .setOrigin(0.5, 0.5)
      .setResolution(1);
    this.bannerSubtitle = scene.add
      .text(Math.round(viewportWidth / 2), 11, '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '8px',
        color: PALETTE.BONE_PALE,
        stroke: PALETTE.ABYSS_VOID,
        strokeThickness: 2,
        align: 'center',
        wordWrap: { width: Math.max(180, viewportWidth - 72) }
      })
      .setOrigin(0.5, 0.5)
      .setResolution(1);
    this.bannerContainer.add([this.bannerBg, this.bannerTitle, this.bannerSubtitle]);
  }

  setVisible(visible: boolean): void {
    this.rootContainer.setVisible(visible);
    this.embersText.setVisible(visible);
    if (!visible) {
      this.promptBg.clear();
      this.promptText.setText('');
      this.bossContainer.setVisible(false);
    }
  }

  public showSavePulse(durationMs = 1500): void {
    this.savePulseRemainingMs = durationMs;
    this.savePulseText.setAlpha(0.95);
  }

  public getQueuedBannerCount(): number {
    return this.bannerQueue.length;
  }

  showBanner(
    title: string,
    subtitle = '',
    style: BannerStyle = 'ember',
    durationMs = 2400
  ): void {
    const next: ActiveBanner = {
      title: title.toUpperCase(),
      subtitle,
      style,
      elapsedMs: 0,
      durationMs: style === 'sector' ? Math.min(durationMs, 1700) : durationMs
    };

    if (style === 'death') {
      this.bannerQueue.length = 0;
      this.activateBanner(next);
      return;
    }

    if (this.activeBanner) {
      const lastQueued = this.bannerQueue[this.bannerQueue.length - 1];
      if (this.activeBanner.title === next.title || lastQueued?.title === next.title) {
        return;
      }
      if (this.bannerQueue.length < 4) {
        this.bannerQueue.push(next);
      }
      return;
    }

    this.activateBanner(next);
  }

  private activateBanner(banner: ActiveBanner): void {
    this.activeBanner = banner;
    const style = banner.style;
    const isTopNonBlocking = style === 'sector' || style === 'ember';

    const titleColor =
      style === 'death'
        ? PALETTE.BLOOD_FRESH
        : style === 'ember'
          ? PALETTE.FIRE_GOLD
          : style === 'memory'
            ? PALETTE.BONE_PALE
            : PALETTE.PALE_PLASTER;

    this.bannerContainer.setY(
      style === 'death'
        ? Math.round(this.viewportH * 0.46)
        : isTopNonBlocking
          ? 24
          : Math.round(this.viewportH * 0.36)
    );
    this.bannerTitle.setFontSize(style === 'death' ? '14px' : isTopNonBlocking ? '10px' : '12px');
    this.bannerTitle.setY(isTopNonBlocking ? -5 : -7);
    this.bannerSubtitle.setFontSize(isTopNonBlocking ? '8px' : '8px');
    this.bannerSubtitle.setY(isTopNonBlocking ? 10 : 13);

    this.bannerTitle.setText(banner.title);
    this.bannerTitle.setColor(titleColor);
    this.bannerSubtitle.setText(banner.subtitle);
    this.bannerSubtitle.setVisible(banner.subtitle.length > 0);
    this.redrawBannerStrip(style);
    this.bannerContainer.setVisible(true);
    this.bannerContainer.setAlpha(0);
  }

  private redrawBannerStrip(style: BannerStyle): void {
    this.bannerBg.clear();
    if (style === 'sector' || style === 'ember') {
      const lineW = style === 'ember' ? 112 : 76;
      const cx = Math.round(this.viewportW / 2);
      const col = style === 'ember' ? PALETTE_INT.LAMP_AMBER : PALETTE_INT.UI_FRAME;
      this.bannerBg.fillStyle(PALETTE_INT.ABYSS_VOID, 0.56);
      this.bannerBg.fillRect(cx - Math.floor(lineW / 2) - 18, -11, lineW + 36, 26);
      this.bannerBg.fillStyle(col, 0.7);
      this.bannerBg.fillRect(cx - Math.floor(lineW / 2), 14, lineW, 1);
      return;
    }

    const stripH = 44;
    const halfH = Math.floor(stripH / 2);
    this.bannerBg.fillStyle(PALETTE_INT.ABYSS_VOID, 0.84);
    this.bannerBg.fillRect(0, -halfH, this.viewportW, stripH);

    const ruleColor = style === 'death' ? PALETTE_INT.BLOOD_DRY : PALETTE_INT.UI_FRAME;
    this.bannerBg.fillStyle(ruleColor, 0.78);
    this.bannerBg.fillRect(24, -halfH, this.viewportW - 48, 1);
    this.bannerBg.fillRect(24, halfH - 1, this.viewportW - 48, 1);
  }

  private resolveWeaponLabel(weaponId: WeaponId): string {
    switch (weaponId) {
      case 'weapon_notched_machete':
        return 'MACHETE · ÁGIL';
      case 'weapon_cana_bendita': return 'CAÑA BENDITA';
      case 'weapon_heavy_pipe':
        return 'TUBERÍA · PESADA';
      case 'weapon_forged_rebar':
      default:
        return 'CABILLA · EQUIL.';
    }
  }

  private resolveWeaponIconKey(weaponId: WeaponId): string {
    switch (weaponId) {
      case 'weapon_notched_machete':
        return TEXTURE_KEYS.ICON_WEAPON_MACHETE;
      case 'weapon_cana_bendita': return 'icon_cana';
      case 'weapon_heavy_pipe':
        return TEXTURE_KEYS.ICON_WEAPON_PIPE;
      case 'weapon_forged_rebar':
      default:
        return TEXTURE_KEYS.ICON_WEAPON_REBAR;
    }
  }

  update(state: HudState, dtSec: number): void {
    this.elapsedSec += dtSec;

    // Auto-trigger discreet top-center sector header when entering a new named sector
    if (state.currentSectorName && state.currentSectorName !== this.lastSectorName) {
      this.lastSectorName = state.currentSectorName;
      if (!this.activeBanner || this.activeBanner.style === 'sector') {
        this.showBanner(state.currentSectorName, state.currentSectorSubtitle, 'sector', 1700);
      }
    }

    // 1. Update Top-Left Bars & Frames (exact pixel coordinates: 106 x 32 px)
    const hpRatio = state.maxHp > 0 ? Math.max(0, Math.min(1, state.hp / state.maxHp)) : 0;
    const stRatio =
      state.staminaMax > 0 ? Math.max(0, Math.min(1, state.stamina / state.staminaMax)) : 0;

    // Delayed ghost damage bar catches up smoothly
    if (this.ghostHpRatio > hpRatio) {
      this.ghostHpRatio = Math.max(hpRatio, this.ghostHpRatio - dtSec * 0.45);
    } else {
      this.ghostHpRatio = hpRatio;
    }

    const g = this.barsGraphics;
    g.clear();

    // HP Bar Frame (0, 0) 70x7 (68x5 inner)
    g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.92);
    g.fillRect(-1, -1, 72, 9);
    g.fillStyle(PALETTE_INT.UI_FRAME, 1);
    g.fillRect(0, 0, 70, 7);
    g.fillStyle(PALETTE_INT.BLOOD_CLOT, 1);
    g.fillRect(1, 1, 68, 5);

    const ghostW = Math.round(68 * this.ghostHpRatio);
    if (ghostW > 0) {
      g.fillStyle(PALETTE_INT.STAMINA_DRAIN, 0.9);
      g.fillRect(1, 1, ghostW, 5);
    }
    const hpW = Math.round(68 * hpRatio);
    if (hpW > 0) {
      g.fillStyle(PALETTE_INT.BLOOD_DRY, 1);
      g.fillRect(1, 1, hpW, 5);
      g.fillStyle(PALETTE_INT.BLOOD_FRESH, 1);
      g.fillRect(1, 1, hpW, 1);
    }

    // Stamina Bar Frame (0, 8) 58x5 (56x3 inner)
    g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.92);
    g.fillRect(-1, 7, 60, 7);
    g.fillStyle(PALETTE_INT.UI_FRAME, 1);
    g.fillRect(0, 8, 58, 5);
    g.fillStyle(PALETTE_INT.TUNNEL_SHADOW, 1);
    g.fillRect(1, 9, 56, 3);

    const stW = Math.round(56 * stRatio);
    if (stW > 0) {
      const exhaustPulse =
        state.staminaExhausted && Math.floor(this.elapsedSec * 7) % 2 === 0;
      g.fillStyle(exhaustPulse ? PALETTE_INT.BLOOD_DRY : PALETTE_INT.STAMINA_ASH, 1);
      g.fillRect(1, 9, stW, 3);
    }

    if (state.equippedWeaponId !== this.currentWeaponId) {
      this.currentWeaponId = state.equippedWeaponId;
      this.weaponIcon.setTexture(this.resolveWeaponIconKey(state.equippedWeaponId));
      this.weaponLabelText.setText(this.resolveWeaponLabel(state.equippedWeaponId));
    }

    // Lamp Box Frame cleanly separated at (82, 0) 22x22
    g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.92);
    g.fillRect(81, -1, 24, 24);
    g.fillStyle(state.lampOn ? PALETTE_INT.OXIDE_MID : PALETTE_INT.UI_FRAME, 1);
    g.fillRect(82, 0, 22, 22);
    g.fillStyle(PALETTE_INT.WET_CONCRETE_DARK, 1);
    g.fillRect(83, 1, 20, 20);
    g.fillStyle(PALETTE_INT.TUNNEL_SHADOW, 1);
    g.fillRect(84, 2, 18, 18);

    if (state.lampOn !== this.currentLampOn) {
      this.currentLampOn = state.lampOn;
      this.lampIcon.setTexture(
        state.lampOn ? TEXTURE_KEYS.ICON_LAMP_ON : TEXTURE_KEYS.ICON_LAMP_OFF
      );
    }
    this.lampIcon.setAlpha(
      state.lampFlickering ? 0.55 + Math.sin(this.elapsedSec * 36) * 0.35 : 1
    );

    // Ember Thermos Charge Pips at (82, 24) 22x6 (3 drops of 4x5px)
    const maxCharges = Math.max(1, Math.min(4, state.thermosMaxCharges));
    for (let i = 0; i < maxCharges; i++) {
      const px = 83 + i * 7;
      const py = 25;
      const filled = i < state.thermosCharges;
      g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.9);
      g.fillRect(px - 1, py - 1, 6, 7);
      g.fillStyle(filled ? PALETTE_INT.LAMP_AMBER : PALETTE_INT.BRUTAL_SLATE, 1);
      g.fillRect(px, py, 4, 5);
      if (filled) {
        g.fillStyle(PALETTE_INT.FIRE_GOLD, 1);
        g.fillRect(px + 1, py + 1, 2, 2);
      }
    }

    // Embers counter (top-right)
    this.embersText.setText(`BRASAS ${state.embers}`);

    // 2. Context Prompt
    this.promptBg.clear();
    if (state.contextPrompt && state.contextPrompt.length > 0) {
      this.promptText.setText(state.contextPrompt);
      this.promptText.setScale(Math.min(1,(this.viewportW-200)/this.promptText.width));
      const pw = Math.ceil(this.promptText.displayWidth) + 14;
      const ph = 17;
      const cx = Math.round(this.viewportW / 2);
      const cy = this.viewportH - 66;
      this.promptBg.fillStyle(PALETTE_INT.ABYSS_VOID, 0.78);
      this.promptBg.fillRect(cx - Math.floor(pw / 2), cy - Math.floor(ph / 2), pw, ph);
      this.promptBg.lineStyle(1, PALETTE_INT.UI_FRAME, 0.85);
      this.promptBg.strokeRect(
        cx - Math.floor(pw / 2) + 0.5,
        cy - Math.floor(ph / 2) + 0.5,
        pw - 1,
        ph - 1
      );
    } else {
      this.promptText.setText('');
    }

    // 3. Boss HP Bar (amber/gold wide bar with pixel skull emblem on the left per Image 1)
    if (state.bossBar && state.bossBar.hp > 0) {
      this.bossContainer.setVisible(true);
      this.bossNameText.setText(state.bossBar.name.toUpperCase());
      const bw = Math.min(230, this.viewportW - 180);
      const halfBw = Math.floor(bw / 2);
      const bRatio = Math.max(0, Math.min(1, state.bossBar.hp / Math.max(1, state.bossBar.maxHp)));
      const bg = this.bossGraphics;
      bg.clear();
      bg.fillStyle(PALETTE_INT.ABYSS_VOID, 0.94);
      bg.fillRect(-halfBw - 2, -2, bw + 4, 10);
      bg.fillStyle(PALETTE_INT.LAMP_AMBER, 0.85);
      bg.fillRect(-halfBw - 1, -1, bw + 2, 8);
      bg.fillStyle(PALETTE_INT.TUNNEL_SHADOW, 1);
      bg.fillRect(-halfBw, 0, bw, 6);
      const fillW = Math.round(bw * bRatio);
      if (fillW > 0) {
        bg.fillStyle(state.bossBar.phase === 3 ? PALETTE_INT.FIRE_DEEP : PALETTE_INT.LAMP_AMBER, 1);
        bg.fillRect(-halfBw, 0, fillW, 6);
        bg.fillStyle(PALETTE_INT.FIRE_GOLD, 1);
        bg.fillRect(-halfBw, 0, fillW, 2);
      }
      // Pixel skull diamond emblem on left endcap
      const sx = -halfBw - 8;
      bg.fillStyle(PALETTE_INT.ABYSS_VOID, 0.95);
      bg.fillRect(sx - 5, -3, 10, 12);
      bg.fillStyle(PALETTE_INT.FIRE_GOLD, 1);
      bg.fillRect(sx - 3, -1, 6, 5);
      bg.fillRect(sx - 2, 4, 4, 2);
      bg.fillStyle(PALETTE_INT.ABYSS_VOID, 1);
      bg.fillRect(sx - 2, 1, 1, 2);
      bg.fillRect(sx + 1, 1, 1, 2);
    } else {
      this.bossContainer.setVisible(false);
    }

    // Silent auto-save pulse fade
    if (this.savePulseRemainingMs > 0) {
      this.savePulseRemainingMs = Math.max(0, this.savePulseRemainingMs - dtSec * 1000);
      const ratio = this.savePulseRemainingMs / 1500;
      this.savePulseText.setAlpha(Math.min(0.95, ratio * 1.4));
    }

    // 4. Solemn Center Banner Animation
    if (this.activeBanner) {
      this.activeBanner.elapsedMs += dtSec * 1000;
      const t = this.activeBanner.elapsedMs;
      const dur = this.activeBanner.durationMs;
      const fadeInMs = 320;
      const fadeOutMs = 550;

      if (t >= dur) {
        const nextQueued = this.bannerQueue.shift() ?? null;
        if (nextQueued) {
          this.activateBanner(nextQueued);
        } else {
          this.activeBanner = null;
          this.bannerContainer.setVisible(false);
          this.bannerContainer.setAlpha(0);
        }
      } else {
        let alpha = 1;
        if (t < fadeInMs) {
          alpha = t / fadeInMs;
        } else if (t > dur - fadeOutMs) {
          alpha = Math.max(0, (dur - t) / fadeOutMs);
        }
        this.bannerContainer.setAlpha(alpha);
      }
    }
  }

  resize(width: number, height: number, safeInsetLeft = 0, _safeInsetRight = 0): void {
    this.viewportW = width;
    this.viewportH = height;
    this.safeInsetLeft = safeInsetLeft;

    const originX = Math.round(this.safeInsetLeft + 10);
    this.rootContainer.setPosition(originX, 10);
    this.weaponLabelText.setPosition(originX, 42);
    this.embersText.setPosition(originX, 27);
    this.savePulseText.setPosition(originX, 37);
    this.promptText.setPosition(Math.round(width / 2), height - 66);
    this.bossContainer.setPosition(Math.round(width / 2), height - 44);
    this.bannerTitle.setWordWrapWidth(Math.max(180, width - 64));
    this.bannerSubtitle.setWordWrapWidth(Math.max(180, width - 72));
    this.bannerTitle.setX(Math.round(width / 2));
    this.bannerSubtitle.setX(Math.round(width / 2));

    if (this.activeBanner) {
      const isTop = this.activeBanner.style === 'sector' || this.activeBanner.style === 'ember';
      this.bannerContainer.setY(
        this.activeBanner.style === 'death' ? Math.round(height * 0.46) : isTop ? 24 : Math.round(height * 0.36)
      );
      this.redrawBannerStrip(this.activeBanner.style);
    }
  }

  destroy(): void {
    this.rootContainer.destroy();
    this.weaponLabelText.destroy();
    this.embersText.destroy();
    this.savePulseText.destroy();
    this.promptBg.destroy();
    this.promptText.destroy();
    this.bossContainer.destroy();
    this.bannerContainer.destroy();
  }
}
