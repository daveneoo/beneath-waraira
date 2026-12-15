import { AudioManager } from '../audio/AudioManager';
import { gameEvents } from '../core/EventBus';
import type {
  ItemDef,
  LevelData,
  LevelEnemyType,
  SaveData,
  WeaponId
} from '../core/Types';
import enemiesJson from '../data/enemies.json';
import itemsJson from '../data/items.json';
import level00Json from '../data/levels/level-00-bovedas.json';
import loreJson from '../data/lore.json';
import { UnifiedInputManager } from '../input/UnifiedInputManager';
import { SaveManager } from '../persistence/SaveManager';

export interface EnemyArchetypeSpec {
  id: LevelEnemyType;
  name: string;
  archetype: 'hollowed' | 'river_fauna' | 'mini_boss';
  hp: number;
  poiseMax: number;
  embersReward: number;
  patrolSpeedPx: number;
  chaseSpeedPx?: number;
  trackSpeedPx?: number;
  attackRangePx?: number;
  leashRangePx?: number;
  telegraphFrames?: number;
  attackActiveFrames?: number;
  attackRecoveryFrames?: number;
  ambushTriggerRangePx?: number;
  ambushWarnMs?: number;
  photophobiaExtraMs?: number;
  lungeSpeedPx?: number;
  lungeDurationFrames?: number;
  submergeFrames?: number;
  cooldownFrames?: number;
  damage: number;
  poiseDamage: number;
  parryable: boolean;
  phase2HpRatio?: number;
  phase2DamageMultiplier?: number;
  phase2TelegraphScale?: number;
  phase2EmberSlamDamage?: number;
  phase2EmberSlamParryable?: boolean;
  hurtbox: { w: number; h: number };
  parryStaggerFrames?: number;
  poiseBreakStaggerFrames?: number;
}

export type LoreJsonData = typeof loreJson;

export interface UtilityBarHandles {
  setVisible(visible: boolean): void;
  syncMuteState(): void;
  destroy(): void;
}

/**
 * Shared singleton services across BootScene, NameEngravingScene, and GameScene.
 */
class GameServicesRegistry {
  public readonly audio: AudioManager;
  public readonly saveManager: SaveManager;
  public readonly input: UnifiedInputManager;
  public readonly level0: LevelData;
  public readonly lore: LoreJsonData;
  public readonly items: ReadonlyMap<string, ItemDef>;
  public readonly enemies: Readonly<Record<LevelEnemyType, EnemyArchetypeSpec>>;

  public activeSave: SaveData;

  private initialized = false;
  private unbindAudioEvents: (() => void) | null = null;
  private utilityBar: UtilityBarHandles | null = null;

  constructor() {
    this.audio = new AudioManager({ maxVoices: 16, masterVolume: 0.85 });
    this.saveManager = new SaveManager();
    this.input = new UnifiedInputManager({ idleOpacity: 0.3, activeOpacity: 0.7 });

    this.level0 = level00Json as unknown as LevelData;
    this.lore = loreJson;

    const itemMap = new Map<string, ItemDef>();
    for (const raw of itemsJson.items) {
      itemMap.set(raw.id, raw as unknown as ItemDef);
    }
    this.items = itemMap;
    this.enemies = enemiesJson.enemies as unknown as Record<LevelEnemyType, EnemyArchetypeSpec>;
    this.activeSave = this.saveManager.load(0) ?? this.saveManager.createNewSave(undefined, 0);
  }

  public initializeRuntime(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    this.audio.attachAutoUnlock();
    this.unbindAudioEvents = this.audio.bindEventBus(gameEvents);

    const host =
      typeof document !== 'undefined'
        ? document.getElementById('game-container') ?? document.body
        : undefined;
    this.input.attach(host);
    this.input.setTouchControlsVisible(false);

    if (typeof document !== 'undefined') {
      this.utilityBar = this.mountUtilityBar();
    }
  }

  public reloadSaveFromDisk(): SaveData | null {
    const existing = this.saveManager.load(0);
    if (existing) {
      this.activeSave = existing;
    }
    return existing;
  }

  public startFreshSave(rawName: string): SaveData {
    this.saveManager.deleteSave(0);
    const fresh = this.saveManager.createNewSave(rawName, 0);
    this.activeSave = this.saveManager.setEngravedName(fresh, rawName);
    return this.activeSave;
  }

  public setUtilityBarVisible(visible: boolean): void {
    this.utilityBar?.setVisible(visible);
  }

  public getItemName(itemId: string): string {
    return this.items.get(itemId)?.name ?? itemId;
  }

  public isWeaponId(itemId: string): itemId is WeaponId {
    return (
      itemId === 'weapon_forged_rebar' ||
      itemId === 'weapon_notched_machete' ||
      itemId === 'weapon_heavy_pipe' || itemId === 'weapon_cana_bendita'
    );
  }

