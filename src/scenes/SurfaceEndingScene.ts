import Phaser from 'phaser';
import { gameServices } from '../entities/GameServices';
import { CaracasDusk, type Fate } from '../rendering/CaracasDusk';
import { PlaytestSurveyOverlay } from '../ui/PlaytestSurveyOverlay';
import { SCENE_KEYS } from './BootScene';
import './ending.css';

export class SurfaceEndingScene extends Phaser.Scene {
  private elapsed = 0;
  private chosenAt = 0;
  private fate?: Fate;
  private root!: HTMLElement;
  private stage!: CaracasDusk;
  private lastFrame = -1;
  private readonly survey = new PlaytestSurveyOverlay();

  constructor() {
    super({ key: SCENE_KEYS.SURFACE_ENDING });
  }

  public create() {
    this.elapsed = 0;
    this.lastFrame = -1;
    this.fate = undefined;
    gameServices.input.setTouchControlsVisible(false);
    gameServices.input.setKeyboardEnabled(false);
    gameServices.setUtilityBarVisible(false);
    gameServices.audio.setBossMusicState('off');
    gameServices.audio.setAcousticZone('canal');
    gameServices.audio.setLampState(true);
    gameServices.audio.setBarrelProximity(0);
    this.root = document.createElement('section');
    const root = this.root;
    root.id = 'bw-ending-menu';
    root.innerHTML = `
      <div class="bw-picture"><p aria-live="polite"></p></div>
      <button class="bw-skip">Saltar</button>
      <div class="bw-choice" hidden>
        <small>Elige tu desenlace</small>
        <div><button>Final A · El Testigo</button><button>Final B · La senda de la montaña</button></div>
      </div>
      <div class="bw-end" hidden>
        <small>Beneath Waraira &nbsp; / &nbsp; Ceniza en el Valle</small>
        <h1>Continuará…</h1>
        <div class="bw-divider">✦</div>
        <strong>Fin del playtest</strong>
        <p>Gracias por jugar esta demo. Estamos afinando el combate y creando nuevas zonas para que tu aventura sea más larga. Cuéntanos qué te gustaría encontrar en el próximo descenso.</p>
        <div><button class="bw-feedback">Compartir mi experiencia</button><button class="bw-replay">Ver otro final</button><button class="bw-menu">Volver al menú</button></div>
      </div>`;
    this.stage = new CaracasDusk();
    root.querySelector('.bw-picture')!.prepend(this.stage.canvas);
    document.body.appendChild(root);
    const on = (sel: string, cb: () => void) => (root.querySelector<HTMLButtonElement>(sel)!.onclick = cb);
    on('.bw-skip', () => {
      this.elapsed = this.fate ? this.chosenAt + 10 : 27;
    });
    on('.bw-choice button:first-child', () => this.choose('witness'));
    on('.bw-choice button:last-child', () => this.choose('mountain'));
    on('.bw-replay', () => {
      gameServices.audio.setLampState(true);
      this.fate = undefined;
      this.elapsed = 27;
      this.lastFrame = -1;
    });
    on('.bw-menu', () => this.scene.start(SCENE_KEYS.NAME_ENGRAVING));
    on('.bw-feedback', () => {
      const save = gameServices.activeSave;
      const wInfo = gameServices.lore.starterWeapons.find((w) => w.id === save.player.equippedWeaponId);
      this.survey.open(
        {
          engravedName: save.player.engravedName,
          weaponName: wInfo?.name ?? gameServices.getItemName(save.player.equippedWeaponId),
          deathCount: save.deathCount,
          deviceType: /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'Móvil' : 'PC',
        },
        () => {
          // Stay on ending screen after survey closes
        },
      );
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      root.remove();
      this.survey.close();
    });
  }

  private choose(fate: Fate) {
    this.fate = fate;
    this.chosenAt = this.elapsed;
    const name = gameServices.activeSave.player.engravedName || 'SIN NOMBRE';
    gameServices.audio.playSfx(fate === 'witness' ? 'lamp_off' : 'barrel_ignite');
    gameServices.audio.setLampState(fate !== 'witness');
    this.root.querySelector('p')!.textContent =
      fate === 'witness'
        ? `${name} cierra su lámpara y se sienta a mirar Caracas dormida, recordando quién fue mientras la lluvia lava la ceniza de sus hombros.`
        : `${name} vuelca todas las Brasas en la cumbre. La placa se funde en hierro liso; abajo, en la Estación 04, algo despierta buscando un clavo.`;
  }

  public override update(_time: number, delta: number) {
    if (!this.stage.ready && !this.stage.image.complete && this.elapsed < 0.01) return;
    this.elapsed += Math.min(100, delta) / 1000;
    const t = this.elapsed,
      age = this.fate ? t - this.chosenAt : 0;
    const frame = Math.floor(t * 30);
    if (this.lastFrame === frame) return;
    this.lastFrame = frame;
    const root = this.root;
    this.stage.draw(t, this.fate, age);
    const text = root.querySelector('p')!;
    if (!this.fate) {
      const line = t < 20 ? 'El valle había olvidado nuestros nombres.' : 'La montaña todavía los recordaba.';
      if (text.textContent !== line) text.textContent = line;
    }
    const fade = (n: number) => Math.min(1, Math.max(0, n));
    const hold = (start: number, end: number) => fade(t - start) * fade(end - t);
    text.style.opacity = String(
      this.fate ? fade(age - 0.6) * fade(9.8 - age) : hold(14, 19.5) + hold(20, 25.5),
    );
    this.stage.canvas.style.opacity = String(fade(t / 1.3) * (1 - 0.83 * fade((age - 9) / 2)));
    const choice = t >= 26 && !this.fate;
    const end = age >= 10;
    const skip = root.querySelector<HTMLButtonElement>('.bw-skip')!;
    skip.hidden = choice || end;
    const panel = root.querySelector<HTMLElement>('.bw-choice')!;
    const card = root.querySelector<HTMLElement>('.bw-end')!;
    if (panel.hidden === choice) {
      panel.hidden = !choice;
      if (choice) panel.querySelector('button')!.focus();
    }
    if (card.hidden === end) {
      card.hidden = !end;
      if (end) card.querySelector('button')!.focus();
    }
  }
}
