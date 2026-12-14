/**
 * AudioManager — Gestor centralizado de audio WebAudio procedural para "Ceniza en el Valle".
 *
 * Características Mobile-First:
 * - Lazy-unlock de AudioContext al primer gesto táctil o tecla (iOS/Android/Chrome).
 * - Pooling estricto de ≤ 16 voces simultáneas (≤ 12 en modo ahorro) con robo inteligente
 *   por prioridad (Combate Crítico > Foley Jugador > Enemigos > Ambiente).
 * - Cooldown anti-metralleta por SFX y variación sutil de pitch.
 * - Crossfade suave entre las 5 zonas acústicas canónicas (src/data/audio-zones.json).
 * - Ducking sincronizado con el hitstop del Parry (160 ms / 10 frames).
 * - Fallo seguro (no-op limpio) en entornos sin WebAudio API (Node / Vitest).
 */

import audioZonesData from '../data/audio-zones.json';
import type { EventBus, GameEventMap } from '../core/EventBus';
import type { SurfaceMaterial } from '../core/Types';
import {
  ProceduralAudioSynth,
  type AudioProfile,
  type AudioZoneConfig,
  type AudioZoneId,
  type BossMusicState,
  type SfxId,
  type VoiceHandle,
} from './ProceduralAudioSynth';

export type {
  AudioProfile,
  AudioZoneConfig,
  AudioZoneId,
  BossMusicState,
  SfxId,
  VoiceHandle,
};

export interface PlaySfxOptions {
  /** Posición X del emisor en píxeles de mundo (para paneo 2D). */
  worldX?: number;
  /** Posición Y del emisor en píxeles de mundo (para atenuación vertical). */
  worldY?: number;
  /** Posición X del oyente (jugador); si se omite usa la última registrada. */
  listenerX?: number;
  /** Posición Y del oyente (jugador); si se omite usa la última registrada. */
  listenerY?: number;
  /** Multiplicador de volumen (0..1.5). */
  volume?: number;
  /** Paneo manual (-0.75..0.75); sobrescribe el cálculo por worldX. */
  pan?: number;
  /** Escala de pitch manual; si se omite aplica micro-variación orgánica según SFX. */
  pitchScale?: number;
  /** Omite el cooldown anti-metralleta para este disparo. */
  ignoreCooldown?: boolean;
  /** Si es true, reproduce la duración completa del MP3 del silbido (ej. entrada a la arena). */
  fullLength?: boolean;
}

export interface AudioManagerOptions {
  /** Límite máximo de voces simultáneas (por defecto 16; 12 en modo ahorro). */
  maxVoices?: number;
  /** Perfil inicial de ecualización ('mobile_speaker' | 'headphones'). */
  profile?: AudioProfile;
  /** Volumen maestro inicial (0..1). */
  masterVolume?: number;
  /** Fábrica inyectable de AudioContext (útil para pruebas unitarias con mock). */
  audioContextFactory?: () => AudioContext | null;
  /** Reloj inyectable en ms para pruebas deterministas. */
  nowMs?: () => number;
}

export interface AudioManagerSnapshot {
  unlocked: boolean;
  supported: boolean;
  muted: boolean;
  masterVolume: number;
  profile: AudioProfile;
  currentZone: AudioZoneId;
  tunnelOcclusion: number;
  lampOn: boolean;
  barrelProximity: number;
  bossMusicState: BossMusicState;
  activeVoices: number;
  maxVoices: number;
  parryDuckCount: number;
}

type VoicePriority = 1 | 2 | 3 | 4;

interface ActiveVoiceEntry {
  id: SfxId;
  priority: VoicePriority;
  startedAtMs: number;
  expiresAtMs: number;
  handle: VoiceHandle;
}

interface ZonesFileSchema {
  defaultZone: AudioZoneId;
  zones: Record<AudioZoneId, AudioZoneConfig>;
}

const ZONES_CONFIG = (audioZonesData as unknown as ZonesFileSchema).zones;

