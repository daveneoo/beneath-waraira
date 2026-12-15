// Shared strict domain contracts for Ceniza en el Valle (Milestone 2+)

export type Direction = -1 | 1;
export type AxisValue = -1 | 0 | 1;

export type SurfaceMaterial = 'concrete' | 'brick' | 'metal' | 'wood' | 'puddle';

export type AudioZoneId = 'awakening' | 'platform' | 'canal' | 'sluice' | 'boss_arena';

export type PlayerStateId =
  | 'WakingUp'
  | 'Idle'
  | 'Run'
  | 'Crouch'
  | 'Jump'
  | 'Fall'
  | 'JumpAttack'
  | 'Climb'
  | 'LightAttack'
  | 'HeavyCharge'
  | 'HeavyAttack'
  | 'DodgeRoll'
  | 'Parry'
  | 'Riposte'
  | 'LampToggle'
  | 'Heal'
  | 'Hurt'
  | 'Death'
  | 'RestAtBarrel';

export type HollowedStateId =
  | 'Trance'
  | 'Alert'
  | 'Chase'
  | 'Telegraph'
  | 'Attack'
  | 'Staggered'
  | 'Dead';

export type RiverFaunaStateId = 'SubmergedPatrol' | 'SurfaceAmbush' | 'Lunge' | 'Submerge';

export type BossStateId =
  | 'Dormant'
  | 'Idle'
  | 'Advance'
  | 'Telegraph'
  | 'Attack'
  | 'PhaseTransition'
  | 'Staggered'
  | 'Dead';

export type WeaponId =
  | 'weapon_forged_rebar'
  | 'weapon_notched_machete'
  | 'weapon_heavy_pipe'
  | 'weapon_cana_bendita';

export type ItemCategory = 'weapon' | 'consumable' | 'key' | 'relic' | 'lore' | 'tool';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface InputSnapshot {
  moveX: AxisValue;
  moveY: AxisValue;
  jumpPressed: boolean;
  jumpHeld: boolean;
  jumpJustReleased: boolean;
  attackPressed: boolean;
  attackHeld: boolean;
  attackJustReleased: boolean;
  attackHoldMs: number;
  dodgeParryPressed: boolean;
  lampPressed: boolean;
  lampHeld: boolean;
  lampHoldMs: number;
  healTriggered: boolean;
  interactPressed: boolean;
  pausePressed: boolean;
  /** Enforces mobile-first limit: max 4 simultaneous active inputs */
  activeInputCount: number;
}

export interface AttackMoveFrameData {
  id: 'light1' | 'light2' | 'heavy' | 'jumpAttack' | 'riposte';
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  totalFrames: number;
  cancelToNextFrame?: number;
  cancelToDodgeFrame?: number;
  staminaCost: number;
  baseDamage: number;
  maxChargeDamage?: number;
  poiseDamage: number;
  maxChargePoiseDamage?: number;
  reachPx: number;
  hitstopFrames: number;
  knockbackPxPerSec: number;
}

export interface WeaponFrameData {
  id: WeaponId;
  name: string;
  light1: AttackMoveFrameData;
  light2: AttackMoveFrameData;
  heavy: AttackMoveFrameData;
  jumpAttack: AttackMoveFrameData;
  riposte: AttackMoveFrameData;
}

export interface LampState {
  on: boolean;
  flickerRemainingMs: number;
  haloRadiusPx: number;
  coneRangePx: number;
  coneAngleDeg: number;
  effectiveIntensity: number;
}

export interface BossHudBar {
  bossId: string;
  name: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
}

export interface HudState {
  engravedName: string;
  hp: number;
  maxHp: number;
  stamina: number;
  staminaMax: number;
  staminaExhausted: boolean;
  thermosCharges: number;
  thermosMaxCharges: number;
  lampOn: boolean;
  lampFlickering: boolean;
  equippedWeaponId: WeaponId;
  embers: number;
  currentSectorName: string;
  currentSectorSubtitle: string;
  contextPrompt: string | null;
  bossBar: BossHudBar | null;
}

export interface ItemDef {
  emberValue?: number;
  id: string;
  name: string;
  category: ItemCategory | string;
  sector: string;
  effect: string;
  description: string;
}

export interface LoreUiStrings {
  barrelIgnitedTitle: string;
  barrelIgnitedSubtitle: string;
  barrelRestTitle: string;
  deathTitle: string;
  ashRecoveredTitle: string;
  ashRecoveredSubtitle: string;
  shortcutOpenedTitle: string;
  gateUnlockedTitle: string;
  prompts: Record<string, string>;
}

export interface LoreMiniBossData {
  id?: string;
  name: string;
  subtitle: string;
  preFightLine: string;
  defeatLine: string;
}

export interface LoreData {
  introSequence: {
    locationHeader: string;
    lines: string[];
    engravingPrompt: string;
    nameMaxLength: number;
    fallbackName: string;
  };
  uiStrings: LoreUiStrings;
  sectorTitles: Record<string, { name: string; subtitle: string }>;
  miniBoss: LoreMiniBossData;
}

