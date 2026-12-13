import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioManager, type AudioZoneId, type SfxId } from '../src/audio/AudioManager';
import { EventBus } from '../src/core/EventBus';

interface MockAudioParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  setTargetAtTime: ReturnType<typeof vi.fn>;
  cancelScheduledValues: ReturnType<typeof vi.fn>;
}

function createMockParam(initial = 1): MockAudioParam {
  const param: MockAudioParam = {
    value: initial,
    setValueAtTime: vi.fn((val: number) => {
      param.value = val;
      return param;
    }),
    linearRampToValueAtTime: vi.fn((val: number) => {
      param.value = val;
      return param;
    }),
    exponentialRampToValueAtTime: vi.fn((val: number) => {
      if (val <= 0) {
        throw new RangeError('exponentialRampToValueAtTime value must be > 0');
      }
      param.value = val;
      return param;
    }),
    setTargetAtTime: vi.fn((val: number) => {
      param.value = val;
      return param;
    }),
    cancelScheduledValues: vi.fn(() => param),
  };
  return param;
}

function createMockAudioContext(initialState: AudioContextState = 'suspended') {
  let state: AudioContextState = initialState;
  const stoppedNodes: number[] = [];

  const createNodeBase = () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  });

  const ctx = {
    get state() {
      return state;
    },
    currentTime: 0,
    sampleRate: 44100,
    destination: createNodeBase(),
    resume: vi.fn(async () => {
      state = 'running';
    }),
    suspend: vi.fn(async () => {
      state = 'suspended';
    }),
    close: vi.fn(async () => {
      state = 'closed';
    }),
    createGain: vi.fn(() => ({
      ...createNodeBase(),
      gain: createMockParam(1),
    })),
    createBiquadFilter: vi.fn(() => ({
      ...createNodeBase(),
      type: 'lowpass' as BiquadFilterType,
      frequency: createMockParam(1000),
      Q: createMockParam(1),
      gain: createMockParam(0),
    })),
    createDynamicsCompressor: vi.fn(() => ({
      ...createNodeBase(),
      threshold: createMockParam(-3),
      knee: createMockParam(12),
      ratio: createMockParam(10),
      attack: createMockParam(0.003),
      release: createMockParam(0.14),
    })),
    createStereoPanner: vi.fn(() => ({
      ...createNodeBase(),
      pan: createMockParam(0),
    })),
    createConvolver: vi.fn(() => ({
      ...createNodeBase(),
      buffer: null as AudioBuffer | null,
    })),
    createOscillator: vi.fn(() => ({
      ...createNodeBase(),
      type: 'sine' as OscillatorType,
      frequency: createMockParam(440),
      start: vi.fn(),
      stop: vi.fn(() => {
        stoppedNodes.push(1);
      }),
    })),
    createBufferSource: vi.fn(() => ({
      ...createNodeBase(),
      buffer: null as AudioBuffer | null,
      loop: false,
      start: vi.fn(),
      stop: vi.fn(() => {
        stoppedNodes.push(1);
      }),
    })),
    createBuffer: vi.fn((channels: number, length: number, sampleRate: number) => {
      const channelData = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        duration: length / sampleRate,
        getChannelData: (ch: number) => channelData[ch],
      };
    }),
    _stoppedCount: () => stoppedNodes.length,
  };

  return ctx as unknown as AudioContext & {
    resume: ReturnType<typeof vi.fn>;
    suspend: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
    _stoppedCount: () => number;
  };
}