// Aliases compatibles con la nomenclatura de docs/06-audio-atmosphere-design.md
const SFX_ALIASES: Record<string, SfxId> = {
  sfx_ui_nail_scratch: 'engraving_scratch',
  sfx_ui_nail_confirm: 'engraving_confirm',
  sfx_step_concrete_wet: 'footstep_concrete',
  sfx_step_wood_rotten: 'footstep_wood',
  sfx_step_wood_crack: 'footstep_wood_crack',
  sfx_step_puddle: 'footstep_puddle',
  sfx_step_ladder_metal: 'footstep_metal',
  sfx_jump_launch: 'jump_launch',
  sfx_land_heavy: 'land_heavy',
  sfx_rebar_swing_light: 'swing_light',
  sfx_rebar_swing_heavy: 'swing_heavy',
  sfx_rebar_charge: 'rebar_charge',
  sfx_hit_flesh_dull: 'hit_flesh',
  sfx_hit_metal_clang: 'hit_metal',
  sfx_parry_success: 'parry_success',
  sfx_parry_whiff: 'parry_whiff',
  sfx_riposte_crit: 'riposte_crit',
  sfx_dodge_roll: 'dodge_roll',
  sfx_player_hurt: 'player_hurt',
  sfx_player_death: 'player_death',
  sfx_lamp_ignite: 'lamp_on',
  sfx_lamp_extinguish: 'lamp_off',
  sfx_barrel_ignite: 'barrel_ignite',
  sfx_barrel_rest: 'barrel_rest',
  sfx_termo_drink: 'thermos_drink',
  sfx_termo_empty: 'thermos_empty',
  sfx_ui_item_pickup: 'item_pickup',
  sfx_shortcut_lever: 'shortcut_unlock',
  sfx_ash_mark_recover: 'ash_mark_recover',
  sfx_stamina_empty: 'stamina_empty',
  sfx_vaciado_alert_light: 'hollowed_alert',
  sfx_vaciado_telegraph: 'hollowed_telegraph',
  sfx_vaciado_stagger: 'hollowed_stagger',
  sfx_vaciado_death: 'hollowed_death',
  sfx_caiman_ambush_warn: 'caiman_splash_warn',
  sfx_caiman_lunge_bite: 'caiman_bite',
  sfx_caiman_submerge: 'caiman_submerge',
  sfx_boss0_step: 'boss_step',
  sfx_boss0_phase2_roar: 'boss_roar',
  sfx_silbon_whistle_far: 'silbon_whistle_far',
  sfx_silbon_bones_rattle: 'silbon_bones_rattle',
  sfx_silbon_bone_count_clack: 'silbon_bone_count_clack',
  sfx_silbon_whip_crack: 'silbon_whip_crack',
  sfx_silbon_tureco_bark: 'silbon_tureco_bark',
};

const VOICE_PRIORITY: Record<SfxId, VoicePriority> = {
  // Nivel A (4 — Inviolable)
  parry_success: 4,
  riposte_crit: 4,
  caiman_splash_warn: 4,
  caiman_bite: 4,
  hollowed_alert: 4,
  hollowed_telegraph: 4,
  player_hurt: 4,
  player_death: 4,
  engraving_scratch: 4,
  engraving_confirm: 4,
  boss_roar: 4,
  silbon_whistle_far: 4,
  silbon_bone_count_clack: 4,
  silbon_whip_crack: 4,
  silbon_tureco_bark: 4,
  footstep_wood_crack: 4,

  // Nivel B (3 — Alta)
  swing_light: 3,
  swing_heavy: 3,
  rebar_charge: 3,
  hit_flesh: 3,
  hit_metal: 3,
  parry_whiff: 3,
  dodge_roll: 3,
  lamp_on: 3,
  lamp_off: 3,
  barrel_ignite: 3,
  barrel_rest: 3,
  thermos_drink: 3,
  thermos_empty: 3,
  item_pickup: 3,
  shortcut_unlock: 3,
  ash_mark_recover: 3,
  stamina_empty: 3,
  silbon_bones_rattle: 3,

  // Nivel C (2 — Media)
  footstep_concrete: 2,
  footstep_wood: 2,
  footstep_puddle: 2,
  footstep_metal: 2,
  jump_launch: 2,
  land_heavy: 2,
  hollowed_stagger: 2,
  hollowed_death: 2,
  caiman_submerge: 2,
  boss_step: 2,

  // Nivel D (1 — Prescindible)
  secret_whisper: 1,
};

const SFX_COOLDOWN_MS: Partial<Record<SfxId, number>> = {
  engraving_scratch: 22,
  footstep_concrete: 75,
  footstep_wood: 75,
  footstep_puddle: 80,
  footstep_metal: 75,
  hit_flesh: 65,
  hit_metal: 65,
  swing_light: 70,
  swing_heavy: 90,
  hollowed_alert: 240,
  hollowed_telegraph: 180,
  caiman_splash_warn: 260,
  silbon_whistle_far: 320,
  silbon_bones_rattle: 110,
  silbon_bone_count_clack: 240,
  silbon_whip_crack: 160,
  silbon_tureco_bark: 180,
  secret_whisper: 1800,
};

