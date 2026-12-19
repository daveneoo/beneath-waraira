import Phaser from 'phaser';
import { PLAYER_NAME_RULES } from '../config/physicsConstants';
import { gameEvents } from '../core/EventBus';
import type { WeaponId } from '../core/Types';
import { gameServices } from '../entities/GameServices';
import { formatDiegeticText, sanitizeEngravedName } from '../persistence/SaveManager';
import { AshParticleSystem } from '../rendering/AshParticleSystem';
import { PALETTE, PALETTE_INT, RENDER_DEPTHS } from '../rendering/Palette';
import { ParallaxSystem } from '../rendering/ParallaxSystem';
import { SCENE_KEYS } from './BootScene';

/**
 * Solemn Dark Souls III-inspired opening scene where the nameless survivor
 * carves [NOMBRE] onto an oxidized metal transit tag with a rusted nail.
 */
export class NameEngravingScene extends Phaser.Scene {
  private parallax: ParallaxSystem | null = null;
  private ash: AshParticleSystem | null = null;
  private plateGraphics: Phaser.GameObjects.Graphics | null = null;
  private overlayEl: HTMLDivElement | null = null;
  private elapsedSec = 0;
  private transitioning = false;

  constructor() {
    super({ key: SCENE_KEYS.NAME_ENGRAVING });
  }

