import { describe, expect, it, vi } from 'vitest';
import {
  computeLogicalViewportSize,
  getQualityProfile,
  PERFORMANCE_BUDGET,
  VIEWPORT
} from '../src/config/performanceBudget';
import { EventBus } from '../src/core/EventBus';
import { FixedTimestep } from '../src/core/FixedTimestep';
import { HitstopManager } from '../src/core/HitstopManager';
import { ObjectPool } from '../src/core/ObjectPool';
import {
  formatDiegeticText,
  sanitizeEngravedName,
  SaveManager
} from '../src/persistence/SaveManager';
import { MemoryStorageAdapter } from '../src/persistence/StorageAdapter';

describe('Core Infrastructure', () => {
  it('EventBus registers, emits, handles once, and unsubscribes cleanly', () => {
    const bus = new EventBus<{ ping: { value: number } }>();
    const received: number[] = [];

    const unsub = bus.on('ping', (p) => received.push(p.value));
    bus.once('ping', (p) => received.push(p.value * 10));

    bus.emit('ping', { value: 2 });
    bus.emit('ping', { value: 3 });
    unsub();
    bus.emit('ping', { value: 4 });

    expect(received).toEqual([2, 20, 3]);
    expect(bus.listenerCount('ping')).toBe(0);
  });

  it('FixedTimestep executes deterministic 60Hz ticks and clamps large frame spikes', () => {
    const stepper = new FixedTimestep();
    const ticks: number[] = [];

    // 120Hz partial delta (~8.33ms): no full step yet
    const r1 = stepper.advance(8.33, (_dt, tick) => ticks.push(tick));
    expect(r1.stepsExecuted).toBe(0);

    // Second half completes 1 step
    const r2 = stepper.advance(8.5, (_dt, tick) => ticks.push(tick));
    expect(r2.stepsExecuted).toBe(1);
    expect(ticks).toEqual([1]);

    // Huge 500ms lag spike is clamped to 50ms -> max 3 steps
    const r3 = stepper.advance(500, (_dt, tick) => ticks.push(tick));
    expect(r3.stepsExecuted).toBe(3);
    expect(stepper.getTicks()).toBe(4);

    // Invalid deltas are safely ignored
    const r4 = stepper.advance(Number.NaN, (_dt, tick) => ticks.push(tick));
    expect(r4.stepsExecuted).toBe(0);
  });

  it('HitstopManager preserves longer freeze frames and counts down accurately', () => {
    const hitstop = new HitstopManager();
    expect(hitstop.isFrozen()).toBe(false);

    hitstop.trigger(10, 'parry');
    hitstop.trigger(3, 'light_hit'); // shorter trigger must not overwrite parry freeze
    expect(hitstop.getRemainingFrames()).toBe(10);
    expect(hitstop.getActiveReason()).toBe('parry');

    let frozenTicks = 0;
    while (hitstop.consumeTick()) {
      frozenTicks += 1;
    }
    expect(frozenTicks).toBe(10);
    expect(hitstop.isFrozen()).toBe(false);
  });

  it('ObjectPool reuses preallocated objects and enforces max capacity', () => {
    const resetSpy = vi.fn((p: { x: number; active: boolean }) => {
      p.x = 0;
      p.active = false;
    });
    const pool = new ObjectPool(() => ({ x: 0, active: false }), resetSpy, 2, 2);

    const a = pool.acquire();
    const b = pool.acquire();
    const c = pool.acquire();

    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(c).toBeNull();
    expect(pool.getActiveCount()).toBe(2);

    if (a) {
      a.x = 42;
      a.active = true;
      pool.release(a);
    }

    expect(resetSpy).toHaveBeenCalledTimes(1);
    expect(pool.getActiveCount()).toBe(1);
    const recycled = pool.acquire();
    expect(recycled).toBe(a);
    expect(recycled?.x).toBe(0);
  });

  it('Viewport scaling supports 16:9 to 20:9 with fixed 270px height and quality profiles', () => {
    expect(computeLogicalViewportSize(1920, 1080)).toEqual({
      width: VIEWPORT.BASE_WIDTH,
      height: VIEWPORT.FIXED_HEIGHT
    });
    expect(computeLogicalViewportSize(2400, 1080)).toEqual({
      width: VIEWPORT.MAX_WIDTH,
      height: VIEWPORT.FIXED_HEIGHT
    });
    expect(computeLogicalViewportSize(0, 0)).toEqual({
      width: VIEWPORT.BASE_WIDTH,
      height: VIEWPORT.BASE_HEIGHT
    });

    const normal = getQualityProfile(false);
    const thermal = getQualityProfile(true);
    expect(normal.maxAudioVoices).toBe(PERFORMANCE_BUDGET.MAX_AUDIO_VOICES_NORMAL);
    expect(thermal.maxAudioVoices).toBe(PERFORMANCE_BUDGET.MAX_AUDIO_VOICES_THERMAL);
    expect(thermal.maxParticles).toBe(PERFORMANCE_BUDGET.MAX_PARTICLES_THERMAL);
  });
});

