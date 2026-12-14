/**
 * ProceduralAudioSynth — Sintetizador WebAudio API 100% puro (0 KB de assets externos)
 * para "Ceniza en el Valle" (Soulsvania 2D · Mobile-First · Tono Dark Souls III).
 *
 * - Cero dependencias de Phaser o frameworks externos.
 * - Diseñado para legibilidad táctica en altavoces de teléfono (350 Hz – 4.2 kHz)
 *   y profundidad atmosférica en auriculares.
 * - Genera: paisaje sonoro continuo por zona, goteo irregular de túnel, llama de
 *   lámpara, crepitar de Barril de Brasa, catálogo completo de SFX diegéticos/combate
 *   y música dinámica contenida en Re Frigio (66 BPM) solo para boss_arena.
 */

export type AudioZoneId =
  | 'awakening'
  | 'platform'
  | 'canal'
  | 'sluice'
  | 'boss_arena';

export type AudioProfile = 'mobile_speaker' | 'headphones';

export type BossMusicState =
  | 'off'
  | 'pre_arena'
  | 'phase1'
  | 'phase2'
  | 'phase3'
  | 'victory'
  | 'defeat';

export type SfxId =
  | 'engraving_scratch'
  | 'engraving_confirm'
  | 'footstep_concrete'
  | 'footstep_wood'
  | 'footstep_wood_crack'
  | 'footstep_puddle'
  | 'footstep_metal'
  | 'jump_launch'
  | 'land_heavy'
  | 'swing_light'
  | 'swing_heavy'
  | 'rebar_charge'
  | 'hit_flesh'
  | 'hit_metal'
  | 'parry_success'
  | 'parry_whiff'
  | 'riposte_crit'
  | 'dodge_roll'
  | 'player_hurt'
  | 'player_death'
  | 'lamp_on'
  | 'lamp_off'
  | 'barrel_ignite'
  | 'barrel_rest'
  | 'thermos_drink'
  | 'thermos_empty'
  | 'item_pickup'
  | 'shortcut_unlock'
  | 'ash_mark_recover'
  | 'stamina_empty'
  | 'hollowed_alert'
  | 'hollowed_telegraph'
  | 'hollowed_stagger'
  | 'hollowed_death'
  | 'caiman_splash_warn'
  | 'caiman_bite'
  | 'caiman_submerge'
  | 'boss_step'
  | 'boss_roar'
  | 'silbon_whistle_far'
  | 'silbon_bones_rattle'
  | 'silbon_bone_count_clack'
  | 'silbon_whip_crack'
  | 'silbon_tureco_bark'
  | 'secret_whisper';

export interface AudioZoneConfig {
  id: AudioZoneId;
  label: string;
  lpfHz: number;
  hpfHz: number;
  tunnelOcclusionLpfHz: number;
  ambienceLevel: number;
  dripRatePerSec: number;
  dripLevel: number;
  rainLevel: number;
  windLevel: number;
  metallicHumLevel: number;
  waterLapLevel: number;
  reverbWet: number;
  reverbDecaySec: number;
  musicAllowed: boolean;
  crossfadeSec: number;
}

export interface SynthSfxOptions {
  volume?: number;
  pan?: number;
  pitchScale?: number;
  reverbSend?: number;
  /** Si es true, reproduce la duración completa del MP3 (ej. entrada a la arena). */
  fullLength?: boolean;
}

export interface VoiceHandle {
  readonly durationSec: number;
  stop(fadeSec?: number): void;
}

export type BusName =
  | 'combat_critical'
  | 'foley_player'
  | 'enemies_world'
  | 'music_key'
  | 'ambience';

const EPSILON = 0.0001;

// Escala Re Frigio (D - Eb - F - G - A - Bb - C) para el Mini-Jefe
const D_PHRYGIAN = {
  A1: 55.0,
  D2: 73.42,
  Eb2: 77.78,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  Bb2: 116.54,
  C3: 130.81,
  D3: 146.83,
  Eb3: 155.56,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  D4: 293.66,
} as const;

export class ProceduralAudioSynth {
  private readonly ctx: AudioContext;

  // Cadena Master y Buses (5 buses según docs/06-audio-atmosphere-design.md)
  private readonly masterGain: GainNode;
  private readonly profileHpf: BiquadFilterNode;
  private readonly profilePresence: BiquadFilterNode;
  private readonly masterLimiter: DynamicsCompressorNode;

  private readonly combatBus: GainNode;
  private readonly foleyBus: GainNode;
  private readonly enemiesBus: GainNode;
  private readonly musicBus: GainNode;
  private readonly musicDuckGain: GainNode;
  private readonly musicParryNotch: BiquadFilterNode;
  private readonly ambienceBus: GainNode;
  private readonly ambienceDuckGain: GainNode;
  private readonly ambienceLpf: BiquadFilterNode;
  private readonly ambienceHpf: BiquadFilterNode;
  private readonly reverbSendBus: GainNode;
  private readonly reverbReturnGain: GainNode;
  private readonly convolver: ConvolverNode | null;

  // Buffers compartidos pre-calculados (cero asignaciones por SFX)
  private readonly whiteBuffer: AudioBuffer;
  private readonly pinkBuffer: AudioBuffer;
  private readonly brownBuffer: AudioBuffer;

  // MP3 real del silbido de El Silbón (carga perezosa segura; fallback al synth procedural)
  private silbonWhistleBuffer: AudioBuffer | null = null;
  private silbonWhistleLoadPromise: Promise<void> | null = null;
  private activeSilbonWhistle: VoiceHandle | null = null;

  // Capas continuas del paisaje sonoro
  private ambienceStarted = false;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private metallicHumGain: GainNode | null = null;
  private lampFlameGain: GainNode | null = null;
  private barrelRumbleGain: GainNode | null = null;
  private continuousNodes: AudioScheduledSourceNode[] = [];

  // Estado de zona y timers
  private currentZone: AudioZoneConfig | null = null;
  private tunnelOcclusion = 0;
  private barrelProximity = 0;
  private lampOn = false;
  private muted = false;
  private masterVolume = 0.85;
  private disposed = false;

  // Programadores ligeros de micro-eventos ambientales
  private dripTimer: ReturnType<typeof setTimeout> | null = null;
  private crackleTimer: ReturnType<typeof setTimeout> | null = null;

  // Motor musical contenido del Mini-Jefe (solo boss_arena)
  private bossMusicState: BossMusicState = 'off';
  private bossBeatTimer: ReturnType<typeof setInterval> | null = null;
  private bossStepIndex = 0;
  private phase3BarsElapsed = 0;
  private bossDroneGain: GainNode | null = null;
  private bossDroneNodes: AudioScheduledSourceNode[] = [];

  constructor(ctx: AudioContext, profile: AudioProfile = 'mobile_speaker') {
    this.ctx = ctx;

    // 1. Cadena Master con perfil móvil/auriculares + limitador suave anti-clipping
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.masterVolume;

    this.profileHpf = ctx.createBiquadFilter();
    this.profileHpf.type = 'highpass';

    this.profilePresence = ctx.createBiquadFilter();
    this.profilePresence.type = 'peaking';
    this.profilePresence.frequency.value = 2500;
    this.profilePresence.Q.value = 1.1;

    this.masterLimiter = ctx.createDynamicsCompressor();
    this.masterLimiter.threshold.value = -3;
    this.masterLimiter.knee.value = 12;
    this.masterLimiter.ratio.value = 10;
    this.masterLimiter.attack.value = 0.003;
    this.masterLimiter.release.value = 0.14;

    this.masterGain.connect(this.profileHpf);
    this.profileHpf.connect(this.profilePresence);
    this.profilePresence.connect(this.masterLimiter);
    this.masterLimiter.connect(ctx.destination);

    // 2. Buses jerárquicos
    this.combatBus = ctx.createGain();
    this.combatBus.gain.value = 0.95;
    this.combatBus.connect(this.masterGain);

    this.foleyBus = ctx.createGain();
    this.foleyBus.gain.value = 0.78;
    this.foleyBus.connect(this.masterGain);

    this.enemiesBus = ctx.createGain();
    this.enemiesBus.gain.value = 0.72;
    this.enemiesBus.connect(this.masterGain);

    // Bus de música: notch suave en 2.6-3.4 kHz para que el parry siempre corte la mezcla
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.56;
    this.musicParryNotch = ctx.createBiquadFilter();
    this.musicParryNotch.type = 'peaking';
    this.musicParryNotch.frequency.value = 3000;
    this.musicParryNotch.Q.value = 1.4;
    this.musicParryNotch.gain.value = -3.0;
    this.musicDuckGain = ctx.createGain();
    this.musicDuckGain.gain.value = 1.0;

    this.musicBus.connect(this.musicParryNotch);
    this.musicParryNotch.connect(this.musicDuckGain);
    this.musicDuckGain.connect(this.masterGain);

    // Bus ambiental con filtros dinámicos de túnel + ducking
    this.ambienceBus = ctx.createGain();
    this.ambienceBus.gain.value = 0.65;
    this.ambienceHpf = ctx.createBiquadFilter();
    this.ambienceHpf.type = 'highpass';
    this.ambienceHpf.frequency.value = 85;
    this.ambienceLpf = ctx.createBiquadFilter();
    this.ambienceLpf.type = 'lowpass';
    this.ambienceLpf.frequency.value = 7500;
    this.ambienceDuckGain = ctx.createGain();
    this.ambienceDuckGain.gain.value = 1.0;

    this.ambienceBus.connect(this.ambienceHpf);
    this.ambienceHpf.connect(this.ambienceLpf);
    this.ambienceLpf.connect(this.ambienceDuckGain);
    this.ambienceDuckGain.connect(this.masterGain);

    // 3. Reverb sintética de bóveda húmeda (0 KB en disco)
    this.reverbSendBus = ctx.createGain();
    this.reverbSendBus.gain.value = 1.0;
    this.reverbReturnGain = ctx.createGain();
    this.reverbReturnGain.gain.value = 0.28;

    this.convolver = this.createSyntheticTunnelReverb(1.9, 3.1);
    if (this.convolver) {
      this.reverbSendBus.connect(this.convolver);
      this.convolver.connect(this.reverbReturnGain);
      this.reverbReturnGain.connect(this.ambienceDuckGain);
    }

    // 4. Buffers reutilizables de ruido (4 segundos seamless)
    this.whiteBuffer = this.createNoiseBuffer('white', 4.0);
    this.pinkBuffer = this.createNoiseBuffer('pink', 4.0);
    this.brownBuffer = this.createNoiseBuffer('brown', 4.0);

    this.setProfile(profile);
  }

