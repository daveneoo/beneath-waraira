import { describe, expect, it } from 'vitest';
import level from '../src/data/levels/level-00-bovedas.json';
import items from '../src/data/items.json';
import { PhysicsWorld } from '../src/entities/PhysicsWorld';
import type { LevelData } from '../src/core/Types';
import { MemoryStorageAdapter } from '../src/persistence/StorageAdapter';
import { SaveManager } from '../src/persistence/SaveManager';
import { CANE, canTake, offerings, isGuardian } from '../src/systems/ValleyRitual';
import { CombatSystem } from '../src/systems/CombatSystem';
import { HitstopManager } from '../src/core/HitstopManager';

const map = level as LevelData;
describe('Las bóvedas del río · expansión', () => {
  it('keeps the original spawn, boss and counts without a fourth shortcut', () => {
    expect([
      map.sectors.length,
      map.enemies.length,
      map.pickups.length,
      map.secrets.length,
      map.barrels.length
    ]).toEqual([12, 30, 32, 9, 3]);
    expect(map.spawn).toMatchObject({ x: 7, y: 60 });
    expect(map.enemies.filter((e) => isGuardian(e.id))).toHaveLength(2);
    expect(map.enemies.filter((e) => e.type === 'boss_machinist').map((e) => e.id)).toEqual([
      'boss_silbon'
    ]);
    expect(map.shortcuts.map((x) => x.id)).toEqual([
      'shortcut_sluice_b2',
      'shortcut_T-1',
      'shortcut_G-3'
    ]);
    expect(map.ladders.filter((x) => x.y < 68 && x.y + x.h >= 68).map((x) => x.x)).toEqual([
      46, 115, 164
    ]);
    for (const list of [map.enemies, map.pickups, map.secrets, map.ladders, map.sectors, map.barrels])
      expect(new Set(list.map((e) => e.id)).size).toBe(list.length);
  });
  it('places every new pickup on reachable ground outside solid tiles', () => {
    const world = new PhysicsWorld(map);
    for (const p of map.pickups.filter((p) => p.y >= 68)) {
      const x = (p.x + 0.5) * 16,
        y = (p.y + 1) * 16;
      expect(world.hasGroundAhead(x, y), p.id).toBe(true);
      expect(
        world.solids.some((s) => x > s.x && x < s.x + s.w && y > s.y && y - 26 < s.y + s.h),
        p.id
      ).toBe(false);
      expect(world.isPointInDeepWater(x, y - 4)).toBeNull();
      expect(items.items.some((i) => i.id === p.itemIds[0])).toBe(true);
    }
  });
  it('keeps ladder shafts clear and unlocks them independently', () => {
    const world = new PhysicsWorld(map);
    for (const l of world.ladders)
      expect(
        world.solids.some(
          (s) => l.centerX > s.x && l.centerX < s.x + s.w && l.y < s.y + s.h && l.y + l.h > s.y
        ),
        l.id
      ).toBe(false);
    const open = () => world.ladders.filter((l) => l.unlocked).map((l) => l.id);
    expect(open()).toContain('shaft_115');
    for (const sc of map.shortcuts) {
      expect(open()).not.toContain(sc.unlocksLadderId);
      world.unlockLadder(sc.unlocksLadderId!);
      expect(open()).toContain(sc.unlocksLadderId);
    }
    expect(open()).not.toContain('surface_rail');
  });
  it('connects the underground decks and all offerings without relying on any shortcut', () => {
    // Flood-fill the walking surface and ladder links. The altar wall is closed until the ritual.
    const walk = new Set<string>();
    const k = (x: number, y: number) => x + ',' + y;
    for (const f of [...map.solids, ...map.oneWayPlatforms]) {
      if (![87, 100, 113, 111, 109, 106].includes(f.y)) continue;
      for (let x = f.x; x < f.x + f.w; x++) {
        if (
          !map.solids.some((s) => x >= s.x && x < s.x + s.w && s.y < f.y && s.y + s.h > f.y - 2) &&
          !map.waterVolumes.some(
            (s) => s.lethal && x >= s.x && x < s.x + s.w && f.y > s.y && f.y <= s.y + s.h
          )
        )
          walk.add(k(x, f.y));
      }
    }
    function explore(unlocked: boolean) {
      const q = [[115, 87]];
      const seen = new Set<string>();
      for (const [x = 0, y = 0] of q) {
        if (seen.has(k(x, y)) || !walk.has(k(x, y)) || (!unlocked && x >= 195)) continue;
        seen.add(k(x, y));
        for (const dx of [-1, 1]) for (const dy of [-2, 0, 2]) q.push([x + dx, y + dy]);
        for (const l of map.ladders.filter((l) => l.x === x && l.unlocked && l.y >= 87)) {
          if (l.y === y) q.push([x, y + l.h]);
          if (l.y + l.h === y) q.push([x, l.y]);
        }
      }
      return seen;
    }
    const before = explore(false),
      after = explore(true);
    for (const p of [...map.pickups, ...map.shortcuts, ...map.barrels].filter((p) => p.y >= 68)) {
      expect(before.has(k(p.x, p.y + 1)), p.id).toBe(p.x < 195);
      expect(after.has(k(p.x, p.y + 1)), p.id).toBe(true);
    }
  });
  it('requires three different offerings, an opened wall and darkness, then persists progress', () => {
    const m = new SaveManager(new MemoryStorageAdapter());
    let save = m.createNewSave('Dave');
    for (const id of offerings) {
      expect(canTake(save, id, true)).toBe(false);
      save = m.markSecretDiscovered(save, 'secret_' + id);
      expect(canTake(save, id, true)).toBe(true);
      expect(canTake(save, 'loot_cane', false)).toBe(false);
      save.worldState.collectedWorldItems.push(id);
    }
    expect(canTake(save, 'loot_cane', false)).toBe(false);
    save = m.markSecretDiscovered(save, 'secret_chapel');
    expect(canTake(save, 'loot_cane', true)).toBe(false);
    expect(canTake(save, 'loot_cane', false)).toBe(true);
    save.player.equippedWeaponId = CANE;
    save = m.markBossDefeated(save, 'mini_remachador');
    save = m.unlockShortcut(save, 'shortcut_G-3');
    const loaded = m.load(0)!;
    expect(loaded.worldState).toEqual(save.worldState);
    expect(loaded.player.equippedWeaponId).toEqual(CANE);
  });
  it('applies the ash bonus only on ash targets and registers an impact once', () => {
    const combat = new CombatSystem(new HitstopManager());
    const move = combat.getWeaponFrameData(CANE).light1;
    const attack = (id: string) =>
      combat.resolvePlayerAttackOnEnemy({
        weaponId: CANE,
        move,
        swingId: 1,
        maxCharged: false,
        playerOrigin: { x: 0, y: 0 },
        playerFacing: 1,
        enemy: {
          id,
          ashBound: id === 'boss_silbon',
          hurtbox: { x: 5, y: -5, w: 12, h: 10 },
          hp: 120,
          poise: 60,
          poiseMax: 60,
          isParriedStaggered: false
        }
      });
    expect(attack('deep_0').damage).toBe(move.baseDamage);
    expect(attack('boss_silbon').damage).toBe(Math.round(move.baseDamage * 1.25));
    expect(attack('boss_silbon').hit).toBe(false);
  });
});
