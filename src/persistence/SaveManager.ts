import { COMBAT_CONSTANTS, PLAYER_NAME_RULES } from '../config/physicsConstants';
import type { LastEmberBarrel, SaveData } from '../core/Types';
import { createDefaultStorageAdapter, type StorageAdapter } from './StorageAdapter';

export const SAVE_SCHEMA_VERSION = 1;
const SAVE_KEY_PREFIX = 'ceniza_valle_save_v1_slot_';

const ALLOWED_NAME_CHARS = /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\- ]/g;

export function sanitizeEngravedName(rawName: string): string {
  const cleaned = rawName
    .replace(ALLOWED_NAME_CHARS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PLAYER_NAME_RULES.MAX_LENGTH)
    .trim();

  if (cleaned.length < PLAYER_NAME_RULES.MIN_LENGTH) {
    return PLAYER_NAME_RULES.FALLBACK_NAME;
  }

  return cleaned;
}

export function formatDiegeticText(template: string, engravedName: string): string {
  const safeName = sanitizeEngravedName(engravedName);
  return template.replace(/\[NOMBRE\]/g, safeName);
}

/**
 * Deterministic 64-bit split FNV-1a hex checksum for corruption detection without async WebCrypto.
 */
export function computeSaveChecksum(data: Omit<SaveData, 'checksum'>): string {
  const serialized = JSON.stringify(data);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;

  for (let i = 0; i < serialized.length; i += 1) {
    const code = serialized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }

  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fnv1a-${part1}${part2}`;
}

function withChecksum(data: Omit<SaveData, 'checksum'>): SaveData {
  return {
    ...data,
    checksum: computeSaveChecksum(data)
  };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseAndValidateSave(raw: string | null): SaveData | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObjectRecord(parsed)) {
      return null;
    }

    if (
      parsed['schemaVersion'] !== SAVE_SCHEMA_VERSION ||
      typeof parsed['checksum'] !== 'string' ||
      !isObjectRecord(parsed['player']) ||
      !isObjectRecord(parsed['lastEmberBarrel']) ||
      !isObjectRecord(parsed['worldState']) ||
      !isObjectRecord(parsed['inventory']) ||
      !isObjectRecord(parsed['settings'])
    ) {
      return null;
    }

    const candidate = parsed as unknown as SaveData;
    const { checksum, ...payload } = candidate;
    const expected = computeSaveChecksum(payload);
    if (checksum !== expected) {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
}

function appendUnique(list: readonly string[], item: string): string[] {
  if (list.includes(item)) {
    return [...list];
  }
  return [...list, item];
}

export class SaveManager {
  private readonly storage: StorageAdapter;

  constructor(storage: StorageAdapter = createDefaultStorageAdapter()) {
    this.storage = storage;
  }

  public getPrimaryKey(slotId = 0): string {
    return `${SAVE_KEY_PREFIX}${slotId}`;
  }

  public getBackupKey(slotId = 0): string {
    return `${SAVE_KEY_PREFIX}${slotId}.bak`;
  }

  public createNewSave(rawName?: string, slotId = 0): SaveData {
    const now = new Date().toISOString();
    const hasName = rawName !== undefined && rawName.trim().length > 0;
    const engravedName = hasName ? sanitizeEngravedName(rawName) : PLAYER_NAME_RULES.FALLBACK_NAME;

    return withChecksum({
      schemaVersion: SAVE_SCHEMA_VERSION,
      slotId,
      createdAt: now,
      updatedAt: now,
      playTimeSeconds: 0,
      deathCount: 0,
      player: {
        engravedName,
        hasEngravedPlate: hasName,
        hp: COMBAT_CONSTANTS.PLAYER_BASE_HP,
        maxHp: COMBAT_CONSTANTS.PLAYER_BASE_HP,
        staminaMax: COMBAT_CONSTANTS.PLAYER_BASE_STAMINA,
        thermosCharges: COMBAT_CONSTANTS.PLAYER_THERMOS_MAX_CHARGES,
        thermosMaxCharges: COMBAT_CONSTANTS.PLAYER_THERMOS_MAX_CHARGES,
        lampOn: false,
        embers: 0,
        equippedWeaponId: 'weapon_forged_rebar',
        equippedRelicIds: []
      },
      lastEmberBarrel: {
        levelId: 'level_00_bovedas',
        roomId: 'S01_sala_despertar',
        barrelId: 'spawn_s01_initial',
        spawnX: 128,
        spawnY: 976
      },
      ashMark: null,
      worldState: {
        currentLevelId: 'level_00_bovedas',
        litBarrels: [],
        unlockedShortcuts: [],
        openedDoors: [],
        discoveredSecrets: [],
        defeatedBosses: [],
        collectedWorldItems: [],
        visitedRooms: ['S01_sala_despertar'],
        narrativeFlags: {
          introWakeCompleted: false
        }
      },
      inventory: {
        weapons: [],
        consumables: [],
        keys: [],
        relics: [],
        loreItems: [
          {
            itemId: 'item_engraved_tag',
            quantity: 1,
            inspected: false
          }
        ]
      },
      settings: {
        touchControlScale: 1.0,
        touchControlOpacity: 0.3,
        hapticsEnabled: true,
        lowPowerThermalMode: false,
        audio: {
          master: 0.85,
          sfx: 0.9,
          ambient: 0.8,
          music: 0.75
        }
      }
    });
  }

  public save(data: SaveData): boolean {
    const primaryKey = this.getPrimaryKey(data.slotId);
    const backupKey = this.getBackupKey(data.slotId);

    const existingPrimary = this.storage.getItem(primaryKey);
    if (existingPrimary && parseAndValidateSave(existingPrimary) !== null) {
      this.storage.setItem(backupKey, existingPrimary);
    }

    const { checksum: _ignored, ...rest } = data;
    const stamped = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      player: {
        ...rest.player,
        engravedName: sanitizeEngravedName(rest.player.engravedName)
      }
    });

    const ok = this.storage.setItem(primaryKey, JSON.stringify(stamped));
    return ok;
  }

  public load(slotId = 0): SaveData | null {
    const primary = parseAndValidateSave(this.storage.getItem(this.getPrimaryKey(slotId)));
    if (primary !== null) {
      return primary;
    }

    const backup = parseAndValidateSave(this.storage.getItem(this.getBackupKey(slotId)));
    if (backup !== null) {
      this.storage.setItem(this.getPrimaryKey(slotId), JSON.stringify(backup));
      return backup;
    }

    return null;
  }

  public loadOrCreate(slotId = 0): SaveData {
    const existing = this.load(slotId);
    if (existing !== null) {
      return existing;
    }
    const fresh = this.createNewSave(undefined, slotId);
    this.save(fresh);
    return fresh;
  }

  public deleteSave(slotId = 0): void {
    this.storage.removeItem(this.getPrimaryKey(slotId));
    this.storage.removeItem(this.getBackupKey(slotId));
  }

  public setEngravedName(data: SaveData, rawName: string): SaveData {
    const engravedName = sanitizeEngravedName(rawName);
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      player: {
        ...rest.player,
        engravedName,
        hasEngravedPlate: true
      },
      worldState: {
        ...rest.worldState,
        narrativeFlags: {
          ...rest.worldState.narrativeFlags,
          introWakeCompleted: true
        }
      }
    });
    this.save(updated);
    return updated;
  }

  public recordEmberBarrelRest(data: SaveData, barrel: LastEmberBarrel): SaveData {
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      player: {
        ...rest.player,
        hp: rest.player.maxHp,
        thermosCharges: rest.player.thermosMaxCharges
      },
      lastEmberBarrel: { ...barrel },
      worldState: {
        ...rest.worldState,
        currentLevelId: barrel.levelId,
        litBarrels: appendUnique(rest.worldState.litBarrels, barrel.barrelId),
        visitedRooms: appendUnique(rest.worldState.visitedRooms, barrel.roomId)
      }
    });
    this.save(updated);
    return updated;
  }

  public recordPlayerDeath(
    data: SaveData,
    safeX: number,
    safeY: number,
    roomId: string,
    levelId: string = data.worldState.currentLevelId
  ): SaveData {
    const nextDeathCount = data.deathCount + 1;
    const droppedEmbers = Math.max(0, data.player.embers);
    const { checksum: _ignored, ...rest } = data;

    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      deathCount: nextDeathCount,
      player: {
        ...rest.player,
        hp: rest.player.maxHp,
        thermosCharges: rest.player.thermosMaxCharges,
        embers: 0
      },
      ashMark: {
        active: true,
        levelId,
        roomId,
        x: Math.round(safeX),
        y: Math.round(safeY),
        storedEmbers: droppedEmbers,
        createdAtDeathCount: nextDeathCount
      }
    });
    this.save(updated);
    return updated;
  }

  public recoverAshMark(data: SaveData): { save: SaveData; recoveredEmbers: number } {
    if (!data.ashMark || !data.ashMark.active) {
      return { save: data, recoveredEmbers: 0 };
    }

    const recoveredEmbers = Math.max(0, data.ashMark.storedEmbers);
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      player: {
        ...rest.player,
        embers: rest.player.embers + recoveredEmbers
      },
      ashMark: null
    });
    this.save(updated);
    return { save: updated, recoveredEmbers };
  }

  public unlockShortcut(data: SaveData, shortcutId: string): SaveData {
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      worldState: {
        ...rest.worldState,
        unlockedShortcuts: appendUnique(rest.worldState.unlockedShortcuts, shortcutId)
      }
    });
    this.save(updated);
    return updated;
  }

  public markBossDefeated(data: SaveData, bossId: string): SaveData {
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      worldState: {
        ...rest.worldState,
        defeatedBosses: appendUnique(rest.worldState.defeatedBosses, bossId)
      }
    });
    this.save(updated);
    return updated;
  }

  public markSecretDiscovered(data: SaveData, secretId: string): SaveData {
    const { checksum: _ignored, ...rest } = data;
    const updated = withChecksum({
      ...rest,
      updatedAt: new Date().toISOString(),
      worldState: {
        ...rest.worldState,
        discoveredSecrets: appendUnique(rest.worldState.discoveredSecrets, secretId)
      }
    });
    this.save(updated);
    return updated;
  }
}