  public setProfile(profile: AudioProfile): void {
    const now = this.ctx.currentTime;
    if (profile === 'mobile_speaker') {
      this.profileHpf.frequency.setTargetAtTime(110, now, 0.04);
      this.profilePresence.gain.setTargetAtTime(1.6, now, 0.04);
    } else {
      this.profileHpf.frequency.setTargetAtTime(42, now, 0.04);
      this.profilePresence.gain.setTargetAtTime(0.0, now, 0.04);
    }
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume, 0, 1);
    this.applyMasterGain(0.04);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain(0.03);
  }

  private applyMasterGain(timeConstant: number): void {
    const target = this.muted ? 0 : this.masterVolume;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, timeConstant);
  }

  /**
   * Inicializa las capas continuas del paisaje sonoro tras desbloquear el AudioContext.
   */
  public startAmbience(zone: AudioZoneConfig): void {
    this.currentZone = zone;
    if (!this.ambienceStarted) {
      this.ambienceStarted = true;
      this.buildContinuousAmbienceBeds();
      this.scheduleNextDrip();
      this.scheduleNextCrackle();
    }
    this.applyZoneConfig(zone, 0.4);
  }

  public transitionToZone(zone: AudioZoneConfig): void {
    this.currentZone = zone;
    if (!this.ambienceStarted) {
      this.startAmbience(zone);
      return;
    }
    this.applyZoneConfig(zone, Math.max(0.25, zone.crossfadeSec));
    if (!zone.musicAllowed && this.bossMusicState !== 'off') {
      this.setBossMusicState('off');
    }
  }

  public setTunnelOcclusion(factor: number): void {
    this.tunnelOcclusion = clamp(factor, 0, 1);
    if (this.currentZone) {
      this.updateAmbienceFilters(this.currentZone, 0.35);
    }
  }

  public setLampState(isOn: boolean): void {
    this.lampOn = isOn;
    if (this.lampFlameGain) {
      const now = this.ctx.currentTime;
      const target = isOn ? 0.042 : 0.0;
      this.lampFlameGain.gain.cancelScheduledValues(now);
      this.lampFlameGain.gain.setTargetAtTime(target, now, 0.08);
    }
  }

  public setBarrelProximity(proximity: number): void {
    this.barrelProximity = clamp(proximity, 0, 1);
    const now = this.ctx.currentTime;
    if (this.barrelRumbleGain) {
      this.barrelRumbleGain.gain.cancelScheduledValues(now);
      this.barrelRumbleGain.gain.setTargetAtTime(this.barrelProximity * 0.24, now, 0.14);
    }
    // Burbuja psicológica cálida: reduce levemente el frío ambiental al acercarse al Barril
    if (this.currentZone) {
      this.updateAmbienceLevel(this.currentZone, 0.25);
    }
  }

  /**
   * Ducking sincronizado con el hitstop del Parry (por defecto 160 ms, rango 150–167 ms / 10 frames).
   */
  public triggerParryDuck(durationMs = 160): void {
    const now = this.ctx.currentTime;
    const holdSec = clamp(durationMs, 80, 300) / 1000;
    const duckLinear = 0.316; // ≈ -10 dB

    for (const node of [this.ambienceDuckGain, this.musicDuckGain]) {
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(node.gain.value || 1.0, now);
      node.gain.linearRampToValueAtTime(duckLinear, now + 0.008);
      node.gain.setValueAtTime(duckLinear, now + holdSec);
      node.gain.linearRampToValueAtTime(1.0, now + holdSec + 0.14);
    }
  }

  /**
   * Ducking de música cuando suena el Silbido Invertido de peligro máximo (corta la respiración).
   */
  public triggerWhistleMusicDuck(durationMs = 1550): void {
    const now = this.ctx.currentTime;
    const holdSec = clamp(durationMs, 300, 2600) / 1000;
    const duckLinear = 0.28; // ≈ -11 dB en música para destacar el silbido susurrado

    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setValueAtTime(this.musicDuckGain.gain.value || 1.0, now);
    this.musicDuckGain.gain.linearRampToValueAtTime(duckLinear, now + 0.08);
    this.musicDuckGain.gain.setValueAtTime(duckLinear, now + holdSec);
    this.musicDuckGain.gain.linearRampToValueAtTime(1.0, now + holdSec + 0.35);
  }

  /**
   * Breve velo de filtro paso bajo en el ambiente al recibir daño (sin afectar el bus crítico).
   */
  public triggerHurtAmbienceDip(durationSec = 0.38): void {
    if (!this.currentZone) return;
    const now = this.ctx.currentTime;
    const baseLpf = this.computeZoneLpf(this.currentZone);
    this.ambienceLpf.frequency.cancelScheduledValues(now);
    this.ambienceLpf.frequency.setValueAtTime(baseLpf, now);
    this.ambienceLpf.frequency.exponentialRampToValueAtTime(1350, now + 0.04);
    this.ambienceLpf.frequency.setValueAtTime(1350, now + durationSec * 0.55);
    this.ambienceLpf.frequency.exponentialRampToValueAtTime(
      Math.max(400, baseLpf),
      now + durationSec,
    );
  }

  // ---------------------------------------------------------------------------
  // MÚSICA CONTENIDA DEL MINI-JEFE (Solo boss_arena — Re Frigio · 66 BPM)
  // ---------------------------------------------------------------------------

  public setBossMusicState(state: BossMusicState): void {
    if (this.bossMusicState === state) return;
    const prevState = this.bossMusicState;
    this.bossMusicState = state;

    if (state === 'off') {
      this.stopBossMusic(0.8);
      if (this.currentZone) {
        this.updateAmbienceLevel(this.currentZone, 0.8);
      }
      return;
    }

    if (state === 'pre_arena') {
      this.stopBossBeatLoop();
      // Silencio presurizado previo a la arena (-12 dB al ambiente)
      const now = this.ctx.currentTime;
      this.ambienceBus.gain.cancelScheduledValues(now);
      this.ambienceBus.gain.setTargetAtTime(0.14, now, 0.35);
      this.ensureBossDrone(0.16);
      return;
    }

    if (state === 'phase1') {
      this.ensureBossDrone(0.24);
      if (prevState !== 'phase2' && prevState !== 'phase3') {
        this.bossStepIndex = 0;
        this.phase3BarsElapsed = 0;
      }
      this.startBossBeatLoop();
      return;
    }

    if (state === 'phase2') {
      this.ensureBossDrone(0.32);
      // Golpe sordo del saco al estirarse en Fase 2
      this.playSackThump(0.38, 0.9);
      this.startBossBeatLoop();
      return;
    }

    if (state === 'phase3') {
      this.ensureBossDrone(0.42);
      this.phase3BarsElapsed = 0;
      // Chasquido seco del mandador + impacto metálico grave al entrar en Ceniza del Mandador
      this.playIndustrialMetalHit(0.44, 0.82);
      this.startBossBeatLoop();
      return;
    }

    if (state === 'victory') {
      this.stopBossBeatLoop();
      this.fadeOutBossDrone(1.0);
      this.playBossVictoryCadence();
      if (this.currentZone) {
        this.updateAmbienceLevel(this.currentZone, 1.8);
      }
      return;
    }

    if (state === 'defeat') {
      this.stopBossBeatLoop();
      this.fadeOutBossDrone(2.0);
      this.playIndustrialMetalHit(0.32, 0.65);
    }
  }

  private ensureBossDrone(level: number): void {
    const now = this.ctx.currentTime;
    if (!this.bossDroneGain) {
      const droneGain = this.ctx.createGain();
      droneGain.gain.setValueAtTime(EPSILON, now);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 230;
      filter.Q.value = 0.9;

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = D_PHRYGIAN.D2;

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = D_PHRYGIAN.D2 * 1.004; // Batimiento orgánico de contrabajo

      const oscSub = this.ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.value = D_PHRYGIAN.A1;

      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.45;

      osc1.connect(filter);
      osc2.connect(filter);
      oscSub.connect(subGain);
      subGain.connect(filter);

      filter.connect(droneGain);
      droneGain.connect(this.musicBus);
      droneGain.connect(this.reverbSendBus);

      osc1.start(now);
      osc2.start(now);
      oscSub.start(now);

      this.bossDroneGain = droneGain;
      this.bossDroneNodes = [osc1, osc2, oscSub];
    }

    this.bossDroneGain.gain.cancelScheduledValues(now);
    this.bossDroneGain.gain.setTargetAtTime(level, now, 0.45);
  }

  private startBossBeatLoop(): void {
    if (this.bossBeatTimer !== null) return;
    // 66 BPM -> 909 ms por negra; usamos subdivisión de corcheas (454 ms) para Fase 2
    const eighthMs = Math.round((60 / 66 / 2) * 1000);
    this.tickBossMusic();
    this.bossBeatTimer = setInterval(() => {
      if (this.disposed || this.muted) return;
      this.tickBossMusic();
    }, eighthMs);
  }

  private tickBossMusic(): void {
    if (
      this.bossMusicState !== 'phase1' &&
      this.bossMusicState !== 'phase2' &&
      this.bossMusicState !== 'phase3'
    ) {
      return;
    }
    const step = this.bossStepIndex % 48; // 8 compases de 3/4 en corcheas (6 corcheas/compás)
    const isPhase1 = this.bossMusicState === 'phase1';
    const isPhase2 = this.bossMusicState === 'phase2';
    const isPhase3 = this.bossMusicState === 'phase3';

    if (isPhase3 && step % 6 === 0) {
      this.phase3BarsElapsed = Math.min(16, this.phase3BarsElapsed + 1);
    }
    // Crescendo fúnebre progresivo en Fase 3 (1.0 -> 1.45)
    const phase3Crescendo = isPhase3 ? 1.0 + (this.phase3BarsElapsed / 16) * 0.45 : 1.0;

    // Fase 1: chelo grave solitario + viento helado de cumbre (sin percusión pesada)
    const celloMotif: Record<number, { freq: number; dur: number; gain: number }> = {
      0: { freq: D_PHRYGIAN.D3, dur: 2.3, gain: 0.23 },
      6: { freq: D_PHRYGIAN.Eb3, dur: 2.2, gain: 0.25 },
      12: { freq: D_PHRYGIAN.D3, dur: 2.1, gain: 0.21 },
      18: { freq: D_PHRYGIAN.C3, dur: 2.3, gain: 0.19 },
      24: { freq: D_PHRYGIAN.Bb2, dur: 2.3, gain: 0.21 },
      30: { freq: D_PHRYGIAN.A2, dur: 2.4, gain: 0.23 },
      36: { freq: D_PHRYGIAN.Eb3, dur: 1.9, gain: 0.24 },
      42: { freq: D_PHRYGIAN.D3, dur: 2.5, gain: 0.22 },
    };

    const note = celloMotif[step];
    if (note) {
      const celloScale = isPhase3 ? 1.2 * phase3Crescendo : isPhase2 ? 1.08 : 0.95;
      this.playBowedCelloNote(note.freq, note.dur, note.gain * celloScale);
    }

    if (isPhase1 && step % 24 === 0) {
      this.playColdSummitGust(4.2, 0.16);
    }

    // Fase 2: percusión sorda rítmica (golpes de saco) + cuerdas disonantes (se atenúan en silbido)
    if (isPhase2 || isPhase3) {
      if (step % 6 === 0) {
        this.playSackThump((isPhase3 ? 0.34 : 0.28) * phase3Crescendo, 0.95);
      } else if (step % 6 === 3) {
        this.playSackThump((isPhase3 ? 0.24 : 0.18) * phase3Crescendo, 1.18);
      }
      if (step % 2 === 0) {
        const tremFreq = step % 12 < 6 ? D_PHRYGIAN.D3 : D_PHRYGIAN.Eb3;
        this.playBowedCelloNote(
          tremFreq * 2,
          0.42,
          (isPhase3 ? 0.07 : 0.05) * phase3Crescendo,
        );
      }
    }

    // Fase 3 (Ceniza del Mandador): coro sombrío y trágico en crescendo fúnebre + metal seco
    if (isPhase3) {
      if (step % 12 === 0) {
        this.playIndustrialMetalHit(0.26 * phase3Crescendo, 0.92);
      }
      if (step % 16 === 0) {
        const chords: number[][] = [
          [D_PHRYGIAN.D3, D_PHRYGIAN.F3, D_PHRYGIAN.A3],
          [D_PHRYGIAN.Eb3, D_PHRYGIAN.G3, D_PHRYGIAN.Bb3],
          [D_PHRYGIAN.C3, D_PHRYGIAN.Eb3, D_PHRYGIAN.G3],
        ];
        const chord = chords[Math.floor(step / 16) % chords.length] ?? chords[0]!;
        this.playGhostlyChoirPad(chord, 5.2, 0.16 * phase3Crescendo);
      }
    }

    this.bossStepIndex = (this.bossStepIndex + 1) % 48;
  }

  private playColdSummitGust(durationSec: number, gainPeak: number): void {
    const now = this.ctx.currentTime;
    const wind = this.createLoopNoise('pink', now, durationSec);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.linearRampToValueAtTime(980, now + durationSec * 0.45);
    bp.frequency.linearRampToValueAtTime(420, now + durationSec);
    bp.Q.value = 3.2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(EPSILON, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + durationSec * 0.35);
    env.gain.exponentialRampToValueAtTime(EPSILON, now + durationSec);

    wind.connect(bp);
    bp.connect(env);
    env.connect(this.musicBus);
    env.connect(this.reverbSendBus);
  }

  private playSackThump(gainPeak: number, pitchMul: number): void {
    const now = this.ctx.currentTime;
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(gainPeak, now);
    out.gain.exponentialRampToValueAtTime(EPSILON, now + 0.32);

    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(108 * pitchMul, now);
    thump.frequency.exponentialRampToValueAtTime(44 * pitchMul, now + 0.16);

    const cloth = this.createLoopNoise('brown', now, 0.18);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420 * pitchMul;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(0.55, now);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.16);

    thump.connect(out);
    cloth.connect(lp);
    lp.connect(cG);
    cG.connect(out);
    out.connect(this.musicBus);

    thump.start(now);
    thump.stop(now + 0.34);
  }

  private playBowedCelloNote(freq: number, durationSec: number, gainPeak: number): void {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    // Vibrato contenido
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = freq * 0.006;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(980, now + durationSec * 0.35);
    filter.frequency.linearRampToValueAtTime(480, now + durationSec);
    filter.Q.value = 1.6;

    const env = this.ctx.createGain();
    const attack = Math.min(0.24, durationSec * 0.3);
    env.gain.setValueAtTime(EPSILON, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + attack);
    env.gain.setValueAtTime(gainPeak * 0.85, now + durationSec * 0.72);
    env.gain.exponentialRampToValueAtTime(EPSILON, now + durationSec);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);
    env.connect(this.reverbSendBus);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + durationSec + 0.05);
    lfo.stop(now + durationSec + 0.05);
  }

  private playIndustrialMetalHit(gainPeak: number, pitchMul: number): void {
    const now = this.ctx.currentTime;
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(gainPeak, now);
    out.gain.exponentialRampToValueAtTime(EPSILON, now + 0.42);

    // Golpe sordo metálico (plancha de acero seca)
    const body = this.ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(145 * pitchMul, now);
    body.frequency.exponentialRampToValueAtTime(52 * pitchMul, now + 0.16);

    const ring = this.ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(412 * pitchMul, now);

    const ringGain = this.ctx.createGain();
    ringGain.gain.setValueAtTime(0.32, now);
    ringGain.gain.exponentialRampToValueAtTime(EPSILON, now + 0.28);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.pinkBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950 * pitchMul;
    bp.Q.value = 2.2;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, now);
    noiseGain.gain.exponentialRampToValueAtTime(EPSILON, now + 0.12);

    body.connect(out);
    ring.connect(ringGain);
    ringGain.connect(out);
    noise.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(out);

    out.connect(this.musicBus);

    body.start(now);
    ring.start(now);
    noise.start(now);
    body.stop(now + 0.45);
    ring.stop(now + 0.45);
    noise.stop(now + 0.2);
  }

  private playGhostlyChoirPad(freqs: number[], durationSec: number, gainPeak: number): void {
    const now = this.ctx.currentTime;
    const mix = this.ctx.createGain();
    mix.gain.setValueAtTime(EPSILON, now);
    mix.gain.linearRampToValueAtTime(gainPeak, now + 1.1);
    mix.gain.setValueAtTime(gainPeak * 0.9, now + durationSec - 1.3);
    mix.gain.exponentialRampToValueAtTime(EPSILON, now + durationSec);

    // Dos formantes vocales cerrados ("oo" oscuro) sin invadir la banda de parry
    const formant1 = this.ctx.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.value = 430;
    formant1.Q.value = 3.2;

    const formant2 = this.ctx.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.value = 910;
    formant2.Q.value = 4.0;

    mix.connect(formant1);
    mix.connect(formant2);
    formant1.connect(this.musicBus);
    formant2.connect(this.musicBus);
    formant1.connect(this.reverbSendBus);

    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(mix);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    }
  }

  private playBossVictoryCadence(): void {
    // Quinta vacía D-A liberadora y fúnebre que se disuelve en el silencio del túnel
    this.playBowedCelloNote(D_PHRYGIAN.D2, 4.8, 0.22);
    this.playBowedCelloNote(D_PHRYGIAN.A2, 4.6, 0.18);
    this.playBowedCelloNote(D_PHRYGIAN.D3, 5.2, 0.2);
  }

  private stopBossBeatLoop(): void {
    if (this.bossBeatTimer !== null) {
      clearInterval(this.bossBeatTimer);
      this.bossBeatTimer = null;
    }
  }

  private fadeOutBossDrone(fadeSec: number): void {
    if (!this.bossDroneGain) return;
    const now = this.ctx.currentTime;
    const gainNode = this.bossDroneGain;
    const nodes = this.bossDroneNodes;
    this.bossDroneGain = null;
    this.bossDroneNodes = [];

    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(Math.max(EPSILON, gainNode.gain.value), now);
    gainNode.gain.exponentialRampToValueAtTime(EPSILON, now + fadeSec);
    for (const node of nodes) {
      try {
        node.stop(now + fadeSec + 0.05);
      } catch {
        // Nodo ya detenido
      }
    }
  }

  private stopBossMusic(fadeSec: number): void {
    this.stopBossBeatLoop();
    this.fadeOutBossDrone(fadeSec);
  }

  // ---------------------------------------------------------------------------
  // CATÁLOGO DE SFX PROCEDURALES (Combate, Foley, Luz/Fuego, Enemigos, UI)
  // ---------------------------------------------------------------------------

  public playSfx(id: SfxId, options: SynthSfxOptions = {}): VoiceHandle {
    const vol = clamp(options.volume ?? 1.0, 0, 1.5);
    const pan = clamp(options.pan ?? 0, -0.75, 0.75);
    const pitch = clamp(options.pitchScale ?? 1.0, 0.65, 1.45);

    switch (id) {
      case 'engraving_scratch':
        return this.sfxEngravingScratch(vol, pan, pitch);
      case 'engraving_confirm':
        return this.sfxEngravingConfirm(vol, pan);
      case 'footstep_concrete':
        return this.sfxFootstepConcrete(vol, pan, pitch);
      case 'footstep_wood':
        return this.sfxFootstepWood(vol, pan, pitch);
      case 'footstep_wood_crack':
        return this.sfxFootstepWoodCrack(vol, pan, pitch);
      case 'footstep_puddle':
        return this.sfxFootstepPuddle(vol, pan, pitch);
      case 'footstep_metal':
        return this.sfxFootstepMetal(vol, pan, pitch);
      case 'jump_launch':
        return this.sfxJumpLaunch(vol, pan, pitch);
      case 'land_heavy':
        return this.sfxLandHeavy(vol, pan);
      case 'swing_light':
        return this.sfxSwing(vol, pan, pitch, false);
      case 'swing_heavy':
        return this.sfxSwing(vol, pan, pitch, true);
      case 'rebar_charge':
        return this.sfxRebarCharge(vol, pan);
      case 'hit_flesh':
        return this.sfxHitFlesh(vol, pan, pitch);
      case 'hit_metal':
        return this.sfxHitMetal(vol, pan, pitch);
      case 'parry_success':
        return this.sfxParrySuccess(vol, pan, pitch);
      case 'parry_whiff':
        return this.sfxParryWhiff(vol, pan, pitch);
      case 'riposte_crit':
        return this.sfxRiposteCrit(vol, pan);
      case 'dodge_roll':
        return this.sfxDodgeRoll(vol, pan, pitch);
      case 'player_hurt':
        return this.sfxPlayerHurt(vol, pan);
      case 'player_death':
        return this.sfxPlayerDeath(vol);
      case 'lamp_on':
        return this.sfxLampOn(vol, pan);
      case 'lamp_off':
        return this.sfxLampOff(vol, pan);
      case 'barrel_ignite':
        return this.sfxBarrelIgnite(vol, pan);
      case 'barrel_rest':
        return this.sfxBarrelRest(vol, pan);
      case 'thermos_drink':
        return this.sfxThermosDrink(vol, pan);
      case 'thermos_empty':
        return this.sfxThermosEmpty(vol, pan);
      case 'item_pickup':
        return this.sfxItemPickup(vol, pan);
      case 'shortcut_unlock':
        return this.sfxShortcutUnlock(vol, pan);
      case 'ash_mark_recover':
        return this.sfxAshMarkRecover(vol, pan);
      case 'stamina_empty':
        return this.sfxStaminaEmpty(vol, pan);
      case 'hollowed_alert':
        return this.sfxHollowedAlert(vol, pan, pitch);
      case 'hollowed_telegraph':
        return this.sfxHollowedTelegraph(vol, pan, pitch);
      case 'hollowed_stagger':
        return this.sfxHollowedStagger(vol, pan);
      case 'hollowed_death':
        return this.sfxHollowedDeath(vol, pan);
      case 'caiman_splash_warn':
        return this.sfxCaimanSplashWarn(vol, pan);
      case 'caiman_bite':
        return this.sfxCaimanBite(vol, pan);
      case 'caiman_submerge':
        return this.sfxCaimanSubmerge(vol, pan);
      case 'boss_step':
        return this.sfxBossStep(vol, pan, pitch);
      case 'boss_roar':
        return this.sfxBossRoar(vol, pan);
      case 'silbon_whistle_far':
        return this.playSilbonWhistle(0.12, { pan, volume: vol, pitchScale: pitch });
      case 'silbon_bones_rattle':
        return this.sfxSilbonBonesRattle(vol, pan, pitch);
      case 'silbon_bone_count_clack':
        return this.sfxSilbonBoneCountClack(vol, pan, pitch);
      case 'silbon_whip_crack':
        return this.sfxSilbonWhipCrack(vol, pan, pitch);
      case 'silbon_tureco_bark':
        return this.sfxSilbonTurecoBark(vol, pan, pitch);
      case 'secret_whisper':
        return this.sfxSecretWhisper(vol, pan);
    }
  }

  // --- Recetas individuales de SFX ---

  private sfxEngravingScratch(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.145;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.72, pan, 0.22);

    const noise = this.createLoopNoise('white', now, dur);
    const bp1 = this.ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(2150 * pitch, now);
    bp1.frequency.linearRampToValueAtTime(2650 * pitch, now + dur);
    bp1.Q.value = 10;

    const bp2 = this.ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(3750 * pitch, now);
    bp2.frequency.linearRampToValueAtTime(3200 * pitch, now + dur);
    bp2.Q.value = 12;

    // Modulación AM áspera simulando el grano del acero raspando chapa
    const amGain = this.ctx.createGain();
    amGain.gain.setValueAtTime(0.65, now);
    const amLfo = this.ctx.createOscillator();
    const amDepth = this.ctx.createGain();
    amLfo.frequency.value = 68 * pitch;
    amDepth.gain.value = 0.35;
    amLfo.connect(amDepth);
    amDepth.connect(amGain.gain);

    // Micro-resonancia de placa metálica delgada
    const plateRing = this.ctx.createOscillator();
    plateRing.type = 'triangle';
    plateRing.frequency.setValueAtTime(1440 * pitch, now);
    const ringGain = this.ctx.createGain();
    ringGain.gain.setValueAtTime(0.14, now);
    ringGain.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(EPSILON, now);
    env.gain.linearRampToValueAtTime(1.0, now + 0.014);
    env.gain.setValueAtTime(0.82, now + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    noise.connect(bp1);
    noise.connect(bp2);
    bp1.connect(amGain);
    bp2.connect(amGain);
    amGain.connect(env);
    plateRing.connect(ringGain);
    ringGain.connect(env);
    env.connect(out);

    amLfo.start(now);
    plateRing.start(now);
    amLfo.stop(now + dur + 0.02);
    plateRing.stop(now + dur + 0.02);
    sources.push(noise, amLfo, plateRing);

    return this.finishVoice(out, sources, dur);
  }

  private sfxEngravingConfirm(vol: number, pan: number): VoiceHandle {
    const dur = 0.42;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.78, pan, 0.3);

    // Trazo final + golpe seco de placa cayendo contra el pecho/cadena
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(980, now + 0.08);
    osc1.frequency.exponentialRampToValueAtTime(760, now + 0.36);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2480, now + 0.08);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(EPSILON, now);
    env.gain.setValueAtTime(EPSILON, now + 0.075);
    env.gain.linearRampToValueAtTime(0.75, now + 0.088);
    env.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    osc1.connect(env);
    osc2.connect(env);
    env.connect(out);

    osc1.start(now + 0.075);
    osc2.start(now + 0.075);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
    sources.push(osc1, osc2);

    return this.finishVoice(out, sources, dur);
  }

  private sfxFootstepConcrete(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.12;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.46, pan, 0.25);

    const body = this.ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(155 * pitch, now);
    body.frequency.exponentialRampToValueAtTime(62 * pitch, now + 0.05);
    const bodyGain = this.ctx.createGain();
    bodyGain.gain.setValueAtTime(0.55, now);
    bodyGain.gain.exponentialRampToValueAtTime(EPSILON, now + 0.065);

    const grit = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950 * pitch;
    bp.Q.value = 1.3;
    const gritGain = this.ctx.createGain();
    gritGain.gain.setValueAtTime(EPSILON, now);
    gritGain.gain.linearRampToValueAtTime(0.7, now + 0.008);
    gritGain.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    body.connect(bodyGain);
    bodyGain.connect(out);
    grit.connect(bp);
    bp.connect(gritGain);
    gritGain.connect(out);

    body.start(now);
    body.stop(now + 0.08);
    sources.push(body, grit);

    return this.finishVoice(out, sources, dur);
  }

  private sfxFootstepWood(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.16;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.52, pan, 0.22);

    const knock = this.ctx.createOscillator();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(280 * pitch, now);
    knock.frequency.exponentialRampToValueAtTime(135 * pitch, now + 0.075);
    const knockGain = this.ctx.createGain();
    knockGain.gain.setValueAtTime(0.6, now);
    knockGain.gain.exponentialRampToValueAtTime(EPSILON, now + 0.09);

    const creak = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 430 * pitch;
    bp.Q.value = 4.2;
    const creakGain = this.ctx.createGain();
    creakGain.gain.setValueAtTime(EPSILON, now);
    creakGain.gain.linearRampToValueAtTime(0.55, now + 0.012);
    creakGain.gain.linearRampToValueAtTime(0.38, now + 0.05);
    creakGain.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    knock.connect(knockGain);
    knockGain.connect(out);
    creak.connect(bp);
    bp.connect(creakGain);
    creakGain.connect(out);

    knock.start(now);
    knock.stop(now + 0.1);
    sources.push(knock, creak);

    return this.finishVoice(out, sources, dur);
  }

  private sfxFootstepWoodCrack(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.28;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.72, pan, 0.28);

    // Doble astillamiento agudo de tablón fracturado cediendo sobre El Canal Hondo
    for (const [offset, freq] of [
      [0, 1850 * pitch],
      [0.085, 2950 * pitch],
    ] as const) {
      const n = this.createLoopNoise('white', now + offset, 0.14);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 5.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(EPSILON, now + offset);
      g.gain.linearRampToValueAtTime(0.85, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(EPSILON, now + offset + 0.13);
      n.connect(bp);
      bp.connect(g);
      g.connect(out);
      sources.push(n);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxFootstepPuddle(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.19;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.5, pan, 0.32);

    const splash = this.createLoopNoise('white', now, dur);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1250 * pitch;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(1400 * pitch, now + dur);
    bp.Q.value = 1.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.75, now + 0.015);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    splash.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(out);
    sources.push(splash);

    return this.finishVoice(out, sources, dur);
  }

  private sfxFootstepMetal(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.15;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.52, pan, 0.34);

    // Peldaño metálico hueco oxidado
    for (const [freq, amp] of [
      [460 * pitch, 0.45],
      [1140 * pitch, 0.3],
    ] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      sources.push(osc);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxJumpLaunch(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.12;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.42, pan, 0.14);

    const cloth = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(1150 * pitch, now + dur);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.65, now + 0.02);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    cloth.connect(bp);
    bp.connect(g);
    g.connect(out);
    sources.push(cloth);

    return this.finishVoice(out, sources, dur);
  }

  private sfxLandHeavy(vol: number, pan: number): VoiceHandle {
    const dur = 0.3;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.68, pan, 0.3);

    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.16);
    const thudG = this.ctx.createGain();
    thudG.gain.setValueAtTime(0.85, now);
    thudG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.22);

    const noise = this.createLoopNoise('brown', now, dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 850;
    const nG = this.ctx.createGain();
    nG.gain.setValueAtTime(0.6, now);
    nG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    thud.connect(thudG);
    thudG.connect(out);
    noise.connect(lp);
    lp.connect(nG);
    nG.connect(out);

    thud.start(now);
    thud.stop(now + 0.24);
    sources.push(thud, noise);

    return this.finishVoice(out, sources, dur);
  }

  private sfxSwing(vol: number, pan: number, pitch: number, heavy: boolean): VoiceHandle {
    const dur = heavy ? 0.3 : 0.18;
    const { now, out, sources } = this.beginVoice(
      'foley_player',
      vol * (heavy ? 0.72 : 0.56),
      pan,
      0.18,
    );

    const air = this.createLoopNoise(heavy ? 'brown' : 'pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((heavy ? 210 : 380) * pitch, now);
    bp.frequency.exponentialRampToValueAtTime((heavy ? 880 : 1550) * pitch, now + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime((heavy ? 240 : 460) * pitch, now + dur);
    bp.Q.value = heavy ? 1.8 : 2.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.9, now + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    air.connect(bp);
    bp.connect(g);
    g.connect(out);
    sources.push(air);

    if (heavy) {
      const hum = this.ctx.createOscillator();
      hum.type = 'triangle';
      hum.frequency.setValueAtTime(175 * pitch, now);
      hum.frequency.exponentialRampToValueAtTime(88 * pitch, now + dur);
      const hG = this.ctx.createGain();
      hG.gain.setValueAtTime(0.32, now);
      hG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
      hum.connect(hG);
      hG.connect(out);
      hum.start(now);
      hum.stop(now + dur + 0.02);
      sources.push(hum);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxRebarCharge(vol: number, pan: number): VoiceHandle {
    const dur = 0.5;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.5, pan, 0.2);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.32, now + dur * 0.85);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    sources.push(osc);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHitFlesh(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.22;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.82, pan, 0.22);

    // Cuerpo grave-medio contundente (audible en móvil)
    const punch = this.ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(185 * pitch, now);
    punch.frequency.exponentialRampToValueAtTime(52 * pitch, now + 0.095);
    const pG = this.ctx.createGain();
    pG.gain.setValueAtTime(0.92, now);
    pG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.14);

    // Transiente húmedo/óseo
    const crunch = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(480 * pitch, now + dur);
    bp.Q.value = 1.5;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(0.75, now);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    punch.connect(pG);
    pG.connect(out);
    crunch.connect(bp);
    bp.connect(cG);
    cG.connect(out);

    punch.start(now);
    punch.stop(now + 0.16);
    sources.push(punch, crunch);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHitMetal(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.3;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.78, pan, 0.35);

    const partials: Array<[number, number]> = [
      [740 * pitch, 0.45],
      [1580 * pitch, 0.34],
      [2890 * pitch, 0.26],
    ];
    for (const [freq, amp] of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      sources.push(osc);
    }

    const spark = this.createLoopNoise('white', now, 0.04);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.55, now);
    sG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.035);
    spark.connect(hp);
    hp.connect(sG);
    sG.connect(out);
    sources.push(spark);

    return this.finishVoice(out, sources, dur);
  }

  /**
   * Firma sonora del juego: resonancia metálica aguda inconfundible (2.4–4.2 kHz)
   * + ancla media-grave + ducking automático de 160 ms (10 frames hitstop).
   */
  private sfxParrySuccess(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.68;
    this.triggerParryDuck(160);

    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.96, pan, 0.48);

    // 1. Chispa transiente de acero chocando
    const spark = this.createLoopNoise('white', now, 0.032);
    const sparkBp = this.ctx.createBiquadFilter();
    sparkBp.type = 'bandpass';
    sparkBp.frequency.value = 4100 * pitch;
    sparkBp.Q.value = 2.0;
    const sparkG = this.ctx.createGain();
    sparkG.gain.setValueAtTime(0.95, now);
    sparkG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.03);
    spark.connect(sparkBp);
    sparkBp.connect(sparkG);
    sparkG.connect(out);
    sources.push(spark);

    // 2. Campana industrial inarmónica (rango óptimo de altavoz móvil)
    const partials: Array<[number, OscillatorType, number, number]> = [
      [360 * pitch, 'sine', 0.42, 0.35],
      [1190 * pitch, 'triangle', 0.48, 0.52],
      [2680 * pitch, 'sine', 0.54, 0.65],
      [3420 * pitch, 'sine', 0.42, 0.6],
      [4120 * pitch, 'sine', 0.28, 0.46],
    ];

    for (const [freq, type, amp, decay] of partials) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      // Micro-inflexión metálica en los primeros 18 ms
      osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + decay);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(EPSILON, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.004);
      g.gain.exponentialRampToValueAtTime(EPSILON, now + decay);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + decay + 0.03);
      sources.push(osc);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxParryWhiff(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.13;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.45, pan, 0.16);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(480 * pitch, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.02);
    sources.push(osc);

    return this.finishVoice(out, sources, dur);
  }

  private sfxRiposteCrit(vol: number, pan: number): VoiceHandle {
    const dur = 0.52;
    this.triggerParryDuck(130);
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.95, pan, 0.42);

    const slam = this.ctx.createOscillator();
    slam.type = 'sine';
    slam.frequency.setValueAtTime(190, now);
    slam.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.95, now);
    sG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.34);

    const ring = this.ctx.createOscillator();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(1820, now + 0.04);
    ring.frequency.exponentialRampToValueAtTime(920, now + dur);
    const rG = this.ctx.createGain();
    rG.gain.setValueAtTime(0.42, now + 0.04);
    rG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    slam.connect(sG);
    sG.connect(out);
    ring.connect(rG);
    rG.connect(out);

    slam.start(now);
    ring.start(now + 0.04);
    slam.stop(now + 0.38);
    ring.stop(now + dur + 0.02);
    sources.push(slam, ring);

    return this.finishVoice(out, sources, dur);
  }

  private sfxDodgeRoll(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.26;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.58, pan, 0.18);

    const cloth = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(310 * pitch, now + dur);
    bp.Q.value = 1.2;
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(EPSILON, now);
    cG.gain.linearRampToValueAtTime(0.75, now + 0.035);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    const rollThud = this.ctx.createOscillator();
    rollThud.type = 'sine';
    rollThud.frequency.setValueAtTime(118 * pitch, now + 0.06);
    rollThud.frequency.exponentialRampToValueAtTime(58 * pitch, now + 0.2);
    const tG = this.ctx.createGain();
    tG.gain.setValueAtTime(0.45, now + 0.06);
    tG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.22);

    cloth.connect(bp);
    bp.connect(cG);
    cG.connect(out);
    rollThud.connect(tG);
    tG.connect(out);

    rollThud.start(now + 0.06);
    rollThud.stop(now + 0.24);
    sources.push(cloth, rollThud);

    return this.finishVoice(out, sources, dur);
  }

  private sfxPlayerHurt(vol: number, pan: number): VoiceHandle {
    const dur = 0.34;
    this.triggerHurtAmbienceDip(0.42);
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.88, pan, 0.2);

    const hit = this.ctx.createOscillator();
    hit.type = 'sine';
    hit.frequency.setValueAtTime(145, now);
    hit.frequency.exponentialRampToValueAtTime(44, now + 0.16);
    const hG = this.ctx.createGain();
    hG.gain.setValueAtTime(0.95, now);
    hG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.22);

    const grit = this.createLoopNoise('brown', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 640;
    bp.Q.value = 1.4;
    const gG = this.ctx.createGain();
    gG.gain.setValueAtTime(0.65, now);
    gG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    hit.connect(hG);
    hG.connect(out);
    grit.connect(bp);
    bp.connect(gG);
    gG.connect(out);

    hit.start(now);
    hit.stop(now + 0.25);
    sources.push(hit, grit);

    return this.finishVoice(out, sources, dur);
  }

  private sfxPlayerDeath(vol: number): VoiceHandle {
    const dur = 2.6;
    this.triggerHurtAmbienceDip(1.8);
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.86, 0, 0.55);

    // 1. Caída y doble rebote metálico de la cabilla sobre concreto
    for (const [offset, freq, amp] of [
      [0.05, 860, 0.42],
      [0.24, 910, 0.26],
      [0.36, 950, 0.14],
    ] as const) {
      const clang = this.ctx.createOscillator();
      clang.type = 'triangle';
      clang.frequency.setValueAtTime(freq, now + offset);
      const cG = this.ctx.createGain();
      cG.gain.setValueAtTime(amp, now + offset);
      cG.gain.exponentialRampToValueAtTime(EPSILON, now + offset + 0.24);
      clang.connect(cG);
      cG.connect(out);
      clang.start(now + offset);
      clang.stop(now + offset + 0.28);
      sources.push(clang);
    }

    // 2. Acorde fúnebre grave en Re menor apagándose en ceniza
    const chord = [D_PHRYGIAN.D2, D_PHRYGIAN.F2, D_PHRYGIAN.A2];
    const chordFilter = this.ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(420, now);
    chordFilter.frequency.exponentialRampToValueAtTime(140, now + dur);
    chordFilter.connect(out);

    for (const freq of chord) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 0.15);
      osc.frequency.linearRampToValueAtTime(freq * 0.985, now + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(EPSILON, now + 0.15);
      g.gain.linearRampToValueAtTime(0.24, now + 0.55);
      g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
      osc.connect(g);
      g.connect(chordFilter);
      osc.start(now + 0.15);
      osc.stop(now + dur + 0.05);
      sources.push(osc);
    }

    // 3. Exhalación seca de ceniza
    const ash = this.createLoopNoise('pink', now + 0.1, 1.8);
    const ashBp = this.ctx.createBiquadFilter();
    ashBp.type = 'bandpass';
    ashBp.frequency.setValueAtTime(1200, now + 0.1);
    ashBp.frequency.exponentialRampToValueAtTime(380, now + 1.9);
    const ashG = this.ctx.createGain();
    ashG.gain.setValueAtTime(EPSILON, now + 0.1);
    ashG.gain.linearRampToValueAtTime(0.22, now + 0.35);
    ashG.gain.exponentialRampToValueAtTime(EPSILON, now + 1.9);
    ash.connect(ashBp);
    ashBp.connect(ashG);
    ashG.connect(out);
    sources.push(ash);

    return this.finishVoice(out, sources, dur);
  }

  private sfxLampOn(vol: number, pan: number): VoiceHandle {
    const dur = 0.28;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.65, pan, 0.22);

    // Clic metálico del chispero
    const click = this.ctx.createOscillator();
    click.type = 'square';
    click.frequency.setValueAtTime(3100, now);
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(0.42, now);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.016);
    click.connect(cG);
    cG.connect(out);
    click.start(now);
    click.stop(now + 0.025);
    sources.push(click);

    // Ignición suave de mecha de aceite ("puf" cálido)
    const poof = this.createLoopNoise('pink', now + 0.02, 0.25);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(620, now + dur);
    bp.Q.value = 1.2;
    const pG = this.ctx.createGain();
    pG.gain.setValueAtTime(EPSILON, now + 0.02);
    pG.gain.linearRampToValueAtTime(0.65, now + 0.06);
    pG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    poof.connect(bp);
    bp.connect(pG);
    pG.connect(out);
    sources.push(poof);

    return this.finishVoice(out, sources, dur);
  }

  private sfxLampOff(vol: number, pan: number): VoiceHandle {
    const dur = 0.22;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.56, pan, 0.18);

    const shutter = this.ctx.createOscillator();
    shutter.type = 'triangle';
    shutter.frequency.setValueAtTime(560, now);
    shutter.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.45, now);
    sG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.055);
    shutter.connect(sG);
    sG.connect(out);
    shutter.start(now);
    shutter.stop(now + 0.07);
    sources.push(shutter);

    const snuff = this.createLoopNoise('pink', now + 0.02, 0.18);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 880;
    const snG = this.ctx.createGain();
    snG.gain.setValueAtTime(0.38, now + 0.02);
    snG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    snuff.connect(bp);
    bp.connect(snG);
    snG.connect(out);
    sources.push(snuff);

    return this.finishVoice(out, sources, dur);
  }

  private sfxBarrelIgnite(vol: number, pan: number): VoiceHandle {
    const dur = 2.8;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.92, pan, 0.45);

    // 1. Explosión contenida de calor (whoosh grave-medio de aceite y carbón)
    const whoosh = this.createLoopNoise('brown', now, 0.95);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(1650, now + 0.18);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.9);
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(EPSILON, now);
    wG.gain.linearRampToValueAtTime(0.95, now + 0.1);
    wG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.95);
    whoosh.connect(lp);
    lp.connect(wG);
    wG.connect(out);
    sources.push(whoosh);

    // 2. Chispas iniciales de brasa
    for (let i = 0; i < 6; i++) {
      const t = now + 0.12 + i * 0.11;
      const spark = this.createLoopNoise('white', t, 0.022);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 3200 + i * 350;
      hp.Q.value = 4.0;
      const spG = this.ctx.createGain();
      spG.gain.setValueAtTime(0.35, t);
      spG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.02);
      spark.connect(hp);
      hp.connect(spG);
      spG.connect(out);
      sources.push(spark);
    }

    // 3. Eco lejano (+0.7 s): murmullo rasposo de Vaciados despertando en la oscuridad
    const murmur = this.createLoopNoise('pink', now + 0.7, 1.8);
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(520, now + 0.7);
    f1.frequency.linearRampToValueAtTime(760, now + 1.6);
    f1.frequency.linearRampToValueAtTime(460, now + 2.4);
    f1.Q.value = 7.5;
    const mG = this.ctx.createGain();
    mG.gain.setValueAtTime(EPSILON, now + 0.7);
    mG.gain.linearRampToValueAtTime(0.24, now + 1.25);
    mG.gain.exponentialRampToValueAtTime(EPSILON, now + 2.5);
    murmur.connect(f1);
    f1.connect(mG);
    mG.connect(out);
    sources.push(murmur);

    return this.finishVoice(out, sources, dur);
  }

  private sfxBarrelRest(vol: number, pan: number): VoiceHandle {
    const dur = 1.4;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.62, pan, 0.38);

    const warmth = this.createLoopNoise('brown', now, dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, now);
    lp.frequency.linearRampToValueAtTime(680, now + 0.45);
    lp.frequency.exponentialRampToValueAtTime(240, now + dur);
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(EPSILON, now);
    wG.gain.linearRampToValueAtTime(0.45, now + 0.3);
    wG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    warmth.connect(lp);
    lp.connect(wG);
    wG.connect(out);
    sources.push(warmth);

    // Nota armónica discreta de reposo
    const chime = this.ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(D_PHRYGIAN.A3, now + 0.12);
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(EPSILON, now + 0.12);
    cG.gain.linearRampToValueAtTime(0.18, now + 0.3);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    chime.connect(cG);
    cG.connect(out);
    chime.start(now + 0.12);
    chime.stop(now + dur + 0.03);
    sources.push(chime);

    return this.finishVoice(out, sources, dur);
  }

  private sfxThermosDrink(vol: number, pan: number): VoiceHandle {
    const dur = 0.88;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.68, pan, 0.22);

    // 1. Tapa metálica roscada (dos clics)
    for (const [offset, freq] of [
      [0, 1850],
      [0.09, 2150],
    ] as const) {
      const cap = this.ctx.createOscillator();
      cap.type = 'triangle';
      cap.frequency.setValueAtTime(freq, now + offset);
      const cG = this.ctx.createGain();
      cG.gain.setValueAtTime(0.32, now + offset);
      cG.gain.exponentialRampToValueAtTime(EPSILON, now + offset + 0.045);
      cap.connect(cG);
      cG.connect(out);
      cap.start(now + offset);
      cap.stop(now + offset + 0.06);
      sources.push(cap);
    }

    // 2. Trago rápido
    const gulp = this.ctx.createOscillator();
    gulp.type = 'sine';
    gulp.frequency.setValueAtTime(240, now + 0.24);
    gulp.frequency.exponentialRampToValueAtTime(470, now + 0.36);
    gulp.frequency.exponentialRampToValueAtTime(290, now + 0.48);
    const gG = this.ctx.createGain();
    gG.gain.setValueAtTime(EPSILON, now + 0.24);
    gG.gain.linearRampToValueAtTime(0.38, now + 0.31);
    gG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.52);
    gulp.connect(gG);
    gG.connect(out);
    gulp.start(now + 0.24);
    gulp.stop(now + 0.54);
    sources.push(gulp);

    // 3. Siseo cálido de brasa/alivio
    const vapor = this.createLoopNoise('pink', now + 0.48, 0.38);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 1.6;
    const vG = this.ctx.createGain();
    vG.gain.setValueAtTime(EPSILON, now + 0.48);
    vG.gain.linearRampToValueAtTime(0.32, now + 0.58);
    vG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    vapor.connect(bp);
    bp.connect(vG);
    vG.connect(out);
    sources.push(vapor);

    return this.finishVoice(out, sources, dur);
  }

  private sfxThermosEmpty(vol: number, pan: number): VoiceHandle {
    const dur = 0.24;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.55, pan, 0.16);

    for (const offset of [0, 0.09]) {
      const rattle = this.ctx.createOscillator();
      rattle.type = 'triangle';
      rattle.frequency.setValueAtTime(1180, now + offset);
      rattle.frequency.exponentialRampToValueAtTime(840, now + offset + 0.05);
      const rG = this.ctx.createGain();
      rG.gain.setValueAtTime(0.38, now + offset);
      rG.gain.exponentialRampToValueAtTime(EPSILON, now + offset + 0.06);
      rattle.connect(rG);
      rG.connect(out);
      rattle.start(now + offset);
      rattle.stop(now + offset + 0.07);
      sources.push(rattle);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxItemPickup(vol: number, pan: number): VoiceHandle {
    const dur = 0.58;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.62, pan, 0.34);

    // Roce de tela + una sola nota armónica melancólica (cero monedas arcade)
    const rustle = this.createLoopNoise('pink', now, 0.11);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    const rG = this.ctx.createGain();
    rG.gain.setValueAtTime(0.32, now);
    rG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.11);
    rustle.connect(bp);
    bp.connect(rG);
    rG.connect(out);
    sources.push(rustle);

    const harmonic = this.ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(D_PHRYGIAN.D4, now + 0.04);
    const hG = this.ctx.createGain();
    hG.gain.setValueAtTime(EPSILON, now + 0.04);
    hG.gain.linearRampToValueAtTime(0.28, now + 0.12);
    hG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    harmonic.connect(hG);
    hG.connect(out);
    harmonic.start(now + 0.04);
    harmonic.stop(now + dur + 0.02);
    sources.push(harmonic);

    return this.finishVoice(out, sources, dur);
  }

  private sfxShortcutUnlock(vol: number, pan: number): VoiceHandle {
    const dur = 1.65;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.85, pan, 0.5);

    // 1. Engranaje oxidado girando
    const gear = this.ctx.createOscillator();
    gear.type = 'sawtooth';
    gear.frequency.setValueAtTime(92, now);
    gear.frequency.linearRampToValueAtTime(132, now + 0.46);
    const gearLp = this.ctx.createBiquadFilter();
    gearLp.type = 'lowpass';
    gearLp.frequency.value = 460;
    const gG = this.ctx.createGain();
    gG.gain.setValueAtTime(EPSILON, now);
    gG.gain.linearRampToValueAtTime(0.45, now + 0.08);
    gG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.5);
    gear.connect(gearLp);
    gearLp.connect(gG);
    gG.connect(out);
    gear.start(now);
    gear.stop(now + 0.54);
    sources.push(gear);

    // 2. Golpe de pestillo liberado + cadena/escalera desplegándose
    const clinks: Array<[number, number, number]> = [
      [0.48, 380, 0.72],
      [0.68, 920, 0.42],
      [0.86, 1080, 0.34],
      [1.05, 840, 0.28],
    ];
    for (const [offset, freq, amp] of clinks) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + offset + 0.32);
      const oG = this.ctx.createGain();
      oG.gain.setValueAtTime(amp, now + offset);
      oG.gain.exponentialRampToValueAtTime(EPSILON, now + offset + 0.36);
      osc.connect(oG);
      oG.connect(out);
      osc.start(now + offset);
      osc.stop(now + offset + 0.4);
      sources.push(osc);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxAshMarkRecover(vol: number, pan: number): VoiceHandle {
    const dur = 0.95;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.68, pan, 0.42);

    const whoosh = this.createLoopNoise('pink', now, 0.6);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.55);
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(EPSILON, now);
    wG.gain.linearRampToValueAtTime(0.35, now + 0.2);
    wG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.6);
    whoosh.connect(bp);
    bp.connect(wG);
    wG.connect(out);
    sources.push(whoosh);

    for (const [freq, delay] of [
      [D_PHRYGIAN.D3, 0.08],
      [D_PHRYGIAN.A3, 0.22],
    ] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      const oG = this.ctx.createGain();
      oG.gain.setValueAtTime(EPSILON, now + delay);
      oG.gain.linearRampToValueAtTime(0.24, now + delay + 0.14);
      oG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
      osc.connect(oG);
      oG.connect(out);
      osc.start(now + delay);
      osc.stop(now + dur + 0.03);
      sources.push(osc);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxStaminaEmpty(vol: number, pan: number): VoiceHandle {
    const dur = 0.14;
    const { now, out, sources } = this.beginVoice('foley_player', vol * 0.44, pan, 0.1);

    const exhale = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(460, now + dur);
    bp.Q.value = 2.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.02);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);
    exhale.connect(bp);
    bp.connect(g);
    g.connect(out);
    sources.push(exhale);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHollowedAlert(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.4;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.74, pan, 0.34);

    // Inhalación gutural seca y rasposa (sin cliché de monstruo)
    const rasp = this.createLoopNoise('pink', now, dur);
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(620 * pitch, now);
    f1.frequency.exponentialRampToValueAtTime(1450 * pitch, now + dur * 0.75);
    f1.Q.value = 6.5;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(1650 * pitch, now);
    f2.frequency.exponentialRampToValueAtTime(2600 * pitch, now + dur * 0.75);
    f2.Q.value = 8.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.85, now + 0.06);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    rasp.connect(f1);
    rasp.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(out);
    sources.push(rasp);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHollowedTelegraph(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.36;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.76, pan, 0.28);

    // Aviso tonal claro (0.35–0.45 s antes del impacto) para facilitar el parry en móvil
    const scrape = this.createLoopNoise('white', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(2850 * pitch, now + dur);
    bp.Q.value = 5.0;

    const tone = this.ctx.createOscillator();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(520 * pitch, now);
    tone.frequency.exponentialRampToValueAtTime(1180 * pitch, now + dur * 0.85);
    const tG = this.ctx.createGain();
    tG.gain.setValueAtTime(0.24, now);
    tG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.65, now + 0.05);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    scrape.connect(bp);
    bp.connect(g);
    g.connect(out);
    tone.connect(tG);
    tG.connect(out);

    tone.start(now);
    tone.stop(now + dur + 0.02);
    sources.push(scrape, tone);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHollowedStagger(vol: number, pan: number): VoiceHandle {
    const dur = 0.3;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.68, pan, 0.25);

    const groan = this.ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(260, now);
    groan.frequency.exponentialRampToValueAtTime(115, now + dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    groan.connect(lp);
    lp.connect(g);
    g.connect(out);
    groan.start(now);
    groan.stop(now + dur + 0.02);
    sources.push(groan);

    return this.finishVoice(out, sources, dur);
  }

  private sfxHollowedDeath(vol: number, pan: number): VoiceHandle {
    const dur = 0.68;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.65, pan, 0.34);

    const collapse = this.ctx.createOscillator();
    collapse.type = 'sine';
    collapse.frequency.setValueAtTime(125, now);
    collapse.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    const cG = this.ctx.createGain();
    cG.gain.setValueAtTime(0.62, now);
    cG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.22);

    const sigh = this.createLoopNoise('pink', now + 0.06, 0.6);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(840, now + 0.06);
    bp.frequency.exponentialRampToValueAtTime(310, now + dur);
    bp.Q.value = 2.6;
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(EPSILON, now + 0.06);
    sG.gain.linearRampToValueAtTime(0.45, now + 0.16);
    sG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    collapse.connect(cG);
    cG.connect(out);
    sigh.connect(bp);
    bp.connect(sG);
    sG.connect(out);

    collapse.start(now);
    collapse.stop(now + 0.25);
    sources.push(collapse, sigh);

    return this.finishVoice(out, sources, dur);
  }

  /**
   * Aviso sonoro obligatorio 0.45 s antes de embestir la baba/caimán sumergido:
   * borboteo rápido ascendente + rotura tensa de superficie en medios-agudos (550 Hz–4.2 kHz).
   */
  private sfxCaimanSplashWarn(vol: number, pan: number): VoiceHandle {
    const dur = 0.45;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.88, pan, 0.32);

    // 5 burbujas rápidas ascendentes (física Minnaert)
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.055;
      const startF = 240 + i * 55;
      const endF = startF * 2.15;
      const bubble = this.ctx.createOscillator();
      bubble.type = 'sine';
      bubble.frequency.setValueAtTime(startF, t);
      bubble.frequency.exponentialRampToValueAtTime(endF, t + 0.048);

      const bG = this.ctx.createGain();
      bG.gain.setValueAtTime(EPSILON, t);
      bG.gain.linearRampToValueAtTime(0.48 + i * 0.05, t + 0.01);
      bG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.052);

      bubble.connect(bG);
      bG.connect(out);
      bubble.start(t);
      bubble.stop(t + 0.06);
      sources.push(bubble);
    }

    // Ruptura creciente de superficie de agua (altamente legible en celular)
    const waterBreak = this.createLoopNoise('white', now + 0.04, 0.41);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now + 0.04);
    bp.frequency.exponentialRampToValueAtTime(3400, now + dur);
    bp.Q.value = 1.6;

    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(EPSILON, now + 0.04);
    wG.gain.linearRampToValueAtTime(0.75, now + dur - 0.06);
    wG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    waterBreak.connect(bp);
    bp.connect(wG);
    wG.connect(out);
    sources.push(waterBreak);

    return this.finishVoice(out, sources, dur);
  }

  private sfxCaimanBite(vol: number, pan: number): VoiceHandle {
    const dur = 0.36;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.88, pan, 0.35);

    const jaw = this.ctx.createOscillator();
    jaw.type = 'triangle';
    jaw.frequency.setValueAtTime(310, now);
    jaw.frequency.exponentialRampToValueAtTime(78, now + 0.09);
    const jG = this.ctx.createGain();
    jG.gain.setValueAtTime(0.88, now);
    jG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.13);

    const burst = this.createLoopNoise('white', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(750, now + dur);
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.85, now);
    bG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    jaw.connect(jG);
    jG.connect(out);
    burst.connect(bp);
    bp.connect(bG);
    bG.connect(out);

    jaw.start(now);
    jaw.stop(now + 0.15);
    sources.push(jaw, burst);

    return this.finishVoice(out, sources, dur);
  }

  private sfxCaimanSubmerge(vol: number, pan: number): VoiceHandle {
    const dur = 0.48;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.56, pan, 0.3);

    const splash = this.createLoopNoise('pink', now, dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(340, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.6, now);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    splash.connect(lp);
    lp.connect(g);
    g.connect(out);
    sources.push(splash);

    return this.finishVoice(out, sources, dur);
  }

  private sfxBossStep(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.34;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.82, pan, 0.4);

    const stomp = this.ctx.createOscillator();
    stomp.type = 'sine';
    stomp.frequency.setValueAtTime(118 * pitch, now);
    stomp.frequency.exponentialRampToValueAtTime(42 * pitch, now + 0.22);
    const sG = this.ctx.createGain();
    sG.gain.setValueAtTime(0.9, now);
    sG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.28);

    const water = this.createLoopNoise('pink', now + 0.02, 0.28);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400 * pitch;
    const wG = this.ctx.createGain();
    wG.gain.setValueAtTime(0.45, now + 0.02);
    wG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    stomp.connect(sG);
    sG.connect(out);
    water.connect(bp);
    bp.connect(wG);
    wG.connect(out);

    stomp.start(now);
    stomp.stop(now + 0.3);
    sources.push(stomp, water);

    return this.finishVoice(out, sources, dur);
  }

  private sfxBossRoar(vol: number, pan: number): VoiceHandle {
    const dur = 1.75;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.9, pan, 0.55);

    // Resonancia de compuerta + exhalación industrial + ignición del farol ferroviario
    const groan = this.ctx.createOscillator();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(110, now);
    groan.frequency.exponentialRampToValueAtTime(64, now + dur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + dur);
    const gG = this.ctx.createGain();
    gG.gain.setValueAtTime(EPSILON, now);
    gG.gain.linearRampToValueAtTime(0.65, now + 0.16);
    gG.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    const flare = this.createLoopNoise('pink', now + 0.1, 0.9);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now + 0.1);
    bp.frequency.exponentialRampToValueAtTime(620, now + 1.0);
    const fG = this.ctx.createGain();
    fG.gain.setValueAtTime(EPSILON, now + 0.1);
    fG.gain.linearRampToValueAtTime(0.55, now + 0.22);
    fG.gain.exponentialRampToValueAtTime(EPSILON, now + 1.0);

    groan.connect(lp);
    lp.connect(gG);
    gG.connect(out);
    flare.connect(bp);
    bp.connect(fG);
    fG.connect(out);

    groan.start(now);
    groan.stop(now + dur + 0.04);
    sources.push(groan, flare);

    return this.finishVoice(out, sources, dur);
  }

  /**
   * Precarga asíncrona y segura del MP3 real del silbido de El Silbón (`./audio/silbon-whistle.mp3`).
   * Si el entorno no es navegador (Node/Vitest) o la carga falla, mantiene fallback silencioso al synth Do–Si.
   */
  public preloadSilbonWhistle(url = './audio/silbon-whistle.mp3'): Promise<void> {
    if (this.silbonWhistleBuffer || this.disposed) {
      return Promise.resolve();
    }
    if (this.silbonWhistleLoadPromise) {
      return this.silbonWhistleLoadPromise;
    }
    if (
      typeof window === 'undefined' ||
      typeof fetch !== 'function' ||
      typeof this.ctx.decodeAudioData !== 'function'
    ) {
      return Promise.resolve();
    }

    this.silbonWhistleLoadPromise = (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) return;
        const arrayBuffer = await response.arrayBuffer();
        if (this.disposed) return;
        const decoded = await this.ctx.decodeAudioData(arrayBuffer);
        if (!this.disposed) {
          this.silbonWhistleBuffer = decoded;
        }
      } catch {
        // Fallback silencioso al sintetizador procedural Do–Si
      }
    })();

    return this.silbonWhistleLoadPromise;
  }

  /**
   * EL SILBÓN — Silbido Auténtico con Paradoja Acústica Invertida:
   * Usa el MP3 real (`./audio/silbon-whistle.mp3`) si ya está decodificado; de lo contrario
   * hace fallback transparente al sintetizador procedural Do5–Si5.
   * - `distanceNormalized` alto (0.8–1.0, LEJOS): volumen claro (0.55–0.70), LPF abierto (6000 Hz) + eco amplio.
   * - `distanceNormalized` bajo (0.0–0.25, DETRÁS DE TI — PELIGRO MÁXIMO): susurrado (0.16–0.22),
   *   LPF tenso (1600 Hz) y ducking de música para cortar la respiración.
   */
  public playSilbonWhistle(
    distanceNormalized: number,
    options: SynthSfxOptions = {},
  ): VoiceHandle {
    const d = clamp(distanceNormalized, 0, 1);
    const volMul = clamp(options.volume ?? 1.0, 0, 1.5);
    const pan = clamp(options.pan ?? 0, -0.75, 0.75);
    const pitch = clamp(options.pitchScale ?? 1.0, 0.75, 1.25);
    const isDangerClose = d <= 0.3;

    // Evita solapamiento si ya había un silbido sonando
    if (this.activeSilbonWhistle) {
      this.activeSilbonWhistle.stop(0.12);
      this.activeSilbonWhistle = null;
    }

    // Si disponemos del MP3 real decodificado, reproducirlo con atenuación acústica invertida
    if (this.silbonWhistleBuffer) {
      const buffer = this.silbonWhistleBuffer;
      const maxDur = options.fullLength ? buffer.duration : Math.min(buffer.duration, 3.6);
      const dur = Math.max(0.5, maxDur);
      const fadeOutSec = Math.min(0.35, dur * 0.25);

      // d=0 -> 0.16, d=0.12 -> 0.19, d=0.25 -> 0.24, d=0.8 -> 0.56, d=1.0 -> 0.70
      const invertedGain = (0.16 + Math.pow(d, 1.35) * 0.54) * volMul;
      const lpfHz = 1600 + d * 4400; // 1600 Hz (detrás de ti) -> 6000 Hz (lejos)
      const reverbSend = 0.42 + d * 0.44;

      if (isDangerClose) {
        this.triggerWhistleMusicDuck(Math.min(2400, Math.round(dur * 1000)));
      }

      const { now, out, sources } = this.beginVoice(
        'combat_critical',
        invertedGain,
        pan,
        reverbSend,
      );

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      if (src.playbackRate) {
        src.playbackRate.setValueAtTime(pitch, now);
      }

      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(lpfHz, now);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(EPSILON, now);
      env.gain.linearRampToValueAtTime(1.0, now + 0.06);
      env.gain.setValueAtTime(1.0, now + Math.max(0.08, dur - fadeOutSec));
      env.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

      src.connect(lpf);
      lpf.connect(env);
      env.connect(out);

      src.start(now, 0, dur + 0.02);
      sources.push(src);

      const handle = this.finishVoice(out, sources, dur);
      this.activeSilbonWhistle = handle;
      return handle;
    }

    // Dispara precarga en segundo plano si aún no se intentó (para próximas emboscadas)
    void this.preloadSilbonWhistle();

    // Fallback procedural Do5–Re5–Mi5–Fa5–Sol5–La5–Si5
    const dur = 1.65;
    const invertedGain = (0.18 + Math.pow(d, 1.3) * 0.54) * volMul;
    const lpfHz = 1600 + d * 4400;
    const reverbSend = 0.48 + d * 0.44;

    if (isDangerClose) {
      this.triggerWhistleMusicDuck(1550);
    }

    const { now, out, sources } = this.beginVoice(
      'combat_critical',
      invertedGain,
      pan,
      reverbSend,
    );

    // 7 notas de la escala venezolana: Do5, Re5, Mi5, Fa5, Sol5, La5, Si5
    const scaleNotes: Array<[number, number]> = [
      [0.0, 523.25 * pitch], // Do5
      [0.21, 587.33 * pitch], // Re5
      [0.42, 659.25 * pitch], // Mi5
      [0.64, 698.46 * pitch], // Fa5
      [0.86, 783.99 * pitch], // Sol5
      [1.1, 880.0 * pitch], // La5
      [1.34, 987.77 * pitch], // Si5
    ];

    const whistleOsc = this.ctx.createOscillator();
    whistleOsc.type = 'sine';
    whistleOsc.frequency.setValueAtTime(scaleNotes[0]?.[1] ?? 523.25, now);

    // Vibrato humano sutil
    const vibLfo = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vibLfo.frequency.value = 5.2;
    vibGain.gain.value = 7.5 * pitch;
    vibLfo.connect(vibGain);
    vibGain.connect(whistleOsc.frequency);

    // Soplo humano filtrado que acompaña cada nota
    const breath = this.createLoopNoise('white', now, dur);
    const breathBp = this.ctx.createBiquadFilter();
    breathBp.type = 'bandpass';
    breathBp.frequency.setValueAtTime((scaleNotes[0]?.[1] ?? 523.25) * 1.18, now);
    breathBp.Q.value = 8.0;

    // Recorrido orgánico con leve caída/desafinación espectral al final de cada nota
    for (let i = 0; i < scaleNotes.length; i++) {
      const entry = scaleNotes[i];
      if (!entry) continue;
      const [tStart, freq] = entry;
      const nextStart = scaleNotes[i + 1]?.[0] ?? dur;
      const droopTime = tStart + (nextStart - tStart) * 0.78;
      if (i > 0) {
        whistleOsc.frequency.exponentialRampToValueAtTime(freq, now + tStart);
        breathBp.frequency.exponentialRampToValueAtTime(freq * 1.18, now + tStart);
      }
      whistleOsc.frequency.exponentialRampToValueAtTime(freq * 0.986, now + droopTime);
    }

    const distLpf = this.ctx.createBiquadFilter();
    distLpf.type = 'lowpass';
    distLpf.frequency.value = lpfHz;

    const whistleEnv = this.ctx.createGain();
    whistleEnv.gain.setValueAtTime(EPSILON, now);
    whistleEnv.gain.linearRampToValueAtTime(0.68, now + 0.12);
    whistleEnv.gain.setValueAtTime(0.62, now + 1.32);
    whistleEnv.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    const breathEnv = this.ctx.createGain();
    breathEnv.gain.setValueAtTime(EPSILON, now);
    breathEnv.gain.linearRampToValueAtTime(isDangerClose ? 0.38 : 0.24, now + 0.12);
    breathEnv.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    whistleOsc.connect(whistleEnv);
    whistleEnv.connect(distLpf);
    breath.connect(breathBp);
    breathBp.connect(breathEnv);
    breathEnv.connect(distLpf);
    distLpf.connect(out);

    whistleOsc.start(now);
    vibLfo.start(now);
    whistleOsc.stop(now + dur + 0.03);
    vibLfo.stop(now + dur + 0.03);
    sources.push(whistleOsc, vibLfo, breath);

    const handle = this.finishVoice(out, sources, dur);
    this.activeSilbonWhistle = handle;
    return handle;
  }

  /**
   * EL SILBÓN — Fase 1 (Mecánica del Conteo): clac... clac... clac... seco de huesos
   * cayendo uno por uno sobre concreto.
   */
  private sfxSilbonBoneCountClack(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.72;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.76, pan, 0.42);

    const drops: Array<[number, number, number]> = [
      [0.0, 960, 2150],
      [0.28, 840, 1880],
      [0.56, 760, 1740],
    ];
    for (const [offset, toneHz, crackHz] of drops) {
      const t = now + offset;
      const knock = this.ctx.createOscillator();
      knock.type = 'triangle';
      knock.frequency.setValueAtTime(toneHz * pitch, t);
      knock.frequency.exponentialRampToValueAtTime(toneHz * 0.58 * pitch, t + 0.034);
      const kG = this.ctx.createGain();
      kG.gain.setValueAtTime(0.65, t);
      kG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.042);
      knock.connect(kG);
      kG.connect(out);
      knock.start(t);
      knock.stop(t + 0.05);
      sources.push(knock);

      const click = this.createLoopNoise('white', t, 0.026);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = crackHz * pitch;
      bp.Q.value = 9.0;
      const cG = this.ctx.createGain();
      cG.gain.setValueAtTime(0.75, t);
      cG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.024);
      click.connect(bp);
      bp.connect(cG);
      cG.connect(out);
      sources.push(click);
    }

    return this.finishVoice(out, sources, dur);
  }

  /**
   * EL SILBÓN — Chasquido seco del Mandador (transición Fase 3 / debilidad secreta).
   */
  private sfxSilbonWhipCrack(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.38;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.94, pan, 0.46);

    // 1. Latigazo de aire acelerando
    const swish = this.createLoopNoise('pink', now, 0.11);
    const swBp = this.ctx.createBiquadFilter();
    swBp.type = 'bandpass';
    swBp.frequency.setValueAtTime(420 * pitch, now);
    swBp.frequency.exponentialRampToValueAtTime(2900 * pitch, now + 0.095);
    swBp.Q.value = 2.4;
    const swG = this.ctx.createGain();
    swG.gain.setValueAtTime(EPSILON, now);
    swG.gain.linearRampToValueAtTime(0.55, now + 0.085);
    swG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.11);
    swish.connect(swBp);
    swBp.connect(swG);
    swG.connect(out);
    sources.push(swish);

    // 2. Estallido supersónico seco del cuero (alta presencia móvil)
    const crack = this.createLoopNoise('white', now + 0.09, 0.045);
    const crBp = this.ctx.createBiquadFilter();
    crBp.type = 'bandpass';
    crBp.frequency.value = 3350 * pitch;
    crBp.Q.value = 1.8;
    const crG = this.ctx.createGain();
    crG.gain.setValueAtTime(1.0, now + 0.09);
    crG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.13);
    crack.connect(crBp);
    crBp.connect(crG);
    crG.connect(out);
    sources.push(crack);

    // Cuerpo seco del golpe
    const snap = this.ctx.createOscillator();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(460 * pitch, now + 0.09);
    snap.frequency.exponentialRampToValueAtTime(95 * pitch, now + 0.16);
    const snG = this.ctx.createGain();
    snG.gain.setValueAtTime(0.7, now + 0.09);
    snG.gain.exponentialRampToValueAtTime(EPSILON, now + 0.17);
    snap.connect(snG);
    snG.connect(out);
    snap.start(now + 0.09);
    snap.stop(now + 0.19);
    sources.push(snap);

    return this.finishVoice(out, sources, dur);
  }

  /**
   * EL SILBÓN — Fase 3: ladrido espectral cavernoso de Los Turecos.
   */
  private sfxSilbonTurecoBark(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.56;
    const { now, out, sources } = this.beginVoice('combat_critical', vol * 0.84, pan, 0.72);

    for (const [offset, startF, endF] of [
      [0.0, 325 * pitch, 142 * pitch],
      [0.2, 290 * pitch, 124 * pitch],
    ] as const) {
      const t = now + offset;
      const bark = this.ctx.createOscillator();
      bark.type = 'sawtooth';
      bark.frequency.setValueAtTime(startF, t);
      bark.frequency.exponentialRampToValueAtTime(endF, t + 0.16);

      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(620 * pitch, t);
      f1.frequency.exponentialRampToValueAtTime(340 * pitch, t + 0.17);
      f1.Q.value = 3.6;

      const f2 = this.ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = 1380 * pitch;
      f2.Q.value = 4.8;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(EPSILON, t);
      g.gain.linearRampToValueAtTime(0.78, t + 0.018);
      g.gain.exponentialRampToValueAtTime(EPSILON, t + 0.18);

      bark.connect(f1);
      bark.connect(f2);
      f1.connect(g);
      f2.connect(g);
      g.connect(out);

      bark.start(t);
      bark.stop(t + 0.2);
      sources.push(bark);

      // Gruñido aéreo espectral
      const breath = this.createLoopNoise('pink', t, 0.17);
      const bG = this.ctx.createGain();
      bG.gain.setValueAtTime(0.35, t);
      bG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.17);
      breath.connect(f2);
      f2.connect(bG);
      bG.connect(out);
      sources.push(breath);
    }

    return this.finishVoice(out, sources, dur);
  }

  /**
   * EL SILBÓN — Crujido seco y tétrico de huesos/calaveras chocando dentro del saco
   * al caminar o golpear el suelo.
   */
  private sfxSilbonBonesRattle(vol: number, pan: number, pitch: number): VoiceHandle {
    const dur = 0.48;
    const { now, out, sources } = this.beginVoice('enemies_world', vol * 0.78, pan, 0.38);

    // 7 entrechoques secos escalonados (resonancia hueca de hueso + chasquido seco)
    const clacks: Array<[number, number, number, number]> = [
      [0.0, 920, 1950, 0.52],
      [0.055, 1280, 2420, 0.68],
      [0.105, 760, 1620, 0.48],
      [0.17, 1140, 2280, 0.72],
      [0.235, 680, 1480, 0.56],
      [0.31, 1360, 2600, 0.44],
      [0.385, 840, 1780, 0.34],
    ];

    for (const [offset, toneHz, crackHz, amp] of clacks) {
      const t = now + offset;
      // Golpe hueco seco (hueso/cráneo)
      const bone = this.ctx.createOscillator();
      bone.type = 'triangle';
      bone.frequency.setValueAtTime(toneHz * pitch, t);
      bone.frequency.exponentialRampToValueAtTime(toneHz * 0.62 * pitch, t + 0.038);
      const bG = this.ctx.createGain();
      bG.gain.setValueAtTime(amp * 0.58, t);
      bG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.044);
      bone.connect(bG);
      bG.connect(out);
      bone.start(t);
      bone.stop(t + 0.05);
      sources.push(bone);

      // Transiente seco calcáreo (bandpass estrecho)
      const click = this.createLoopNoise('white', t, 0.032);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = crackHz * pitch;
      bp.Q.value = 8.0;
      const cG = this.ctx.createGain();
      cG.gain.setValueAtTime(amp * 0.65, t);
      cG.gain.exponentialRampToValueAtTime(EPSILON, t + 0.03);
      click.connect(bp);
      bp.connect(cG);
      cG.connect(out);
      sources.push(click);
    }

    return this.finishVoice(out, sources, dur);
  }

  private sfxSecretWhisper(vol: number, pan: number): VoiceHandle {
    const dur = 0.7;
    const { now, out, sources } = this.beginVoice('ambience', vol * 0.35, pan, 0.45);

    // Corriente de aire mínima detrás de grieta iluminable (cero brillo mágico)
    const air = this.createLoopNoise('pink', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.linearRampToValueAtTime(2300, now + dur * 0.5);
    bp.frequency.linearRampToValueAtTime(1500, now + dur);
    bp.Q.value = 6.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.25);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    air.connect(bp);
    bp.connect(g);
    g.connect(out);
    sources.push(air);

    return this.finishVoice(out, sources, dur);
  }

  // ---------------------------------------------------------------------------
  // PAISAJE SONORO CONTINUO (Túnel, Lluvia Fina, Agua, Lámpara, Barril, Goteo)
  // ---------------------------------------------------------------------------

  private buildContinuousAmbienceBeds(): void {
    const now = this.ctx.currentTime;

    // 1. Viento / aire de túnel concreto (ruido rosa filtrado con LFO lento)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.pinkBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;
    const windLfo = this.ctx.createOscillator();
    const windLfoGain = this.ctx.createGain();
    windLfo.frequency.value = 0.11;
    windLfoGain.gain.value = 85;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambienceBus);

    // 2. Lluvia fina tropical filtrándose en concreto y zinc lejano
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.whiteBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2850;
    rainFilter.Q.value = 0.65;
    const rainGain = this.ctx.createGain();
    rainGain.gain.value = 0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.ambienceBus);

    // 3. Flujo / chapoteo lento de agua estancada bajo andamios
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = this.brownBuffer;
    waterSrc.loop = true;
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 210;
    waterFilter.Q.value = 0.9;
    const waterGain = this.ctx.createGain();
    waterGain.gain.value = 0;

    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this.ambienceBus);

    // 4. Zumbido metálico / tubería hueca (batimiento muy contenido en Re2)
    const humOsc1 = this.ctx.createOscillator();
    humOsc1.type = 'sine';
    humOsc1.frequency.value = D_PHRYGIAN.D2;
    const humOsc2 = this.ctx.createOscillator();
    humOsc2.type = 'sine';
    humOsc2.frequency.value = D_PHRYGIAN.D2 + 0.52;
    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 190;
    const humGain = this.ctx.createGain();
    humGain.gain.value = 0;

    humOsc1.connect(humFilter);
    humOsc2.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.ambienceBus);

    // 5. Llama sutil de la Lámpara de Aceite (siseo íntimo cuando ON)
    const lampSrc = this.ctx.createBufferSource();
    lampSrc.buffer = this.pinkBuffer;
    lampSrc.loop = true;
    const lampFilter = this.ctx.createBiquadFilter();
    lampFilter.type = 'bandpass';
    lampFilter.frequency.value = 2500;
    lampFilter.Q.value = 1.2;
    const lampGain = this.ctx.createGain();
    lampGain.gain.value = this.lampOn ? 0.042 : 0;

    lampSrc.connect(lampFilter);
    lampFilter.connect(lampGain);
    lampGain.connect(this.foleyBus);

    // 6. Calor grave continuo de Barril de Brasa (escalado por cercanía)
    const barrelSrc = this.ctx.createBufferSource();
    barrelSrc.buffer = this.brownBuffer;
    barrelSrc.loop = true;
    const barrelFilter = this.ctx.createBiquadFilter();
    barrelFilter.type = 'lowpass';
    barrelFilter.frequency.value = 340;
    const barrelGain = this.ctx.createGain();
    barrelGain.gain.value = this.barrelProximity * 0.24;

    barrelSrc.connect(barrelFilter);
    barrelFilter.connect(barrelGain);
    barrelGain.connect(this.enemiesBus);

    const sources: AudioScheduledSourceNode[] = [
      windSrc,
      windLfo,
      rainSrc,
      waterSrc,
      humOsc1,
      humOsc2,
      lampSrc,
      barrelSrc,
    ];
    for (const s of sources) {
      s.start(now);
    }

    this.windGain = windGain;
    this.rainGain = rainGain;
    this.waterGain = waterGain;
    this.metallicHumGain = humGain;
    this.lampFlameGain = lampGain;
    this.barrelRumbleGain = barrelGain;
    this.continuousNodes = sources;
  }

  private applyZoneConfig(zone: AudioZoneConfig, crossfadeSec: number): void {
    const now = this.ctx.currentTime;
    const tau = Math.max(0.08, crossfadeSec * 0.35);

    this.updateAmbienceFilters(zone, tau);
    this.updateAmbienceLevel(zone, tau);

    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setTargetAtTime(zone.windLevel * 0.45, now, tau);
    }
    if (this.rainGain) {
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setTargetAtTime(zone.rainLevel * 0.26, now, tau);
    }
    if (this.waterGain) {
      this.waterGain.gain.cancelScheduledValues(now);
      this.waterGain.gain.setTargetAtTime(zone.waterLapLevel * 0.5, now, tau);
    }
    if (this.metallicHumGain) {
      this.metallicHumGain.gain.cancelScheduledValues(now);
      this.metallicHumGain.gain.setTargetAtTime(zone.metallicHumLevel * 0.16, now, tau);
    }
    this.reverbReturnGain.gain.cancelScheduledValues(now);
    this.reverbReturnGain.gain.setTargetAtTime(zone.reverbWet, now, tau);
  }

  private computeZoneLpf(zone: AudioZoneConfig): number {
    return (
      zone.lpfHz + (zone.tunnelOcclusionLpfHz - zone.lpfHz) * this.tunnelOcclusion
    );
  }

  private updateAmbienceFilters(zone: AudioZoneConfig, tau: number): void {
    const now = this.ctx.currentTime;
    const targetLpf = this.computeZoneLpf(zone);
    this.ambienceLpf.frequency.cancelScheduledValues(now);
    this.ambienceLpf.frequency.setTargetAtTime(targetLpf, now, tau);
    this.ambienceHpf.frequency.cancelScheduledValues(now);
    this.ambienceHpf.frequency.setTargetAtTime(zone.hpfHz, now, tau);
  }

  private updateAmbienceLevel(zone: AudioZoneConfig, tau: number): void {
    if (this.bossMusicState === 'pre_arena') return;
    const now = this.ctx.currentTime;
    // Cerca de un Barril de Brasa encendido el frío ambiental se atenúa levemente
    const barrelWarmthMul = 1.0 - this.barrelProximity * 0.28;
    const target = clamp(zone.ambienceLevel * 2.2 * barrelWarmthMul, 0.08, 0.85);
    this.ambienceBus.gain.cancelScheduledValues(now);
    this.ambienceBus.gain.setTargetAtTime(target, now, tau);
  }

  private scheduleNextDrip(): void {
    if (this.disposed) return;
    const rate = this.currentZone?.dripRatePerSec ?? 0.2;
    const baseMs = rate > 0.01 ? 1000 / rate : 6000;
    const nextMs = Math.round(clamp(baseMs * (0.55 + Math.random() * 0.95), 900, 7500));

    this.dripTimer = setTimeout(() => {
      if (this.disposed) return;
      if (!this.muted && this.ctx.state === 'running' && this.currentZone) {
        this.playTunnelDrip(this.currentZone.dripLevel);
      }
      this.scheduleNextDrip();
    }, nextMs);
  }

  private playTunnelDrip(level: number): void {
    const dur = 0.055;
    const pan = (Math.random() - 0.5) * 1.25;
    const baseFreq = 920 + Math.random() * 980;
    const { now, out, sources } = this.beginVoice('ambience', level * 0.34, pan, 0.85);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.85, now + 0.036);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(EPSILON, now);
    g.gain.linearRampToValueAtTime(0.85, now + 0.004);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + dur + 0.01);
    sources.push(osc);
  }

  private scheduleNextCrackle(): void {
    if (this.disposed) return;
    const nextMs = Math.round(140 + Math.random() * 480);
    this.crackleTimer = setTimeout(() => {
      if (this.disposed) return;
      if (!this.muted && this.ctx.state === 'running' && this.barrelProximity > 0.08) {
        this.playFireCrackle(this.barrelProximity);
      }
      this.scheduleNextCrackle();
    }, nextMs);
  }

  private playFireCrackle(proximity: number): void {
    const dur = 0.02;
    const pan = (Math.random() - 0.5) * 0.4;
    const { now, out } = this.beginVoice('enemies_world', proximity * 0.24, pan, 0.14);

    const snap = this.createLoopNoise('white', now, dur);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2800 + Math.random() * 2600;
    bp.Q.value = 4.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.8, now);
    g.gain.exponentialRampToValueAtTime(EPSILON, now + dur);

    snap.connect(bp);
    bp.connect(g);
    g.connect(out);
  }

  // ---------------------------------------------------------------------------
  // UTILIDADES INTERNAS DE VOCES Y BUFFERS
  // ---------------------------------------------------------------------------

  private getBusNode(bus: BusName): GainNode {
    switch (bus) {
      case 'combat_critical':
        return this.combatBus;
      case 'foley_player':
        return this.foleyBus;
      case 'enemies_world':
        return this.enemiesBus;
      case 'music_key':
        return this.musicBus;
      case 'ambience':
        return this.ambienceBus;
    }
  }

  private beginVoice(
    bus: BusName,
    volume: number,
    pan: number,
    reverbSend: number,
  ): { now: number; out: GainNode; sources: AudioScheduledSourceNode[] } {
    const now = this.ctx.currentTime;
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(Math.max(EPSILON, volume), now);

    const destinationBus = this.getBusNode(bus);
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(pan, -0.75, 0.75), now);
      out.connect(panner);
      panner.connect(destinationBus);
    } else {
      out.connect(destinationBus);
    }

    if (this.convolver && reverbSend > 0.01) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(reverbSend, now);
      out.connect(sendGain);
      sendGain.connect(this.reverbSendBus);
    }

    return { now, out, sources: [] };
  }

  private finishVoice(
    out: GainNode,
    sources: AudioScheduledSourceNode[],
    durationSec: number,
  ): VoiceHandle {
    let stopped = false;
    return {
      durationSec,
      stop: (fadeSec = 0.02) => {
        if (stopped) return;
        stopped = true;
        const now = this.ctx.currentTime;
        const fade = Math.max(0.005, fadeSec);
        try {
          out.gain.cancelScheduledValues(now);
          out.gain.setValueAtTime(Math.max(EPSILON, out.gain.value), now);
          out.gain.exponentialRampToValueAtTime(EPSILON, now + fade);
          for (const s of sources) {
            try {
              s.stop(now + fade + 0.01);
            } catch {
              // Ignorar si ya concluyó naturalmente
            }
          }
        } catch {
          // Falla silenciosa en entornos de contexto cerrado
        }
      },
    };
  }

  private createLoopNoise(
    color: 'white' | 'pink' | 'brown',
    startTime: number,
    durationSec: number,
  ): AudioBufferSourceNode {
    const src = this.ctx.createBufferSource();
    src.buffer =
      color === 'white'
        ? this.whiteBuffer
        : color === 'pink'
          ? this.pinkBuffer
          : this.brownBuffer;
    src.loop = true;
    const randomOffset = Math.random() * 2.0;
    src.start(startTime, randomOffset);
    src.stop(startTime + durationSec + 0.02);
    return src;
  }

  private createNoiseBuffer(
    color: 'white' | 'pink' | 'brown',
    durationSec: number,
  ): AudioBuffer {
    const sampleRate = this.ctx.sampleRate || 44100;
    const length = Math.max(256, Math.floor(sampleRate * durationSec));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lastBrown = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (color === 'white') {
        data[i] = white * 0.65;
      } else if (color === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = clamp((b0 + b1 + b2 + white * 0.1848) * 0.18, -1, 1);
      } else {
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        data[i] = clamp(lastBrown * 3.2, -1, 1);
      }
    }

    // Crossfade suave en bordes para loops sin clics
    const fadeSamples = Math.min(256, Math.floor(length * 0.02));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = (data[i] ?? 0) * t;
      const tailIdx = length - 1 - i;
      data[tailIdx] = (data[tailIdx] ?? 0) * t;
    }

    return buffer;
  }

  private createSyntheticTunnelReverb(
    durationSec: number,
    decayFactor: number,
  ): ConvolverNode | null {
    if (typeof this.ctx.createConvolver !== 'function') return null;
    try {
      const convolver = this.ctx.createConvolver();
      const sampleRate = this.ctx.sampleRate || 44100;
      const length = Math.max(512, Math.floor(sampleRate * durationSec));
      const ir = this.ctx.createBuffer(2, length, sampleRate);

      // Reflexiones tempranas de concreto abovedado
      const earlyTaps = [0.014, 0.029, 0.047, 0.068];

      for (let ch = 0; ch < 2; ch++) {
        const channel = ir.getChannelData(ch);
        let lpState = 0;
        for (let i = 0; i < length; i++) {
          const t = i / sampleRate;
          const env = Math.exp(-t * decayFactor);
          const raw = (Math.random() * 2 - 1) * env;
          // Filtro paso bajo de 1 polo para oscurecer la cola como túnel húmedo
          lpState = lpState * 0.72 + raw * 0.28;
          channel[i] = lpState * 0.55;
        }
        for (let k = 0; k < earlyTaps.length; k++) {
          const tapSec = earlyTaps[k] ?? 0.015;
          const idx = Math.floor((tapSec + ch * 0.003) * sampleRate);
          if (idx < length) {
            channel[idx] = (channel[idx] ?? 0) + (0.35 / (k + 1)) * (ch === 0 ? 1 : -1);
          }
        }
      }

      convolver.buffer = ir;
      return convolver;
    } catch {
      return null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.activeSilbonWhistle) {
      this.activeSilbonWhistle.stop(0.02);
      this.activeSilbonWhistle = null;
    }
    this.silbonWhistleBuffer = null;
    this.silbonWhistleLoadPromise = null;
    if (this.dripTimer !== null) {
      clearTimeout(this.dripTimer);
      this.dripTimer = null;
    }
    if (this.crackleTimer !== null) {
      clearTimeout(this.crackleTimer);
      this.crackleTimer = null;
    }
    this.stopBossMusic(0.05);
    for (const s of this.continuousNodes) {
      try {
        s.stop();
      } catch {
        // Ignorar
      }
    }
    this.continuousNodes = [];
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