export interface LevelSectorDef {
  id: string;
  name: string;
  subtitle: string;
  bounds: Rect;
  audioZone: AudioZoneId;
  openSkyParallax?: boolean;
}

export interface LevelSolidDef extends Rect {
  material: 'concrete' | 'brick' | 'metal' | 'wood';
}

export interface LevelOneWayPlatformDef {
  id?: string;
  x: number;
  y: number;
  w: number;
  material: 'wood' | 'metal';
  fragile?: boolean;
  collapseDelayMs?: number;
}

export interface LevelLadderDef {
  id: string;
  x: number;
  y: number;
  h: number;
  unlocked: boolean;
}

export interface LevelWaterVolumeDef extends Rect {
  id: string;
  depth: 'shallow' | 'deep';
  lethal: boolean;
}

export interface LevelBarrelDef {
  id: string;
  x: number;
  y: number;
  sectorId: string;
  litByDefault: boolean;
  unlockRequiresBossDefeated?: string;
}

export type LevelEnemyType =
  | 'hollowed_commuter'
  | 'hollowed_watcher'
  | 'hollowed_crawler'
  | 'river_caiman'
  | 'boss_machinist'
  | 'marana_stalker'
  | 'anima_brasa';

export interface LevelEnemySpawnDef {
  id: string;
  type: LevelEnemyType;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  sectorId: string;
  routine: string;
}

export interface LevelShortcutDef {
  id: string;
  x: number;
  y: number;
  sectorId?: string;
  unlocksLadderId?: string;
  opensGateId?: string;
  label?: string;
}

export interface LevelSecretDef extends Rect {
  id: string;
  revealRadiusPx: number;
  itemIds: string[];
  type?: string;
  hitsRequired?: number;
}

export interface LevelPickupDef {
  id: string;
  x: number;
  y: number;
  sectorId?: string;
  itemIds: string[];
}

export interface LevelPropDef {
  id?: string;
  type: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  text?: string;
  sectorId?: string;
}

export interface LevelData {
  levelId: string;
  tileSize: number;
  widthTiles: number;
  heightTiles: number;
  spawn: {
    x: number;
    y: number;
    sectorId: string;
  };
  sectors: LevelSectorDef[];
  solids: LevelSolidDef[];
  oneWayPlatforms: LevelOneWayPlatformDef[];
  ladders: LevelLadderDef[];
  waterVolumes: LevelWaterVolumeDef[];
  barrels: LevelBarrelDef[];
  enemies: LevelEnemySpawnDef[];
  shortcuts: LevelShortcutDef[];
  secrets: LevelSecretDef[];
  pickups: LevelPickupDef[];
  props: LevelPropDef[];
}

export interface LastEmberBarrel {
  levelId: string;
  roomId: string;
  barrelId: string;
  spawnX: number;
  spawnY: number;
}

export interface AshMarkData {
  active: boolean;
  levelId: string;
  roomId: string;
  x: number;
  y: number;
  storedEmbers: number;
  createdAtDeathCount: number;
}

export interface WeaponInventoryEntry {
  itemId: string;
  upgradeLevel: number;
  acquiredAt: string;
  inspected: boolean;
}

export interface InventoryItemEntry {
  itemId: string;
  quantity: number;
  inspected: boolean;
}

export interface InventorySaveState {
  weapons: WeaponInventoryEntry[];
  consumables: InventoryItemEntry[];
  keys: InventoryItemEntry[];
  relics: InventoryItemEntry[];
  loreItems: InventoryItemEntry[];
}

export interface WorldSaveState {
  currentLevelId: string;
  litBarrels: string[];
  unlockedShortcuts: string[];
  openedDoors: string[];
  discoveredSecrets: string[];
  defeatedBosses: string[];
  collectedWorldItems: string[];
  visitedRooms: string[];
  narrativeFlags: Record<string, boolean>;
}

export interface AudioSettings {
  master: number;
  sfx: number;
  ambient: number;
  music: number;
}

export interface GameSettings {
  touchControlScale: number;
  touchControlOpacity: number;
  hapticsEnabled: boolean;
  lowPowerThermalMode: boolean;
  audio: AudioSettings;
}

export interface PlayerSaveState {
  engravedName: string;
  hasEngravedPlate: boolean;
  hp: number;
  maxHp: number;
  staminaMax: number;
  thermosCharges: number;
  thermosMaxCharges: number;
  lampOn: boolean;
  embers: number;
  equippedWeaponId: WeaponId;
  equippedRelicIds: string[];
  hpUpgrades?: number;
  damageUpgrades?: number;
}

export interface SaveData {
  schemaVersion: number;
  slotId: number;
  createdAt: string;
  updatedAt: string;
  playTimeSeconds: number;
  deathCount: number;
  checksum: string;
  player: PlayerSaveState;
  lastEmberBarrel: LastEmberBarrel;
  ashMark: AshMarkData | null;
  worldState: WorldSaveState;
  inventory: InventorySaveState;
  settings: GameSettings;
}