describe('SaveManager & Diegetic Identity Persistence', () => {
  it('sanitizes player engraved name to 1-12 chars with SIN NOMBRE fallback', () => {
    expect(sanitizeEngravedName('   ')).toBe('SIN NOMBRE');
    expect(sanitizeEngravedName('Elena@#%!')).toBe('Elena');
    expect(sanitizeEngravedName('Maximiliano-Velasquez')).toBe('Maximiliano-');
    expect(sanitizeEngravedName('  José   Luis  ')).toBe('José Luis');
    expect(formatDiegeticText('LA CENIZA RECLAMA A [NOMBRE]', 'Elena')).toBe(
      'LA CENIZA RECLAMA A Elena'
    );
    expect(formatDiegeticText('LA CENIZA RECLAMA A [NOMBRE]', '')).toBe(
      'LA CENIZA RECLAMA A SIN NOMBRE'
    );
  });

  it('persists engraved name, Ember Barrel checkpoint, shortcuts, Ash Mark, and recovers from backup corruption', () => {
    const storage = new MemoryStorageAdapter();
    const saveManager = new SaveManager(storage);

    let save = saveManager.loadOrCreate(0);
    expect(save.player.engravedName).toBe('SIN NOMBRE');
    expect(save.settings.touchControlOpacity).toBe(0.3);

    save = saveManager.setEngravedName(save, 'ELENA');
    expect(save.player.engravedName).toBe('ELENA');
    expect(save.player.hasEngravedPlate).toBe(true);

    // Rest at Barrel #1 and accumulate embers
    save = saveManager.recordEmberBarrelRest(save, {
      levelId: 'level_00_bovedas',
      roomId: 'S02_anden_colapsado',
      barrelId: 'barrel_l0_01',
      spawnX: 576,
      spawnY: 720
    });
    save = saveManager.unlockShortcut(save, 'shortcut_sluice_b2');
    save.player.embers = 185;
    saveManager.save(save);

    // Player dies in El Canal Hondo -> Ash Mark placed at safe ground, embers reset to 0
    save = saveManager.recordPlayerDeath(save, 1152, 736, 'S03_canal_hondo');
    expect(save.deathCount).toBe(1);
    expect(save.player.embers).toBe(0);
    expect(save.ashMark).toEqual({
      active: true,
      levelId: 'level_00_bovedas',
      roomId: 'S03_canal_hondo',
      x: 1152,
      y: 736,
      storedEmbers: 185,
      createdAtDeathCount: 1
    });

    // Recover Ash Mark
    const recovery = saveManager.recoverAshMark(save);
    expect(recovery.recoveredEmbers).toBe(185);
    expect(recovery.save.player.embers).toBe(185);
    expect(recovery.save.ashMark).toBeNull();

    // Corrupt primary storage key -> SaveManager must recover last valid backup automatically
    storage.setItem(saveManager.getPrimaryKey(0), '{"corrupt": true}');
    const recovered = saveManager.load(0);
    expect(recovered).not.toBeNull();
    expect(recovered?.player.engravedName).toBe('ELENA');
    expect(recovered?.worldState.unlockedShortcuts).toContain('shortcut_sluice_b2');
    expect(recovered?.lastEmberBarrel.barrelId).toBe('barrel_l0_01');
  });
});