const PITCH_JITTER: Partial<Record<SfxId, number>> = {
  engraving_scratch: 0.08,
  footstep_concrete: 0.06,
  footstep_wood: 0.05,
  footstep_puddle: 0.07,
  footstep_metal: 0.04,
  swing_light: 0.05,
  swing_heavy: 0.04,
  hit_flesh: 0.06,
  hit_metal: 0.05,
  hollowed_alert: 0.05,
  boss_step: 0.05,
  silbon_bones_rattle: 0.07,
  silbon_bone_count_clack: 0.05,
  silbon_tureco_bark: 0.06,
};

function defaultAudioContextFactory(): AudioContext | null {
  if (typeof globalThis === 'undefined') return null;
  const g = globalThis as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export class AudioManager {
  private readonly contextFactory: () => AudioContext | null;
  private readonly nowMs: () => number;

  private ctx: AudioContext | null = null;
  private synth: ProceduralAudioSynth | null = null;
  private unlocked = false;
  private supported = true;

  private maxVoices: number;
  private profile: AudioProfile;
  private masterVolume: number;
  private muted = false;

  private currentZone: AudioZoneId = 'awakening';
  private tunnelOcclusion = 0;
  private lampOn = false;
  private barrelProximity = 0;
  private bossMusicState: BossMusicState = 'off';

  private listenerX = 0;
  private listenerY = 0;

  private activeVoices: ActiveVoiceEntry[] = [];
  private readonly lastPlayedAtMs = new Map<SfxId, number>();
  private parryDuckCount = 0;

  private autoUnlockCleanup: (() => void) | null = null;

  constructor(options: AudioManagerOptions = {}) {
    this.maxVoices = clampInt(options.maxVoices ?? 16, 4, 32);
    this.profile = options.profile ?? 'mobile_speaker';
    this.masterVolume = clamp(options.masterVolume ?? 0.85, 0, 1);
    this.contextFactory = options.audioContextFactory ?? defaultAudioContextFactory;
    this.nowMs = options.nowMs ?? (() => Date.now());
  }

  /**
   * Desbloquea el AudioContext en respuesta a un gesto del usuario (toque/clic/tecla).
   * Seguro para llamar múltiples veces y en entornos sin WebAudio (devuelve false sin lanzar).
   */
  public async unlockOnUserGesture(): Promise<boolean> {
    if (!this.supported) return false;

    if (!this.ctx) {
      const created = this.contextFactory();
      if (!created) {
        this.supported = false;
        this.unlocked = false;
        return false;
      }
      this.ctx = created;
      this.synth = new ProceduralAudioSynth(created, this.profile);
      this.synth.setMasterVolume(this.masterVolume);
      this.synth.setMuted(this.muted);
      this.synth.setLampState(this.lampOn);
      this.synth.setBarrelProximity(this.barrelProximity);
      this.synth.setTunnelOcclusion(this.tunnelOcclusion);
    }

    try {
      if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        await this.ctx.resume();
      }
      this.unlocked = this.ctx.state === 'running';
      if (this.unlocked && this.synth) {
        const zone = this.getZoneConfig(this.currentZone);
        this.synth.startAmbience(zone);
        void this.synth.preloadSilbonWhistle();
        if (this.bossMusicState !== 'off' && zone.musicAllowed) {
          this.synth.setBossMusicState(this.bossMusicState);
        }
      }
      return this.unlocked;
    } catch {
      return false;
    }
  }

  /**
   * Registra listeners ligeros de un solo uso para desbloquear audio en el primer gesto
   * y pausar/reanudar limpiamente cuando la app pasa a segundo plano en móvil.
   */
  public attachAutoUnlock(
    windowTarget: EventTarget | null = typeof window !== 'undefined' ? window : null,
    documentTarget: Document | null = typeof document !== 'undefined' ? document : null,
  ): void {
    this.detachAutoUnlock();
    if (!windowTarget) return;

    const handleGesture = () => {
      void this.unlockOnUserGesture().then((ok) => {
        if (ok) {
          windowTarget.removeEventListener('pointerdown', handleGesture);
          windowTarget.removeEventListener('touchstart', handleGesture);
          windowTarget.removeEventListener('keydown', handleGesture);
        }
      });
    };

    windowTarget.addEventListener('pointerdown', handleGesture, { passive: true });
    windowTarget.addEventListener('touchstart', handleGesture, { passive: true });
    windowTarget.addEventListener('keydown', handleGesture, { passive: true });

    const handleVisibility = () => {
      if (!documentTarget || !this.ctx) return;
      if (documentTarget.hidden) {
        if (this.ctx.state === 'running' && typeof this.ctx.suspend === 'function') {
          void this.ctx.suspend();
        }
      } else if (this.unlocked && !this.muted) {
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          void this.ctx.resume();
        }
      }
    };

    if (documentTarget) {
      documentTarget.addEventListener('visibilitychange', handleVisibility);
    }

    this.autoUnlockCleanup = () => {
      windowTarget.removeEventListener('pointerdown', handleGesture);
      windowTarget.removeEventListener('touchstart', handleGesture);
      windowTarget.removeEventListener('keydown', handleGesture);
      if (documentTarget) {
        documentTarget.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }

  public detachAutoUnlock(): void {
    if (this.autoUnlockCleanup) {
      this.autoUnlockCleanup();
      this.autoUnlockCleanup = null;
    }
  }

  public setAudioProfile(profile: AudioProfile): void {
    this.profile = profile;
    this.synth?.setProfile(profile);
  }

  public setLowPowerMode(enabled: boolean): void {
    this.maxVoices = enabled ? 12 : 16;
    this.pruneExpiredVoices(this.nowMs());
    while (this.activeVoices.length > this.maxVoices) {
      this.evictLowestPriorityVoice();
    }
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1);
    this.synth?.setMasterVolume(this.masterVolume);
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public mute(): void {
    this.muted = true;
    this.synth?.setMuted(true);
  }

  public unmute(): void {
    this.muted = false;
    this.synth?.setMuted(false);
  }

  public toggleMute(): boolean {
    if (this.muted) {
      this.unmute();
    } else {
      this.mute();
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public setListenerPosition(x: number, y: number): void {
    this.listenerX = x;
    this.listenerY = y;
  }

  public getZoneConfig(zoneId: AudioZoneId): AudioZoneConfig {
    return ZONES_CONFIG[zoneId] ?? ZONES_CONFIG.awakening;
  }

  public setAcousticZone(zoneId: AudioZoneId): void {
    if (!ZONES_CONFIG[zoneId]) return;
    if (this.currentZone === zoneId && this.unlocked) return;
    this.currentZone = zoneId;
    const zone = ZONES_CONFIG[zoneId];
    if (!zone.musicAllowed && this.bossMusicState !== 'off') {
      this.bossMusicState = 'off';
    }
    if (this.unlocked && this.synth) {
      this.synth.transitionToZone(zone);
    }
  }

  public getAcousticZone(): AudioZoneId {
    return this.currentZone;
  }

  public setTunnelOcclusion(factor: number): void {
    this.tunnelOcclusion = clamp(factor, 0, 1);
    this.synth?.setTunnelOcclusion(this.tunnelOcclusion);
  }

  public setLampState(isOn: boolean): void {
    this.lampOn = isOn;
    this.synth?.setLampState(isOn);
  }

  public setBarrelProximity(proximity: number): void {
    this.barrelProximity = clamp(proximity, 0, 1);
    this.synth?.setBarrelProximity(this.barrelProximity);
  }

  /**
   * Regla de silencio: la música solo se activa en zonas con `musicAllowed === true` (boss_arena).
   */
  public setBossMusicState(state: BossMusicState): void {
    const zone = this.getZoneConfig(this.currentZone);
    if (state !== 'off' && !zone.musicAllowed) {
      // Silencio estricto durante exploración normal
      this.bossMusicState = 'off';
      this.synth?.setBossMusicState('off');
      return;
    }
    this.bossMusicState = state;
    if (this.unlocked && this.synth) {
      this.synth.setBossMusicState(state);
    }
  }

  public getBossMusicState(): BossMusicState {
    return this.bossMusicState;
  }

  public triggerParryDuck(durationMs = 160): void {
    this.parryDuckCount += 1;
    if (this.unlocked && this.synth && !this.muted) {
      this.synth.triggerParryDuck(durationMs);
    }
  }

  /**
   * Firma sonora de EL SILBÓN: escala Do5–Re5–Mi5–Fa5–Sol5–La5–Si5 con paradoja invertida.
   * - `distanceNormalized` alto (0.8–1.0, lejos): suena fuerte, brillante y con eco amplio.
   * - `distanceNormalized` bajo (0.0–0.25, detrás de ti): suena bajo, susurrado (LPF ~1.4 kHz)
   *   y atenúa la música para anunciar emboscada inminente.
   */
  public playSilbonWhistle(distanceNormalized: number, options: PlaySfxOptions = {}): boolean {
    if (!this.unlocked || !this.synth || this.muted) return false;

    const now = this.nowMs();
    this.pruneExpiredVoices(now);

    if (!options.ignoreCooldown) {
      const cooldown = SFX_COOLDOWN_MS.silbon_whistle_far ?? 320;
      const lastAt = this.lastPlayedAtMs.get('silbon_whistle_far');
      if (lastAt !== undefined && now - lastAt < cooldown) {
        return false;
      }
    }

    const priority: VoicePriority = 4;
    if (this.activeVoices.length >= this.maxVoices) {
      if (!this.evictForIncoming(priority)) {
        return false;
      }
    }

    // Paneo direccional sin atenuar por distancia (la distancia ya controla la paradoja invertida)
    let pan = options.pan !== undefined ? clamp(options.pan, -0.75, 0.75) : 0;
    if (options.pan === undefined && options.worldX !== undefined) {
      const lx = options.listenerX ?? this.listenerX;
      pan = clamp((options.worldX - lx) / 220, -0.75, 0.75);
    }

    const handle = this.synth.playSilbonWhistle(distanceNormalized, {
      volume: clamp(options.volume ?? 1.0, 0, 1.5),
      pan,
      pitchScale: options.pitchScale ?? 1.0,
      fullLength: options.fullLength,
    });

    this.lastPlayedAtMs.set('silbon_whistle_far', now);
    this.activeVoices.push({
      id: 'silbon_whistle_far',
      priority,
      startedAtMs: now,
      expiresAtMs: now + Math.max(40, Math.round(handle.durationSec * 1000)),
      handle,
    });
    return true;
  }

  /**
   * Dispara un SFX aplicando resolución de alias, cooldown anti-metralleta,
   * atenuación/paneo espacial 2D y pooling estricto de ≤ 16 voces.
   */
  public playSfx(rawId: SfxId | string, options: PlaySfxOptions = {}): boolean {
    const id = this.resolveSfxId(rawId);
    if (!id) return false;
    if (!this.unlocked || !this.synth || this.muted) return false;

    const now = this.nowMs();
    this.pruneExpiredVoices(now);

    // 1. Cooldown anti-metralleta
    if (!options.ignoreCooldown) {
      const cooldown = SFX_COOLDOWN_MS[id] ?? 0;
      const lastAt = this.lastPlayedAtMs.get(id);
      if (cooldown > 0 && lastAt !== undefined && now - lastAt < cooldown) {
        return false;
      }
    }

    // 2. Atenuación y paneo 2D
    const { volume, pan } = this.computeSpatialMix(options);
    if (volume <= 0.01) return false;

    // 3. Control estricto de polifonía (≤ maxVoices) con robo por prioridad
    const priority = VOICE_PRIORITY[id] ?? 2;
    if (this.activeVoices.length >= this.maxVoices) {
      const evicted = this.evictForIncoming(priority);
      if (!evicted) {
        return false;
      }
    }

    // 4. Micro-variación orgánica de pitch
    const jitter = PITCH_JITTER[id] ?? 0;
    const pitchScale =
      options.pitchScale ??
      (jitter > 0 ? 1 + (Math.random() * 2 - 1) * jitter : 1.0);

    if (id === 'parry_success') {
      this.parryDuckCount += 1;
    }

    const handle = this.synth.playSfx(id, {
      volume,
      pan,
      pitchScale,
    });

    this.lastPlayedAtMs.set(id, now);
    this.activeVoices.push({
      id,
      priority,
      startedAtMs: now,
      expiresAtMs: now + Math.max(40, Math.round(handle.durationSec * 1000)),
      handle,
    });

    return true;
  }

  public getActiveVoiceCount(): number {
    this.pruneExpiredVoices(this.nowMs());
    return this.activeVoices.length;
  }

  public getSnapshot(): AudioManagerSnapshot {
    this.pruneExpiredVoices(this.nowMs());
    return {
      unlocked: this.unlocked,
      supported: this.supported,
      muted: this.muted,
      masterVolume: this.masterVolume,
      profile: this.profile,
      currentZone: this.currentZone,
      tunnelOcclusion: this.tunnelOcclusion,
      lampOn: this.lampOn,
      barrelProximity: this.barrelProximity,
      bossMusicState: this.bossMusicState,
      activeVoices: this.activeVoices.length,
      maxVoices: this.maxVoices,
      parryDuckCount: this.parryDuckCount,
    };
  }

  /**
   * Conecta todos los eventos canónicos del GameEventMap al motor de audio.
   * Devuelve una función de limpieza para desuscribir todos los listeners.
   */
  public bindEventBus(bus: EventBus<GameEventMap>): () => void {
    const mapSurface = (material: SurfaceMaterial): SfxId => {
      switch (material) {
        case 'wood':
          return 'footstep_wood';
        case 'puddle':
          return 'footstep_puddle';
        case 'metal':
          return 'footstep_metal';
        case 'concrete':
        case 'brick':
          return 'footstep_concrete';
      }
    };

    const unsubs: Array<() => void> = [
      bus.on('ui:engravingChar', () => {
        this.playSfx('engraving_scratch');
      }),
      bus.on('ui:nameConfirmed', () => {
        this.playSfx('engraving_confirm', { ignoreCooldown: true });
      }),
      bus.on('player:footstep', ({ material, x, y }) => {
        this.setListenerPosition(x, y);
        this.playSfx(mapSurface(material));
      }),
      bus.on('player:lampToggled', ({ on }) => {
        this.setLampState(on);
        this.playSfx(on ? 'lamp_on' : 'lamp_off', { ignoreCooldown: true });
      }),
      bus.on('player:damaged', ({ sourceX }) => {
        this.playSfx('player_hurt', { worldX: sourceX, ignoreCooldown: true });
      }),
      bus.on('player:healed', () => {
        this.playSfx('thermos_drink', { ignoreCooldown: true });
      }),
      bus.on('player:died', () => {
        this.playSfx('player_death', { ignoreCooldown: true });
        if (
          this.bossMusicState === 'phase1' ||
          this.bossMusicState === 'phase2' ||
          this.bossMusicState === 'phase3'
        ) {
          this.setBossMusicState('defeat');
        }
      }),
      bus.on('player:stateChanged', ({ to }) => {
        if (to === 'DodgeRoll') {
          this.playSfx('dodge_roll');
        } else if (to === 'Jump') {
          this.playSfx('jump_launch');
        } else if (to === 'HeavyCharge') {
          this.playSfx('rebar_charge');
        }
      }),
      bus.on('combat:swing', ({ heavy }) => {
        this.playSfx(heavy ? 'swing_heavy' : 'swing_light');
      }),
      bus.on('combat:hit', ({ critical, x, y }) => {
        this.playSfx(critical ? 'riposte_crit' : 'hit_flesh', { worldX: x, worldY: y });
      }),
      bus.on('combat:parrySuccess', ({ x, y }) => {
        this.playSfx('parry_success', { worldX: x, worldY: y, ignoreCooldown: true });
      }),
      bus.on('combat:riposte', ({ x, y }) => {
        this.playSfx('riposte_crit', { worldX: x, worldY: y, ignoreCooldown: true });
      }),
      bus.on('world:sectorChanged', ({ audioZone }) => {
        this.setAcousticZone(audioZone);
      }),
      bus.on('world:barrelLit', ({ firstTime }) => {
        this.playSfx(firstTime ? 'barrel_ignite' : 'barrel_rest', { ignoreCooldown: true });
      }),
      bus.on('world:barrelRest', () => {
        this.playSfx('barrel_rest', { ignoreCooldown: true });
      }),
      bus.on('world:shortcutUnlocked', () => {
        this.playSfx('shortcut_unlock', { ignoreCooldown: true });
      }),
      bus.on('world:secretRevealed', () => {
        this.playSfx('secret_whisper', { ignoreCooldown: true });
      }),
      bus.on('world:itemPickedUp', () => {
        this.playSfx('item_pickup', { ignoreCooldown: true });
      }),
      bus.on('world:ashMarkRecovered', () => {
        this.playSfx('ash_mark_recover', { ignoreCooldown: true });
      }),
      bus.on('enemy:alerted', ({ x, y }) => {
        this.playSfx('hollowed_alert', { worldX: x, worldY: y });
      }),
      bus.on('fauna:ambushWarn', ({ x, y }) => {
        this.playSfx('caiman_splash_warn', { worldX: x, worldY: y });
      }),
      bus.on('boss:started', () => {
        this.setAcousticZone('boss_arena');
        this.setBossMusicState('phase1');
      }),
      bus.on('boss:phaseChanged', () => {
        this.playSfx('boss_roar', { ignoreCooldown: true });
        this.setBossMusicState('phase2');
      }),
      bus.on('boss:defeated', () => {
        this.setBossMusicState('victory');
      }),
    ];

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }

  public dispose(): void {
    this.detachAutoUnlock();
    for (const voice of this.activeVoices) {
      voice.handle.stop(0.01);
    }
    this.activeVoices = [];
    this.lastPlayedAtMs.clear();
    this.synth?.dispose();
    this.synth = null;
    if (this.ctx && typeof this.ctx.close === 'function') {
      void this.ctx.close();
    }
    this.ctx = null;
    this.unlocked = false;
  }

  // ---------------------------------------------------------------------------
  // HELPERS PRIVADOS
  // ---------------------------------------------------------------------------

  private resolveSfxId(rawId: string): SfxId | null {
    if (rawId in VOICE_PRIORITY) {
      return rawId as SfxId;
    }
    const aliased = SFX_ALIASES[rawId];
    return aliased ?? null;
  }

  private computeSpatialMix(options: PlaySfxOptions): { volume: number; pan: number } {
    let volume = clamp(options.volume ?? 1.0, 0, 1.5);
    let pan = options.pan !== undefined ? clamp(options.pan, -0.75, 0.75) : 0;

    if (options.worldX !== undefined) {
      const lx = options.listenerX ?? this.listenerX;
      const ly = options.listenerY ?? this.listenerY;
      const dx = options.worldX - lx;
      const dy = (options.worldY ?? ly) - ly;

      if (options.pan === undefined) {
        pan = clamp(dx / 220, -0.75, 0.75);
      }

      // Atenuación suave por distancia (pantalla base 480x270; máximo audible ~520 px)
      const dist = Math.hypot(dx, dy * 1.35);
      const maxAudibleDist = 520;
      if (dist >= maxAudibleDist) {
        volume = 0;
      } else if (dist > 48) {
        const falloff = 1 - (dist - 48) / (maxAudibleDist - 48);
        volume *= falloff * falloff;
      }
    }

    return { volume, pan };
  }

  private pruneExpiredVoices(now: number): void {
    if (this.activeVoices.length === 0) return;
    this.activeVoices = this.activeVoices.filter((v) => v.expiresAtMs > now);
  }

  private evictForIncoming(incomingPriority: VoicePriority): boolean {
    let candidateIdx = -1;
    let candidate: ActiveVoiceEntry | null = null;
    for (let i = 0; i < this.activeVoices.length; i++) {
      const v = this.activeVoices[i];
      if (!v) continue;
      // Nunca robar una voz de mayor prioridad que la entrante
      if (v.priority > incomingPriority) continue;
      if (
        candidate === null ||
        v.priority < candidate.priority ||
        (v.priority === candidate.priority && v.startedAtMs < candidate.startedAtMs)
      ) {
        candidateIdx = i;
        candidate = v;
      }
    }

    if (candidateIdx === -1) return false;
    const [removed] = this.activeVoices.splice(candidateIdx, 1);
    removed?.handle.stop(0.02);
    return true;
  }

  private evictLowestPriorityVoice(): void {
    const first = this.activeVoices[0];
    if (!first) return;
    let candidateIdx = 0;
    let best = first;
    for (let i = 1; i < this.activeVoices.length; i++) {
      const v = this.activeVoices[i];
      if (!v) continue;
      if (
        v.priority < best.priority ||
        (v.priority === best.priority && v.startedAtMs < best.startedAtMs)
      ) {
        candidateIdx = i;
        best = v;
      }
    }
    const [removed] = this.activeVoices.splice(candidateIdx, 1);
    removed?.handle.stop(0.02);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampInt(value: number, min: number, max: number): number {
  return Math.round(clamp(value, min, max));
}

/** Instancia global lista para compartir entre escenas de Phaser 3. */
export const audioManager = new AudioManager();