  public dispose(): void {
    this.unbindAudioEvents?.();
    this.unbindAudioEvents = null;
    this.utilityBar?.destroy();
    this.utilityBar = null;
    this.input.destroy();
    this.audio.dispose();
    this.initialized = false;
  }

  private mountUtilityBar(): UtilityBarHandles {
    const root = document.createElement('div');
    root.id = 'ceniza-utility-bar';
    root.style.cssText = [
      'position:fixed',
      'top:calc(env(safe-area-inset-top, 0px) + 8px)',
      'right:calc(env(safe-area-inset-right, 0px) + 8px)',
      'z-index:45',
      'display:flex',
      'align-items:flex-start',
      'gap:6px',
      'pointer-events:auto'
    ].join(';');

    const btnStyle = [
      'width:28px',
      'height:28px',
      'border:1px solid #3A434B',
      'background:rgba(17,22,27,0.72)',
      'color:#C4CECA',
      'font-family:Georgia,"Times New Roman",serif',
      'font-size:12px',
      'line-height:1',
      'cursor:pointer',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:0',
      'border-radius:2px',
      'opacity:0.75'
    ].join(';');

    const padToggleBtn = document.createElement('button');
    padToggleBtn.type = 'button';
    padToggleBtn.title = 'Mostrar / ocultar controles táctiles';
    padToggleBtn.setAttribute('aria-label', 'Alternar controles en pantalla');
    padToggleBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 10v4M6 12h4M15.5 11h.01M17.5 13h.01"/></svg>';
    padToggleBtn.style.cssText = btnStyle;

    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.title = 'Controles';
    helpBtn.setAttribute('aria-label', 'Mostrar controles');
    helpBtn.textContent = '?';
    helpBtn.style.cssText = btnStyle;

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.title = 'Silenciar / Activar sonido';
    muteBtn.setAttribute('aria-label', 'Alternar sonido');
    muteBtn.style.cssText = btnStyle;

    const helpPanel = document.createElement('div');
    helpPanel.style.cssText = [
      'position:fixed',
      'top:calc(env(safe-area-inset-top, 0px) + 42px)',
      'right:calc(env(safe-area-inset-right, 0px) + 8px)',
      'z-index:46',
      'display:none',
      'padding:8px 10px',
      'background:rgba(8,10,13,0.92)',
      'border:1px solid #3A434B',
      'color:#C4CECA',
      'font-family:ui-monospace,Consolas,monospace',
      'font-size:11px',
      'line-height:1.5',
      'max-width:250px',
      'box-shadow:0 6px 20px rgba(0,0,0,0.7)'
    ].join(';');
    helpPanel.innerHTML = [
      '<div style="color:#E88B2E;font-family:Georgia,serif;letter-spacing:1px;margin-bottom:4px;">CONTROLES</div>',
      '<div><b>A/D · ←/→</b> Moverse</div>',
      '<div><b>W/↑ · E</b> Escalar / Interactuar</div>',
      '<div><b>S/↓</b> Agacharse / bajar escalera</div>',
      '<div><b>Espacio</b> Saltar (S+Esp bajar)</div>',
      '<div><b>J / Z</b> Tap Ligero · Hold Cargado</div>',
      '<div><b>K / X</b> Dir=Esquive · Neutro=Parry</div>',
      '<div><b>L / C</b> Lámpara ON/OFF</div>',
      '<div><b>H / V</b> Beber Termo de Brasa · 1–4 Equipo</div>'
    ].join('');

    const syncMuteState = (): void => {
      const muted = this.audio.isMuted();
      muteBtn.textContent = muted ? '✕' : '♪';
      muteBtn.style.color = muted ? '#7D2124' : '#E88B2E';
    };
    syncMuteState();

    muteBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    muteBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      void this.audio.unlockOnUserGesture();
      this.audio.toggleMute();
      syncMuteState();
    });

    let helpOpen = false;
    helpBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    helpBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      helpOpen = !helpOpen;
      helpPanel.style.display = helpOpen ? 'block' : 'none';
      helpBtn.style.borderColor = helpOpen ? '#E88B2E' : '#3A434B';
    });

    padToggleBtn.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
    });
    padToggleBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const visible = this.input.toggleTouchOverlayManual();
      padToggleBtn.style.borderColor = visible ? '#E88B2E' : '#3A434B';
      padToggleBtn.style.color = visible ? '#E88B2E' : '#C4CECA';
    });

    root.appendChild(padToggleBtn);
    root.appendChild(helpBtn);
    root.appendChild(muteBtn);
    document.body.appendChild(root);
    document.body.appendChild(helpPanel);

    return {
      setVisible(visible: boolean): void {
        root.style.display = visible ? 'flex' : 'none';
        if (!visible) {
          helpOpen = false;
          helpPanel.style.display = 'none';
        }
      },
      syncMuteState,
      destroy(): void {
        root.remove();
        helpPanel.remove();
      }
    };
  }
}

export const gameServices = new GameServicesRegistry();