  public create(): void {
    this.transitioning = false;
    this.elapsedSec = 0;

    const w = this.scale.width;
    const h = this.scale.height;

    this.cameras.main.setBackgroundColor(PALETTE_INT.ABYSS_VOID);

    // Hide touch combat overlay & disable game keyboard capture while typing name
    gameServices.input.setTouchControlsVisible(false);
    gameServices.input.setKeyboardEnabled(false);
    gameServices.setUtilityBarVisible(true);

    // Acoustic zone: awakening subterranean drip
    gameServices.audio.setAcousticZone('awakening');
    gameServices.audio.setLampState(false);
    gameServices.audio.setBarrelProximity(0);
    gameServices.audio.setBossMusicState('off');

    // Brooding distant Caracas mountain silhouette + falling ash
    this.parallax = new ParallaxSystem(this, w, h);
    this.parallax.setOpenSkyVisibility(0.32);

    this.ash = new AshParticleSystem(this, w, h);

    // Subtle dark veil & hanging oxidized metal plate silhouette behind DOM engraving panel
    this.plateGraphics = this.add.graphics().setDepth(RENDER_DEPTHS.LIGHTING_DARKNESS);
    this.drawBackgroundPlate(w, h);

    this.mountEngravingOverlay();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.cleanup();
    });
  }

  public override update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.elapsedSec += dtSec;

    this.parallax?.update(this.elapsedSec * 4, 0, dtSec);
    this.ash?.update(dtSec, 0, 0, [], true);

    if (this.plateGraphics) {
      this.drawBackgroundPlate(this.scale.width, this.scale.height);
    }
  }

  private drawBackgroundPlate(w: number, h: number): void {
    const g = this.plateGraphics;
    if (!g) return;
    g.clear();

    // Oppressive subterranean gloom vignette
    g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.72);
    g.fillRect(0, 0, w, h);

    const cx = Math.round(w * 0.5);
    const sway = Math.round(Math.sin(this.elapsedSec * 1.1) * 1.5);
    const plateW = 154;
    const plateH = 56;
    const px = cx - Math.floor(plateW / 2) + sway;
    const py = Math.round(h * 0.43);

    // Faint warm ember halo behind the hanging plate
    const glowPulse = 0.08 + Math.sin(this.elapsedSec * 3.1) * 0.025;
    g.fillStyle(PALETTE_INT.EMBER_GLOW, glowPulse);
    g.fillCircle(cx + sway, py + Math.floor(plateH / 2), 84);

    // Hanging rusted chain
    g.fillStyle(PALETTE_INT.CONCRETE_MID, 0.65);
    for (let cy = 0; cy < py; cy += 4) {
      g.fillRect(cx + sway - 1, cy, 2, 3);
    }

    // Oxidized steel transit plate silhouette
    g.fillStyle(PALETTE_INT.TUNNEL_SHADOW, 0.92);
    g.fillRect(px - 2, py - 2, plateW + 4, plateH + 4);
    g.fillStyle(PALETTE_INT.WET_CONCRETE_DARK, 0.96);
    g.fillRect(px, py, plateW, plateH);
    g.lineStyle(1, PALETTE_INT.OXIDE_MID, 0.8);
    g.strokeRect(px + 1, py + 1, plateW - 2, plateH - 2);
    // Eyelet rivet hole
    g.fillStyle(PALETTE_INT.ABYSS_VOID, 1);
    g.fillCircle(cx + sway, py + 7, 3);
    g.lineStyle(1, PALETTE_INT.CONCRETE_EDGE, 0.6);
    g.strokeCircle(cx + sway, py + 7, 3);
  }

  private mountEngravingOverlay(): void {
    this.unmountOverlay();
    if (typeof document === 'undefined') return;

    const lore = gameServices.lore;
    const existingSave = gameServices.reloadSaveFromDisk();
    const canContinue = existingSave !== null && existingSave.player.hasEngravedPlate;

    const root = document.createElement('div');
    root.id = 'ceniza-engraving-overlay';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:35',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'padding:14px 20px',
      'pointer-events:auto',
      'text-align:center',
      `color:${PALETTE.BONE_PALE}`,
      'font-family:Georgia,"Times New Roman",serif'
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'width:min(460px, 92vw)',
      'background:rgba(11,14,18,0.82)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      'box-shadow:0 12px 40px rgba(0,0,0,0.85), inset 0 0 24px rgba(122,50,20,0.12)',
      'padding:14px 18px 16px',
      'border-radius:2px'
    ].join(';');

    const loc = document.createElement('div');
    loc.textContent = lore.introSequence.locationHeader;
    loc.style.cssText = [
      'font-size:10px',
      'letter-spacing:2.4px',
      `color:${PALETTE.ASH_MOTE}`,
      'margin-bottom:4px'
    ].join(';');

    const title = document.createElement('h1');
    title.textContent = 'BENEATH WARAIRA';
    title.style.cssText = [
      'margin:0 0 2px',
      'font-size:clamp(18px, 3.6vw, 26px)',
      'letter-spacing:3.2px',
      'font-weight:700',
      `color:${PALETTE.FIRE_GOLD}`,
      'text-shadow:0 2px 10px rgba(189,79,28,0.45)'
    ].join(';');

    const playtestSub = document.createElement('div');
    playtestSub.textContent = 'Ceniza en el Valle · Playtest';
    playtestSub.style.cssText = [
      'font-size:10px',
      'letter-spacing:2px',
      `color:${PALETTE.ASH_MOTE}`,
      'margin-bottom:8px'
    ].join(';');

    const linesBox = document.createElement('div');
    linesBox.style.cssText = [
      'font-size:clamp(11px, 1.8vw, 13px)',
      'line-height:1.45',
      `color:${PALETTE.PALE_PLASTER}`,
      'margin-bottom:10px',
      'font-style:italic'
    ].join(';');
    linesBox.textContent = lore.introSequence.openingLines.join(' ');

    const promptSub = document.createElement('div');
    promptSub.textContent = '«La lámpara descubre al cazador; la sombra guarda al que camina. Solo permanece tu nombre.»';
    promptSub.style.cssText = [
      'font-size:10.5px',
      'font-style:italic',
      `color:${PALETTE.ASH_MOTE}`,
      'margin-bottom:10px'
    ].join(';');

    const form = document.createElement('form');
    form.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';

    const inputWrap = document.createElement('div');
    inputWrap.style.cssText = 'display:flex;align-items:center;gap:8px;width:100%;max-width:340px;';

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = PLAYER_NAME_RULES.MAX_LENGTH;
    input.placeholder = PLAYER_NAME_RULES.FALLBACK_NAME;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Graba tu nombre en la placa metálica');
    if (canContinue && existingSave) {
      input.value = existingSave.player.engravedName;
    }
    input.style.cssText = [
      'flex:1',
      'padding:8px 10px',
      'background:rgba(24,30,36,0.92)',
      `border:1px solid ${PALETTE.OXIDE_MID}`,
      `color:${PALETTE.SPARK_CORE}`,
      'font-family:Georgia,"Times New Roman",serif',
      'font-size:16px',
      'letter-spacing:2px',
      'text-align:center',
      'text-transform:uppercase',
      'outline:none',
      'user-select:text'
    ].join(';');

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'GRABAR PLACA';
    submitBtn.style.cssText = [
      'padding:9px 14px',
      `background:${PALETTE.EMBER_GLOW}`,
      `border:1px solid ${PALETTE.LAMP_AMBER}`,
      `color:${PALETTE.SPARK_CORE}`,
      'font-family:Georgia,"Times New Roman",serif',
      'font-size:11px',
      'letter-spacing:1.6px',
      'cursor:pointer',
      'white-space:nowrap'
    ].join(';');

    const hint = document.createElement('div');
    hint.textContent = `${lore.introSequence.engravingRitual.allowedCharsHint} · Vacío = ${PLAYER_NAME_RULES.FALLBACK_NAME}`;
    hint.style.cssText = `font-size:10px;color:${PALETTE.ASH_MOTE};`;

    // Compact Dark Souls III starter weapon selector (3 distinct weapons)
    let selectedWeaponId: WeaponId =
      existingSave?.player.equippedWeaponId === 'weapon_cana_bendita' ? 'weapon_forged_rebar' : existingSave?.player.equippedWeaponId ?? 'weapon_forged_rebar';

    const weaponSection = document.createElement('div');
    weaponSection.style.cssText = 'width:100%;margin-top:4px;';

    const weaponLabel = document.createElement('div');
    weaponLabel.textContent = 'ARMA INICIAL (1 · 2 · 3)';
    weaponLabel.style.cssText = `font-size:9px;letter-spacing:1.8px;color:${PALETTE.ASH_MOTE};margin-bottom:5px;`;

    const weaponGrid = document.createElement('div');
    weaponGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%;';

    const weaponDesc = document.createElement('div');
    weaponDesc.style.cssText = `font-size:10px;color:${PALETTE.PALE_PLASTER};margin-top:5px;font-style:italic;min-height:14px;`;

    const weaponButtons: Array<{ id: WeaponId; btn: HTMLButtonElement; desc: string }> = [];
    const syncWeaponSelection = (): void => {
      for (const entry of weaponButtons) {
        const active = entry.id === selectedWeaponId;
        entry.btn.style.borderColor = active ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME;
        entry.btn.style.background = active ? 'rgba(122,50,20,0.38)' : 'rgba(17,22,27,0.85)';
        entry.btn.style.color = active ? PALETTE.SPARK_CORE : PALETTE.BONE_PALE;
        if (active) {
          weaponDesc.textContent = entry.desc;
        }
      }
    };

    for (const w of lore.starterWeapons) {
      const wid = w.id as WeaponId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = [
        'padding:6px 5px',
        `border:1px solid ${PALETTE.UI_FRAME}`,
        'background:rgba(17,22,27,0.85)',
        `color:${PALETTE.BONE_PALE}`,
        'font-family:Georgia,"Times New Roman",serif',
        'cursor:pointer',
        'text-align:center',
        'border-radius:2px',
        'display:flex',
        'flex-direction:column',
        'gap:2px'
      ].join(';');
      btn.innerHTML = `<span style="font-size:11px;font-weight:700;">${w.name}</span><span style="font-size:9px;color:${PALETTE.ASH_MOTE};">${w.tag}</span>`;
      btn.addEventListener('click', () => {
        void gameServices.audio.unlockOnUserGesture();
        selectedWeaponId = wid;
        gameEvents.emit('ui:engravingChar', { char: 'x', length: 1 });
        syncWeaponSelection();
      });
      weaponButtons.push({ id: wid, btn, desc: w.shortDesc });
      weaponGrid.appendChild(btn);
    }
    syncWeaponSelection();

    weaponSection.appendChild(weaponLabel);
    weaponSection.appendChild(weaponGrid);
    weaponSection.appendChild(weaponDesc);

    input.addEventListener('focus', () => {
      void gameServices.audio.unlockOnUserGesture();
    });

    input.addEventListener('input', () => {
      void gameServices.audio.unlockOnUserGesture();
      const val = input.value;
      const lastChar = val.length > 0 ? val.charAt(val.length - 1) : '';
      gameEvents.emit('ui:engravingChar', { char: lastChar, length: val.length });
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (this.transitioning) return;
      void gameServices.audio.unlockOnUserGesture();
      const engravedName = sanitizeEngravedName(input.value);
      const save = gameServices.startFreshSave(engravedName);
      save.player.equippedWeaponId = selectedWeaponId;
      save.inventory.weapons = [
        {
          itemId: selectedWeaponId,
          upgradeLevel: 0,
          acquiredAt: new Date().toISOString(),
          inspected: true
        }
      ];
      gameServices.saveManager.save(save);
      gameEvents.emit('ui:nameConfirmed', { engravedName });
      this.playIntroSequence(engravedName);
    });

    inputWrap.appendChild(input);
    inputWrap.appendChild(submitBtn);
    form.appendChild(inputWrap);
    form.appendChild(hint);
    form.appendChild(weaponSection);

    card.appendChild(loc);
    card.appendChild(title);
    card.appendChild(playtestSub);
    card.appendChild(linesBox);
    card.appendChild(promptSub);
    card.appendChild(form);

    if (canContinue && existingSave) {
      const continueRow = document.createElement('div');
      continueRow.style.cssText =
        'margin-top:10px;padding-top:10px;border-top:1px solid rgba(58,67,75,0.65);display:flex;justify-content:center;gap:10px;';

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.textContent = formatDiegeticText(
        lore.uiStrings.titleScreen.continueLabel,
        existingSave.player.engravedName
      );
      contBtn.style.cssText = [
        'padding:7px 14px',
        'background:rgba(29,36,43,0.9)',
        `border:1px solid ${PALETTE.CONCRETE_EDGE}`,
        `color:${PALETTE.BONE_PALE}`,
        'font-family:Georgia,"Times New Roman",serif',
        'font-size:11px',
        'letter-spacing:1.4px',
        'cursor:pointer'
      ].join(';');
      contBtn.addEventListener('click', () => {
        if (this.transitioning) return;
        void gameServices.audio.unlockOnUserGesture();
        gameServices.activeSave = existingSave;
        gameEvents.emit('ui:nameConfirmed', { engravedName: existingSave.player.engravedName });
        this.enterWorld();
      });

      const replayIntroBtn = document.createElement('button');
      replayIntroBtn.type = 'button';
      replayIntroBtn.textContent = 'VER INTRO';
      replayIntroBtn.style.cssText = [
        'padding:7px 12px',
        'background:rgba(17,22,27,0.9)',
        `border:1px solid ${PALETTE.UI_FRAME}`,
        `color:${PALETTE.ASH_MOTE}`,
        'font-family:Georgia,"Times New Roman",serif',
        'font-size:11px',
        'letter-spacing:1.4px',
        'cursor:pointer'
      ].join(';');
      replayIntroBtn.addEventListener('click', () => {
        if (this.transitioning) return;
        void gameServices.audio.unlockOnUserGesture();
        gameServices.activeSave = existingSave;
        this.playIntroSequence(existingSave.player.engravedName);
      });

      continueRow.appendChild(contBtn);
      continueRow.appendChild(replayIntroBtn);
      card.appendChild(continueRow);
    }

    root.appendChild(card);
    document.body.appendChild(root);
    this.overlayEl = root;

    // Gentle delayed focus so desktop testers can start typing immediately
    window.setTimeout(() => {
      if (this.overlayEl) {
        input.focus();
      }
    }, 60);
  }

  private playIntroSequence(engravedName: string): void {
    if (this.transitioning) return;
    this.unmountOverlay();
    if (typeof document === 'undefined') {
      this.enterWorld();
      return;
    }

    const cards = [
      'Levantaron concreto sobre el valle y enterraron sus ríos.\nCreyeron que la luz mantendría dormida a la montaña.',
      'Una madrugada, el subsuelo se partió bajo las torres.\nToda luz en el valle murió en un instante.',
      'Desde el Waraira bajó la Calima Negra, sellando cada salida.\nEn el silencio, regresaron las antiguas ánimas de la tierra.',
      'Quienes respiraron la ceniza olvidaron quiénes eran.\nVaciados, repiten sin fin su último gesto.',
      `Solo dos cosas resisten al olvido bajo el Waraira:\nuna brasa encendida... y recordar tu nombre, ${engravedName}.`
    ];

    const root = document.createElement('div');
    root.id = 'ceniza-intro-overlay';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:38',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'padding:24px 28px',
      'background:rgba(8,10,13,0.74)',
      'cursor:pointer',
      'user-select:none',
      'transition:background 220ms ease',
      `color:${PALETTE.BONE_PALE}`,
      'font-family:Georgia,"Times New Roman",serif'
    ].join(';');

    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.textContent = 'SALTAR';
    skipBtn.style.cssText = [
      'position:absolute',
      'bottom:max(18px, env(safe-area-inset-bottom, 0px))',
      'right:max(18px, env(safe-area-inset-right, 0px))',
      'padding:8px 14px',
      'background:rgba(17,22,27,0.86)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      `color:${PALETTE.BONE_PALE}`,
      'font-family:Georgia,"Times New Roman",serif',
      'font-size:11px',
      'letter-spacing:1.8px',
      'cursor:pointer'
    ].join(';');

    const textEl = document.createElement('p');
    textEl.style.cssText = [
      'max-width:min(520px, 88vw)',
      'margin:0',
      'text-align:center',
      'white-space:pre-line',
      'font-size:clamp(14px, 2.5vw, 19px)',
      'line-height:1.6',
      'letter-spacing:0.6px',
      'opacity:0',
      'transition:opacity 420ms ease',
      'text-shadow:0 2px 12px rgba(0,0,0,0.9)'
    ].join(';');

    const dotsEl = document.createElement('div');
    dotsEl.style.cssText = `margin-top:20px;font-size:10px;letter-spacing:4px;color:${PALETTE.ASH_MOTE};opacity:0.75;`;

    root.append(skipBtn, textEl, dotsEl);
    document.body.appendChild(root);
    this.overlayEl = root;

    let idx = 0;
    let timerId = 0;
    const finish = (): void => {
      window.clearTimeout(timerId);
      window.removeEventListener('keydown', onKey);
      this.enterWorld();
    };

    const showCard = (i: number): void => {
      if (this.transitioning || !this.overlayEl) return;
      if (i >= cards.length) {
        finish();
        return;
      }
      idx = i;
      textEl.style.opacity = '0';
      dotsEl.textContent = `${i + 1} / ${cards.length}`;
      window.setTimeout(() => {
        if (!this.overlayEl) return;
        textEl.textContent = cards[i] ?? '';
        textEl.style.color = i === 4 ? PALETTE.FIRE_GOLD : PALETTE.BONE_PALE;
        textEl.style.opacity = '1';

        if (i === 1) {
          // Card 2: fracture shake + brief blackout + silence
          this.cameras.main.shake(260, 0.012);
          root.style.background = 'rgba(4,5,7,0.97)';
          gameServices.audio.playSfx('hit_metal');
          window.setTimeout(() => {
            if (this.overlayEl) root.style.background = 'rgba(8,10,13,0.78)';
          }, 520);
        } else if (i === 4) {
          gameServices.audio.playSfx('lamp_on');
        } else {
          gameServices.audio.playSfx('engraving_scratch');
        }
      }, 150);

      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => showCard(idx + 1), 4300);
    };

    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        finish();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        showCard(idx + 1);
      }
    };

    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finish();
    });
    root.addEventListener('click', () => showCard(idx + 1));
    window.addEventListener('keydown', onKey);

    showCard(0);
  }

  private enterWorld(): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.unmountOverlay();
    this.cameras.main.fadeOut(380, 8, 10, 13);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.GAME);
    });
  }

  private unmountOverlay(): void {
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }

  private cleanup(): void {
    this.unmountOverlay();
    this.parallax?.destroy();
    this.parallax = null;
    this.ash?.destroy();
    this.ash = null;
    this.plateGraphics?.destroy();
    this.plateGraphics = null;
  }
}