describe('AudioManager & ProceduralAudioSynth', () => {
  const managers: AudioManager[] = [];

  afterEach(() => {
    while (managers.length > 0) {
      managers.pop()?.dispose();
    }
  });

  it('opera en modo no-op seguro cuando el entorno no tiene AudioContext (Node/Vitest)', async () => {
    const manager = new AudioManager({
      audioContextFactory: () => null,
    });
    managers.push(manager);

    const unlocked = await manager.unlockOnUserGesture();
    expect(unlocked).toBe(false);
    expect(manager.isUnlocked()).toBe(false);

    // Las operaciones de estado siguen funcionando sin lanzar errores
    manager.setAcousticZone('canal');
    manager.setLampState(true);
    manager.setBarrelProximity(0.8);
    manager.setMasterVolume(0.5);
    expect(manager.playSfx('parry_success')).toBe(false);

    const snap = manager.getSnapshot();
    expect(snap.supported).toBe(false);
    expect(snap.currentZone).toBe('canal');
    expect(snap.lampOn).toBe(true);
    expect(snap.masterVolume).toBe(0.5);
  });

  it('desbloquea AudioContext de forma perezosa al primer gesto y respeta mute/volumen', async () => {
    const mockCtx = createMockAudioContext('suspended');
    const manager = new AudioManager({
      audioContextFactory: () => mockCtx,
      masterVolume: 0.75,
    });
    managers.push(manager);

    // Antes de unlock no dispara voces
    expect(manager.playSfx('engraving_scratch')).toBe(false);
    expect(manager.isUnlocked()).toBe(false);

    const unlocked = await manager.unlockOnUserGesture();
    expect(unlocked).toBe(true);
    expect(mockCtx.resume).toHaveBeenCalledTimes(1);
    expect(manager.playSfx('engraving_scratch')).toBe(true);

    // Mute bloquea SFX; unmute los rehabilita
    expect(manager.toggleMute()).toBe(true);
    expect(manager.isMuted()).toBe(true);
    expect(manager.playSfx('parry_success')).toBe(false);

    expect(manager.toggleMute()).toBe(false);
    expect(manager.playSfx('parry_success')).toBe(true);

    // Clamping de volumen maestro
    manager.setMasterVolume(1.8);
    expect(manager.getMasterVolume()).toBe(1);
    manager.setMasterVolume(-0.4);
    expect(manager.getMasterVolume()).toBe(0);
  });

  it('carga las 5 zonas canónicas y garantiza silencio musical fuera de boss_arena', async () => {
    const mockCtx = createMockAudioContext('running');
    const manager = new AudioManager({
      audioContextFactory: () => mockCtx,
    });
    managers.push(manager);
    await manager.unlockOnUserGesture();

    const explorationZones: AudioZoneId[] = ['awakening', 'platform', 'canal', 'sluice'];
    for (const zoneId of explorationZones) {
      manager.setAcousticZone(zoneId);
      const cfg = manager.getZoneConfig(zoneId);
      expect(cfg.id).toBe(zoneId);
      expect(cfg.musicAllowed).toBe(false);

      // Intentar activar música de jefe en exploración es bloqueado por diseño
      manager.setBossMusicState('phase1');
      expect(manager.getBossMusicState()).toBe('off');
    }

    // Solo boss_arena habilita el motor musical dinámico
    manager.setAcousticZone('boss_arena');
    expect(manager.getZoneConfig('boss_arena').musicAllowed).toBe(true);

    manager.setBossMusicState('pre_arena');
    expect(manager.getBossMusicState()).toBe('pre_arena');
    manager.setBossMusicState('phase1');
    expect(manager.getBossMusicState()).toBe('phase1');
    manager.setBossMusicState('phase2');
    expect(manager.getBossMusicState()).toBe('phase2');
    manager.setBossMusicState('victory');
    expect(manager.getBossMusicState()).toBe('victory');

    // Al volver a una zona de exploración, la música se apaga automáticamente
    manager.setAcousticZone('platform');
    expect(manager.getBossMusicState()).toBe('off');
  });

  it('aplica pooling estricto de ≤ 16 voces y robo inteligente por prioridad', async () => {
    let clock = 1000;
    const mockCtx = createMockAudioContext('running');
    const manager = new AudioManager({
      maxVoices: 16,
      audioContextFactory: () => mockCtx,
      nowMs: () => clock,
    });
    managers.push(manager);
    await manager.unlockOnUserGesture();

    // Llenamos el pool de 16 voces con sonidos de prioridad baja/media
    for (let i = 0; i < 16; i++) {
      const ok = manager.playSfx('footstep_concrete', { ignoreCooldown: true });
      expect(ok).toBe(true);
      clock += 1;
    }
    expect(manager.getActiveVoiceCount()).toBe(16);

    // Un Parry crítico (Prioridad 4) debe robar una voz de menor prioridad manteniendo ≤ 16
    const parryPlayed = manager.playSfx('parry_success');
    expect(parryPlayed).toBe(true);
    expect(manager.getActiveVoiceCount()).toBe(16);
    expect(manager.getSnapshot().parryDuckCount).toBe(1);

    // Si llenamos las 16 voces con prioridad crítica (Nivel A), una voz prescindible es rechazada
    clock += 2000; // Expiran las anteriores
    for (let i = 0; i < 16; i++) {
      expect(manager.playSfx('parry_success', { ignoreCooldown: true })).toBe(true);
      clock += 1;
    }
    expect(manager.getActiveVoiceCount()).toBe(16);
    expect(manager.playSfx('secret_whisper', { ignoreCooldown: true })).toBe(false);
    expect(manager.getActiveVoiceCount()).toBe(16);

    // Modo ahorro reduce el límite duro a 12 voces inmediatamente
    manager.setLowPowerMode(true);
    expect(manager.getActiveVoiceCount()).toBeLessThanOrEqual(12);
    expect(manager.getSnapshot().maxVoices).toBe(12);
  });

  it('aplica cooldown anti-metralleta, culling espacial 2D y aliases de docs/06', async () => {
    let clock = 5000;
    const mockCtx = createMockAudioContext('running');
    const manager = new AudioManager({
      audioContextFactory: () => mockCtx,
      nowMs: () => clock,
    });
    managers.push(manager);
    await manager.unlockOnUserGesture();

    // Cooldown de footstep_concrete (75 ms)
    expect(manager.playSfx('footstep_concrete')).toBe(true);
    clock += 20;
    expect(manager.playSfx('footstep_concrete')).toBe(false);
    clock += 70;
    expect(manager.playSfx('footstep_concrete')).toBe(true);

    // Culling espacial si el emisor está fuera del rango audible (> 520 px)
    manager.setListenerPosition(100, 100);
    expect(
      manager.playSfx('hollowed_alert', { worldX: 900, worldY: 100, ignoreCooldown: true }),
    ).toBe(false);
    expect(
      manager.playSfx('hollowed_alert', { worldX: 220, worldY: 100, ignoreCooldown: true }),
    ).toBe(true);

    // Aliases legados de docs/06
    expect(manager.playSfx('sfx_parry_success', { ignoreCooldown: true })).toBe(true);
    expect(manager.playSfx('sfx_ui_nail_scratch', { ignoreCooldown: true })).toBe(true);
    expect(manager.playSfx('sfx_caiman_ambush_warn', { ignoreCooldown: true })).toBe(true);
  });

  it('sintetiza sin errores todo el catálogo de SFX tácticos y diegéticos requeridos', async () => {
    let clock = 10000;
    const mockCtx = createMockAudioContext('running');
    const manager = new AudioManager({
      audioContextFactory: () => mockCtx,
      nowMs: () => clock,
    });
    managers.push(manager);
    await manager.unlockOnUserGesture();

    const requiredSfx: SfxId[] = [
      'engraving_scratch',
      'engraving_confirm',
      'footstep_concrete',
      'footstep_wood',
      'footstep_wood_crack',
      'footstep_puddle',
      'footstep_metal',
      'jump_launch',
      'land_heavy',
      'swing_light',
      'swing_heavy',
      'rebar_charge',
      'hit_flesh',
      'hit_metal',
      'parry_success',
      'parry_whiff',
      'riposte_crit',
      'dodge_roll',
      'player_hurt',
      'player_death',
      'lamp_on',
      'lamp_off',
      'barrel_ignite',
      'barrel_rest',
      'thermos_drink',
      'thermos_empty',
      'item_pickup',
      'shortcut_unlock',
      'ash_mark_recover',
      'stamina_empty',
      'hollowed_alert',
      'hollowed_telegraph',
      'hollowed_stagger',
      'hollowed_death',
      'caiman_splash_warn',
      'caiman_bite',
      'caiman_submerge',
      'boss_step',
      'boss_roar',
      'secret_whisper',
    ];

    for (const sfx of requiredSfx) {
      clock += 3000;
      expect(manager.playSfx(sfx, { ignoreCooldown: true })).toBe(true);
    }
  });

  it('se integra limpiamente con EventBus para zonas, combate, lámpara y jefe', async () => {
    const mockCtx = createMockAudioContext('running');
    const manager = new AudioManager({
      audioContextFactory: () => mockCtx,
    });
    managers.push(manager);
    await manager.unlockOnUserGesture();

    const bus = new EventBus();
    const unbind = manager.bindEventBus(bus);

    bus.emit('ui:engravingChar', { char: 'E', length: 1 });
    bus.emit('player:lampToggled', { on: true, x: 100, y: 100 });
    expect(manager.getSnapshot().lampOn).toBe(true);

    bus.emit('world:sectorChanged', {
      sectorId: 'S03_canal_hondo',
      name: 'EL CANAL HONDO',
      subtitle: 'Pasarelas rotas',
      audioZone: 'canal',
    });
    expect(manager.getAcousticZone()).toBe('canal');

    bus.emit('boss:started', { bossId: 'boss_machinist', name: 'El Maquinista' });
    expect(manager.getAcousticZone()).toBe('boss_arena');
    expect(manager.getBossMusicState()).toBe('phase1');

    bus.emit('boss:phaseChanged', { bossId: 'boss_machinist', phase: 2 });
    expect(manager.getBossMusicState()).toBe('phase2');

    bus.emit('combat:parrySuccess', { attackerId: 'boss_machinist', x: 120, y: 100, hitstopFrames: 10 });
    expect(manager.getSnapshot().parryDuckCount).toBeGreaterThanOrEqual(1);

    bus.emit('boss:defeated', { bossId: 'boss_machinist' });
    expect(manager.getBossMusicState()).toBe('victory');

    unbind();
  });
});
