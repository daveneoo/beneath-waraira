import { StationDetail, wornStone } from '../rendering/StationDetail';
import { CANE, canTake, hasOfferings, isGuardian } from '../systems/ValleyRitual';
import { buildGallery, drawCane } from '../rendering/DeepGallery';
import Phaser from 'phaser';
import {
  CAMERA_CONSTANTS,
  COMBAT_CONSTANTS,
  LAMP_CONSTANTS,
  PHYSICS,
  TIMESTEP
} from '../config/physicsConstants';
import { gameEvents } from '../core/EventBus';
import { FixedTimestep } from '../core/FixedTimestep';
import { HitstopManager } from '../core/HitstopManager';
import type {
  AudioZoneId,
  HudState,
  InputSnapshot,
  LevelBarrelDef,
  LevelData,
  LevelPickupDef,
  LevelSectorDef,
  LevelSecretDef,
  LevelShortcutDef,
  Rect,
  SurfaceMaterial,
  Vec2,
  WeaponId
} from '../core/Types';
import {
  AnimaBrasaActor,
  HollowedActor,
  MachinistBossActor,
  MaranaActor,
  RiverFaunaActor,
  type PlayerSnapshotForAI
} from '../entities/EnemyActors';
import { gameServices } from '../entities/GameServices';
import { PhysicsWorld, type LadderRuntime } from '../entities/PhysicsWorld';
import { PlayerFSM, type PlayerStepContext } from '../fsm/PlayerFSM';
import { formatDiegeticText } from '../persistence/SaveManager';
import { AshParticleSystem } from '../rendering/AshParticleSystem';
import { HudRenderer } from '../rendering/HudRenderer';
import {
  LightingOverlay,
  type LightSourcePoint,
  type SecretHintTarget
} from '../rendering/LightingOverlay';
import { PALETTE_INT, RENDER_DEPTHS } from '../rendering/Palette';
import { ParallaxSystem } from '../rendering/ParallaxSystem';
import { ANIM_KEYS, TEXTURE_KEYS } from '../rendering/PixelTextureFactory';
import {
  WaterCrossSectionRenderer,
  type WaterReflectionSource
} from '../rendering/WaterCrossSectionRenderer';
import { CombatSystem, type IncomingEnemyAttack } from '../systems/CombatSystem';
import { LampLightSystem } from '../systems/LampLightSystem';
import { StaminaSystem } from '../systems/StaminaSystem';
import { DebugOverlay } from '../ui/DebugOverlay';
import { PauseOverlay } from '../ui/PauseOverlay';
import { PlaytestSurveyOverlay } from '../ui/PlaytestSurveyOverlay';
import { SCENE_KEYS } from './BootScene';

interface BarrelRuntime {
  def: LevelBarrelDef;
  x: number;
  y: number;
  lit: boolean;
  sprite: Phaser.GameObjects.Sprite;
}

interface PickupRuntime {
  def: LevelPickupDef;
  x: number;
  y: number;
  collected: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface ShortcutRuntime {
  def: LevelShortcutDef;
  x: number;
  y: number;
  activated: boolean;
  sprite: Phaser.GameObjects.Image;
}

interface BreakableWallRuntime {
  id: string;
  rect: Rect;
  hitsRemaining: number;
  broken: boolean;
  isSecret: boolean;
  sprite: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image;
}

interface FragilePlankVisual {
  platformId: string;
  baseX: number;
  baseY: number;
  w: number;
  sprite: Phaser.GameObjects.TileSprite;
}

interface SecretBeamVisual {
  platformId: string;
  sprite: Phaser.GameObjects.TileSprite;
}

interface LadderVisual {
  id: string;
  x: number;
  y: number;
  fullH: number;
  sprite: Phaser.GameObjects.TileSprite;
}

interface InteractableCandidate {
  kind: 'barrel' | 'pickup' | 'shortcut' | 'ashMark' | 'loreNote' | 'controlSwitch' | 'surfaceExit';
  id: string;
  x: number;
  y: number;
  prompt: string;
}

interface CenizaDebugApi {
  getState: () => {
    engravedName: string;
    sectorId: string;
    audioZone: AudioZoneId;
    playerState: string;
    x: number;
    y: number;
    hp: number;
    stamina: number;
    lampOn: boolean;
    thermosCharges: number;
    embers: number;
    bossHp: number;
    bossPhase: 1 | 2 | 3;
    aliveHollowed: number;
    aliveCaimans: number;
  };
  teleportToSector: (sectorId: string) => boolean;
  toggleLamp: () => boolean;
  unlockShortcut: () => void;
  restAtFirstBarrel: () => void;
}

declare global {
  interface Window {
    __CENIZA_DEBUG__?: CenizaDebugApi;
  }
}

/**
 * Main playable Vertical Slice for Level 0 — Las Bóvedas del Río.
 * Integrates 60Hz deterministic FSM simulation, AABB physics, mobile+PC controls,
 * procedural WebAudio, Caracas dark pixel-art parallax, 2D lighting, and water cross-section.
 */
export class GameScene extends Phaser.Scene {
  private level!: LevelData;
  private world!: PhysicsWorld;

  // Rendering pipeline
  private vista!: StationDetail;
  private parallax!: ParallaxSystem;
  private waterRenderer!: WaterCrossSectionRenderer;
  private lighting!: LightingOverlay;
  private ash!: AshParticleSystem;
  private hud!: HudRenderer;

  // Deterministic simulation core
  private fixedTimestep = new FixedTimestep();
  private hitstop = new HitstopManager();
  private stamina!: StaminaSystem;
  private combat!: CombatSystem;
  private lamp!: LampLightSystem;
  private playerFSM!: PlayerFSM;

  // Player runtime state (origin: bottom-center feet)
  private playerBloom!: Phaser.GameObjects.Image;
  private playerSprite!: Phaser.GameObjects.Sprite;
  private parryFlashSprite!: Phaser.GameObjects.Sprite;
  private playerX = 120;
  private playerY = 976;
  private playerVx = 0;
  private playerVy = 0;
  private playerGrounded = true;
  private playerHp: number = COMBAT_CONSTANTS.PLAYER_BASE_HP;
  private playerMaxHp: number = COMBAT_CONSTANTS.PLAYER_BASE_HP;
  private thermosCharges: number = COMBAT_CONSTANTS.PLAYER_THERMOS_MAX_CHARGES;
  private thermosMaxCharges: number = COMBAT_CONSTANTS.PLAYER_THERMOS_MAX_CHARGES;
  private equippedWeaponId: WeaponId = 'weapon_forged_rebar';
  private embers = 0;
  private groundMaterial: SurfaceMaterial = 'concrete';
  private activeLadder: LadderRuntime | null = null;
  private dropThroughFrames = 0;
  private jumpedIntentionally = false;
  private rolledOffLedge = false;
  private stepDistAccum = 0;
  private playerHurtFlashMs = 0;
  private lastPlayerAnimKey = '';
  private prevUpInteractHeld = false;
  private safeGroundX = 120;
  private safeGroundY = 976;
  private safeGroundSectorId = 'S01_sala_despertar';
  private deathRespawnTimerMs = 0;
  private isDying = false;

  // World entities
  private barrels: BarrelRuntime[] = [];
  private pickups: PickupRuntime[] = [];
  private shortcuts: ShortcutRuntime[] = [];
  private breakables: BreakableWallRuntime[] = [];
  private fragilePlankVisuals: FragilePlankVisual[] = [];
  private secretBeamVisuals: SecretBeamVisual[] = [];
  private ladderVisuals: LadderVisual[] = [];
  private hydraulicGateSprite: Phaser.GameObjects.Image | null = null;
  private bossGateSprite: Phaser.GameObjects.Graphics | null = null;
  private bossGateLocked = false;
  private controlPuzzleStep = 0;
  private controlPuzzleSolved = false;
  private readonly controlSwitches = [
    { id: 'switch_1', label: 'I', order: 2, x: 142 * 16, y: 37 * 16 },
    { id: 'switch_2', label: 'II', order: 1, x: 148 * 16, y: 37 * 16 },
    { id: 'switch_3', label: 'III', order: 3, x: 154 * 16, y: 37 * 16 }
  ];
  private ashMarkSprite: Phaser.GameObjects.Image | null = null;
  private loreNotePos: Vec2 | null = null;
  private secretDefs: LevelSecretDef[] = [];

  private hollowedActors: HollowedActor[] = [];
  private caimanActors: RiverFaunaActor[] = [];
  private maranaActors: MaranaActor[] = [];
  private animaActors: AnimaBrasaActor[] = [];
  private crimsonOrbs: Array<{
    active: boolean;
    ownerId: string;
    reflected: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    lifeMs: number;
    sprite: Phaser.GameObjects.Image;
  }> = [];
  private worldUiGraphics: Phaser.GameObjects.Graphics | null = null;
  private bossActor: MachinistBossActor | null = null;
  private turecoPool: Array<{
    active: boolean;
    x: number;
    y: number;
    dir: 1 | -1;
    swingId: number;
    recoilTriggered: boolean;
    sprite: Phaser.GameObjects.Sprite;
  }> = [];
  private turecoSwingCounter = 900;

  // Camera & atmosphere state
  private currentSector: LevelSectorDef | null = null;
  private openSkyRatio = 0;
  private camScrollX = 0;
  private camScrollY = 0;
  private camLookAheadX = 0;
  private camFallOffsetY = 0;
  private reducedMotion = false;
  private shakeAmp = 0;
  private shakeDurationMs = 0;
  private shakeElapsedMs = 0;
  private punchX = 0;
  private punchY = 0;
  private lastHeavySlamSwingId = -1;
  private nearestInteractable: InteractableCandidate | null = null;

  // Optional ?fps=1 diagnostic counter (strictly hidden by default)
  private fpsText: Phaser.GameObjects.Text | null = null;
  private fpsSampleMs = 0;
  private fpsFrames = 0;
  private readonly playtestSurvey = new PlaytestSurveyOverlay();
  private readonly pauseOverlay = new PauseOverlay();
  private readonly debugOverlay = new DebugOverlay();
  private debugHitboxes = false;
  private isPaused = false;
  private caneHits = 0;
  private caneLastHit = -Infinity;
  private heardTrain = false;
  private gateArt!: Phaser.GameObjects.Graphics;
  private ritualArt!: Phaser.GameObjects.Graphics;
  private lastBell = -Infinity;
  private surfaceReady = false;

  // Reusable per-frame arrays & pre-allocated slots (zero hot-loop GC churn)
  private readonly activeLights: LightSourcePoint[] = [];
  private readonly secretTargets: SecretHintTarget[] = [];
  private readonly waterReflections: WaterReflectionSource[] = [];
  private readonly caimanPositions: Vec2[] = [];
  private readonly litBarrelPositions: Vec2[] = [];

  private readonly lightPool: LightSourcePoint[] = Array.from({ length: 8 }, () => ({
    id: '',
    x: 0,
    y: 0,
    radiusPx: 0,
    intensity: 1,
    kind: 'barrel' as const
  }));
  private readonly reflectionPool: WaterReflectionSource[] = Array.from({ length: 6 }, () => ({
    x: 0,
    y: 0,
    widthPx: 30,
    colorInt: PALETTE_INT.LAMP_AMBER,
    intensity: 1
  }));
  private readonly secretTargetPool: SecretHintTarget[] = Array.from({ length: 18 }, () => ({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    revealRadiusPx: 112,
    kind: 'secret' as const
  }));
  private readonly caimanPosPool: Vec2[] = Array.from({ length: 8 }, () => ({ x: 0, y: 0 }));
  private readonly barrelPosPool: Vec2[] = Array.from({ length: 4 }, () => ({ x: 0, y: 0 }));
  private readonly originReusable: Vec2 = { x: 0, y: 0 };
  private readonly plankCenterReusable: Vec2 = { x: 0, y: 0 };
  private readonly bossBarReusable = {
    bossId: '',
    name: '',
    hp: 0,
    maxHp: 1,
    phase: 1 as 1 | 2 | 3
  };
  private readonly hudStateReusable: HudState = {
    engravedName: '',
    hp: 100,
    maxHp: 100,
    stamina: 100,
    staminaMax: 100,
    staminaExhausted: false,
    thermosCharges: 3,
    thermosMaxCharges: 3,
    lampOn: false,
    lampFlickering: false,
    equippedWeaponId: 'weapon_forged_rebar',
    embers: 0,
    currentSectorName: '',
    currentSectorSubtitle: '',
    contextPrompt: null,
    bossBar: null
  };

  constructor() {
    super({ key: SCENE_KEYS.GAME });
  }

  public create(): void {
    this.level = gameServices.level0;
    this.world = new PhysicsWorld(this.level);

    const save = gameServices.activeSave;
    const vw = this.scale.width;
    const vh = this.scale.height;

    this.cameras.main.setBackgroundColor(PALETTE_INT.ABYSS_VOID);
    this.cameras.main.setBounds(0, 0, this.world.worldWidthPx, this.world.worldHeightPx);

    // Reset per-scene arrays and state
    this.barrels = [];
    this.pickups = [];
    this.shortcuts = [];
    this.breakables = [];
    this.fragilePlankVisuals = [];
    this.secretBeamVisuals = [];
    this.ladderVisuals = [];
    this.hollowedActors = [];
    this.caimanActors = [];
    this.bossActor = null;
    this.bossGateLocked = false;
    this.isDying = false;
    this.isPaused=false;
    this.deathRespawnTimerMs = 0;
    this.currentSector = null;
    this.lastPlayerAnimKey = '';

    // Core simulation systems
    this.fixedTimestep = new FixedTimestep();
    this.hitstop = new HitstopManager();
    this.stamina = new StaminaSystem(save.player.staminaMax);
    this.controlPuzzleSolved = save.worldState.unlockedShortcuts.includes('shortcut_sluice_b2');
    this.controlPuzzleStep = 0;
    this.caneHits = 0;
    this.heardTrain = false;
    this.lastBell = -Infinity;
    this.surfaceReady = save.worldState.defeatedBosses.includes('boss_silbon');
    this.activeLadder = null;
    this.restoreRelics();
    this.combat = new CombatSystem(this.hitstop, gameEvents);
    this.lamp = new LampLightSystem(save.player.lampOn);
    this.playerFSM = new PlayerFSM('Idle', (from, to) => {
      gameEvents.emit('player:stateChanged', { from, to });
    });

    // Restore player stats & inventory flags from save
    this.playerHp = save.player.hp > 0 ? save.player.hp : save.player.maxHp;
    this.playerMaxHp = save.player.maxHp;
    this.thermosCharges = save.player.thermosCharges;
    this.thermosMaxCharges = save.player.thermosMaxCharges;
    this.equippedWeaponId = save.player.equippedWeaponId;
    this.embers = save.player.embers;
    this.combat.setDamageMultiplier(1 + (save.player.damageUpgrades ?? 0) * 0.1);

    // 1. Rendering subsystems
    this.vista=new StationDetail(this);
    this.parallax = new ParallaxSystem(this, Math.max(vw, 600), vh);
    this.buildWorldGeometryAndProps();
    this.waterRenderer = new WaterCrossSectionRenderer(
      this,
      this.level.waterVolumes,
      this.level.tileSize
    );
    this.lighting = new LightingOverlay(this, vw, vh);
    this.ash = new AshParticleSystem(this, vw, vh);
    this.hud = new HudRenderer(this, vw, vh, 0, 0);

    // 2. Spawn entities
    buildGallery(this, this.level);
    this.gateArt=this.add.graphics().setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES);
    this.ritualArt=this.add.graphics().setDepth(RENDER_DEPTHS.LIGHTING_REVEAL_HINT);
    for(const id of save.worldState.discoveredSecrets)this.lamp.markSecretRevealed(id);
    this.spawnWorldEntities();
    this.refreshSeals();
    this.spawnPlayerFromSave();
    this.syncAshMarkVisual();

    // 3. Snap camera immediately to player
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.camLookAheadX = 0;
    this.camFallOffsetY = 0;
    this.camScrollX = Math.max(
      0,
      Math.min(this.world.worldWidthPx - vw, this.playerX - vw * 0.42)
    );
    this.camScrollY = Math.max(
      0,
      Math.min(this.world.worldHeightPx - vh, this.playerY - vh * 0.62)
    );
    this.cameras.main.setScroll(Math.round(this.camScrollX), Math.round(this.camScrollY));

    // 4. Enable gameplay input + mobile touch overlay + audio
    gameServices.input.setKeyboardEnabled(true);
    gameServices.input.setTouchControlsVisible(true);
    gameServices.setUtilityBarVisible(true);
    gameServices.audio.setLampState(this.lamp.isOn());

    this.updateSectorContext(true);
    this.cameras.main.fadeIn(420, 8, 10, 13);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleScaleResize, this);
    this.initOptionalFpsCounter();
    this.bindQuickWeaponSwitch();
    this.registerDebugApi();
    if (DebugOverlay.isEnabledFromUrl()) {
      this.debugOverlay.mount({
        teleportSector: (sectorId) => {
          window.__CENIZA_DEBUG__?.teleportToSector(sectorId);
        },
        goEnding: () => {
          this.scene.start(SCENE_KEYS.SURFACE_ENDING);
        },
        toggleHitboxes: () => {
          this.debugHitboxes = !this.debugHitboxes;
          return this.debugHitboxes;
        },
        respawnBarrel: () => {
          window.__CENIZA_DEBUG__?.restAtFirstBarrel();
        }
      });
    }

    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('survey') === '1'
    ) {
      this.time.delayedCall(250, () => this.openPlaytestSurvey());
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
  }

  public override update(_time: number, delta: number): void {
    if (this.isPaused) {
      return;
    }
    const dtSec = Math.min(0.05, delta / 1000);

    this.fixedTimestep.advance(delta, (fixedDtSec) => {
      this.fixedUpdate(fixedDtSec);
    });

    this.updateVisualFrame(dtSec);
  }

  private fixedUpdate(dtSec: number): void {
    const dtMs = dtSec * 1000;

    if (this.hitstop.consumeTick()) {
      return;
    }

    if (this.playerHurtFlashMs > 0) {
      this.playerHurtFlashMs = Math.max(0, this.playerHurtFlashMs - dtMs);
    }

    if (this.isDying) {
      this.deathRespawnTimerMs -= dtMs;
      if (this.deathRespawnTimerMs <= 0) {
        this.completeRespawnAfterDeath();
      }
      return;
    }

    // 1. Sample unified mobile + PC input (strictly <= 4 simultaneous inputs)
    const input = gameServices.input.sample(
      dtMs,
      this.playerGrounded,
      this.jumpedIntentionally,
      this.rolledOffLedge
    );

    if (input.pausePressed && !this.isDying && !this.isPaused) {
      this.openPauseMenu();
      return;
    }

    // Contextual Up-arrow interact when NOT on a ladder
    const onLadderNow = this.activeLadder ?? this.world.findOverlappingLadder(
      this.playerX,
      this.playerY,
      PHYSICS.PLAYER_HURTBOX_H
    );
    const upJustPressed = input.moveY === -1 && !this.prevUpInteractHeld;
    this.prevUpInteractHeld = input.moveY === -1;
    const contextualInteract =
      input.interactPressed || (upJustPressed && onLadderNow === null && this.nearestInteractable !== null);

    // 2. Step Player FSM
    const weapon = this.combat.getWeaponFrameData(this.equippedWeaponId);
    const canRiposte = this.findRiposteCandidate() !== null;
    const stepCtx: PlayerStepContext = {
      input,
      buffer: gameServices.input.getBuffer(),
      stamina: this.stamina,
      weapon,
      isGrounded: this.playerGrounded,
      onLadder: !!onLadderNow && (this.activeLadder !== null || input.moveY !== -1 || this.playerY > onLadderNow.y + 2),
      canDescend: !!onLadderNow && Math.abs(this.playerY-onLadderNow.y)<=2,
      canRiposte,
      thermosCharges: this.thermosCharges,
      hp: this.playerHp,
      maxHp: this.playerMaxHp,
      lampOn: this.lamp.isOn(),
      dtMs
    };

    const events = this.playerFSM.step(stepCtx);

    if (events.lampToggled) {
      const nextOn = this.lamp.toggle();
      gameServices.activeSave.player.lampOn = nextOn;
      gameEvents.emit('player:lampToggled', { on: nextOn, x: this.playerX, y: this.playerY - 14 });
    }

    if (events.healApplied && this.thermosCharges > 0) {
      this.thermosCharges -= 1;
      const before = this.playerHp;
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + COMBAT_CONSTANTS.PLAYER_THERMOS_HEAL_HP);
      gameEvents.emit('player:healed', {
        amount: this.playerHp - before,
        chargesRemaining: this.thermosCharges
      });
      this.ash.emitBurst(this.playerX, this.playerY - 16, 8, 'ember');
    }

    if (events.attackStarted) {
      const facing = this.playerFSM.getFacing();
      const isHeavy = events.attackStarted === 'heavy';
      gameEvents.emit('combat:swing', {
        weaponId: this.equippedWeaponId,
        heavy: isHeavy,
        x: this.playerX,
        y: this.playerY - 14
      });
      if (!isHeavy) {
        this.emitSlashSparksVfx(this.playerX + facing * 14, this.playerY - 16, facing);
        this.triggerCameraPunch(facing * 2.5, 0);
      } else {
        this.triggerCameraPunch(facing * 3.0, 1.5);
      }
    }

    if (events.droppedOneWay) {
      this.dropThroughFrames = 10;
    }

    if (contextualInteract || events.interactTriggered) {
      this.tryInteract(stepCtx);
    }

    // 3. Apply player kinematics & AABB collision
    this.stepPlayerPhysics(dtSec, input, events.jumped, onLadderNow, stepCtx);

    // 4. Update fragile planks & lamp secrets
    const brokenPlanks = this.world.updateFragilePlanks(dtMs);
    for (const pid of brokenPlanks) {
      const vis = this.fragilePlankVisuals.find((v) => v.platformId === pid);
      if (vis) {
        this.ash.emitBurst(vis.baseX + vis.w * 0.5, vis.baseY + 4, 10, 'ash');
        gameServices.audio.playSfx('footstep_wood_crack', {
          worldX: vis.baseX + vis.w * 0.5,
          worldY: vis.baseY
        });
      }
    }

    this.lamp.update(dtMs);
    this.updateSecretRevelations(dtMs);

    this.updateRitual();
    // 5. Player active weapon hitbox resolution (enemies, boss, breakable barricade/secret wall)
    const activeMove = this.playerFSM.getActiveAttackMove(weapon);
    if (activeMove) {
      if (activeMove.id === 'heavy') {
        const sid = this.playerFSM.getSwingId();
        if (sid !== this.lastHeavySlamSwingId) {
          this.lastHeavySlamSwingId = sid;
          const facing = this.playerFSM.getFacing();
          this.emitGroundSlamDustVfx(this.playerX + facing * 18, this.playerY);
          this.triggerCameraPunch(facing * 3.5, 2.5);
        }
      }
      this.resolvePlayerActiveAttack(activeMove, stepCtx);
    }

    // 6. Step enemies, river fauna, and mini-boss
    const playerInShallowWater = this.groundMaterial === 'puddle';
    const playerLowOverCanal = this.isPlayerOverDeepWaterDanger();
    const aiSnapshot: PlayerSnapshotForAI = {
      x: this.playerX,
      y: this.playerY,
      facing: this.playerFSM.getFacing(),
      alive: !this.isDying,
      crouching: this.playerFSM.getState() === 'Crouch',
      inShallowWater: playerInShallowWater,
      inWaterOrLowScaffold: playerLowOverCanal,
      isClimbing: this.playerFSM.getState() === 'Climb',
      activeLadderX: this.activeLadder ? this.activeLadder.centerX : null
    };

    const playerHurtbox = this.getPlayerHurtbox();

    for (const enemy of this.hollowedActors) {
      if(Math.abs(enemy.x-this.playerX)>540 || Math.abs(enemy.y-this.playerY)>300)continue;
      const previous = enemy.fsm.getState();
      const incoming = enemy.update(dtSec, this.world, aiSnapshot, this.lamp);
      if (isGuardian(enemy.id) && previous !== enemy.fsm.getState() && enemy.alive) {
        if (enemy.fsm.getState()==='Telegraph') {
          const bell = enemy.id==='mini_campanera';
          gameServices.audio.playSfx('hollowed_telegraph',{worldX:enemy.x,worldY:enemy.y,pitchScale:bell?1.65:0.62});
          if(bell && !this.lamp.isOn() && this.time.now-this.lastBell>3500) {
            this.lastBell=this.time.now;
            this.ash.emitBurst(enemy.x,enemy.y-18,10,"ash");
          }
        }
        if (enemy.fsm.getState()==='Attack') {
          if(enemy.id==='mini_remachador') {
            this.emitGroundSlamDustVfx(enemy.x,enemy.y);
            this.triggerCameraShake(2,140);
          } else this.emitParryShockwaveVfx(enemy.x,enemy.y-15);
        }
      }
      if (incoming) {
        this.resolveIncomingAttack(incoming, playerHurtbox, stepCtx, (staggerFrames) => {
          enemy.onParried(staggerFrames);
        });
      }
    }

    for (const caiman of this.caimanActors) {
      const incoming = caiman.update(dtSec, aiSnapshot, this.lamp, (sx, sy, intensity) => {
        this.waterRenderer.spawnSplash(sx, sy, intensity);
      });
      if (incoming) {
        this.resolveIncomingAttack(incoming, playerHurtbox, stepCtx);
      }
    }

    for (const marana of this.maranaActors) {
      const incoming = marana.update(dtSec, aiSnapshot);
      if (incoming) {
        this.resolveIncomingAttack(incoming, playerHurtbox, stepCtx, (staggerFrames) => {
          marana.onParried(staggerFrames);
        });
      }
    }

    for (const anima of this.animaActors) {
      if(Math.abs(anima.x-this.playerX)>480||Math.abs(anima.y-this.playerY)>280)continue;
      const orbSpawn = anima.update(dtSec, this.world.hasLineOfSight(anima.x,anima.y,this.playerX,this.playerY-14) ? aiSnapshot : {...aiSnapshot,alive:false}, (cx, cy) => {
        gameServices.audio.playSfx('hollowed_telegraph', {
          worldX: cx,
          worldY: cy,
          pitchScale: 1.45,
          volume: 0.9
        });
        this.ash.emitBurst(cx, cy, 6, 'ember');
      });
      if (orbSpawn) {
        const slot = this.crimsonOrbs.find((o) => !o.active);
        if (slot) {
          slot.active = true;
          slot.ownerId = orbSpawn.ownerId;
          slot.reflected = false;
          slot.x = orbSpawn.x;
          slot.y = orbSpawn.y;
          slot.vx = orbSpawn.vx;
          slot.vy = orbSpawn.vy;
          slot.damage = orbSpawn.damage;
          slot.lifeMs = 2600;
          slot.sprite.setPosition(Math.round(slot.x), Math.round(slot.y)).setVisible(true).clearTint();
        }
      }
    }

    this.stepCrimsonOrbs(dtSec, playerHurtbox);

    if (this.bossActor) {
      // Trigger arena lock when crossing into S07 arena
      if (
        this.bossActor.alive &&
        !this.bossActor.isEngaged() &&
        this.playerX >= 199 * this.level.tileSize &&
        this.playerY <= 40 * this.level.tileSize
      ) {
        this.engageBossArena();
      }

      const incoming = this.bossActor.update(
        dtSec,
        this.world,
        aiSnapshot,
        {
          onWhistleSafe: () => {
            this.playSilbonWhistleSafe(0.92);
          },
          onWhistleAmbushStart: (bx, by, ambushX) => {
            // 3 Simultaneous Accessibility Visual Cues + Inverted Whispered Whistle
            this.playSilbonWhistleSafe(0.12);
            this.setAshFreezeVfx(400);
            this.lamp.triggerDisruptionFlicker(500);
            this.emitWhistleDangerFlashVfx(ambushX, this.playerY - 18);
            this.ash.emitBurst(bx, by, 14, 'ash');
          },
          onWhistleAmbushReappear: (bx, by) => {
            this.ash.emitBurst(bx, by, 16, 'ash');
            gameServices.audio.playSfx('silbon_bones_rattle', { worldX: bx, worldY: by });
          },
          onWhistleAmbushCountered: (bx, by) => {
            this.ash.emitBurst(bx, by, 18, 'parry');
            this.hud.showBanner(
              'EMBOSCADA FRUSTRADA',
              'La penumbra ciega al Penitente.',
              'memory',
              1800
            );
          },
          onBoneCountStart: (bx, by) => {
            gameServices.audio.playSfx('silbon_bone_count_clack', { worldX: bx, worldY: by });
            this.hud.showBanner(
              'CONTEO DE HUESOS',
              gameServices.lore.miniBoss.boneCountCue,
              'sector',
              2100
            );
          },
          onBoneCountClack: (bx, by) => {
            gameServices.audio.playSfx('silbon_bone_count_clack', {
              worldX: bx,
              worldY: by,
              ignoreCooldown: true
            });
            this.ash.emitBurst(bx, by, 5, 'ash');
          },
          onBoneCountShockwave: (bx, by) => {
            this.emitGroundSlamDustVfx(bx, by);
            gameServices.audio.playSfx('silbon_bones_rattle', {
              worldX: bx,
              worldY: by,
              ignoreCooldown: true
            });
            this.lamp.setOn(false);
            gameServices.audio.setLampState(false);
            this.triggerCameraShake(4.0, 240);
          },
          onBoneShrapnel: (bx, by, dir) => {
            this.emitBoneShrapnelVfx(bx, by, dir);
            gameServices.audio.playSfx('silbon_bones_rattle', { worldX: bx, worldY: by });
          },
          onBoneSackSlam: (bx, by) => {
            this.emitGroundSlamDustVfx(bx, by);
            gameServices.audio.playSfx('silbon_bones_rattle', {
              worldX: bx,
              worldY: by,
              ignoreCooldown: true
            });
            this.triggerCameraShake(3.6, 180);
            this.triggerCameraPunch(0, 3.5);
          },
          onBoneRattle: (bx, by) => {
            gameServices.audio.playSfx('silbon_bones_rattle', { worldX: bx, worldY: by });
          },
          onEmberTrail: (bx, by) => {
            this.emitEmberTrailVfx(bx, by);
          },
          onSummonTureco: (sx, sy, dir) => {
            this.spawnTurecoHound(sx, sy, dir);
          },
          onPhase2Entered: () => {
            this.playSilbonWhistleSafe(0.18);
            this.hud.showBanner(
              gameServices.lore.miniBoss.phase2Title,
              gameServices.lore.miniBoss.phase2Cue,
              'death',
              2600
            );
            this.triggerCameraShake(3.2, 220);
          },
          onPhase3Entered: () => {
            gameServices.audio.playSfx('silbon_whip_crack', { ignoreCooldown: true });
            const audioExt = gameServices.audio as typeof gameServices.audio & {
              setBossMusicState: (s: string) => void;
            };
            audioExt.setBossMusicState('phase3');
            this.hud.showBanner(
              gameServices.lore.miniBoss.phase3Title,
              gameServices.lore.miniBoss.phase3Cue,
              'death',
              3000
            );
            this.triggerCameraShake(4.2, 280);
          }
        },
        this.lamp.isOn()
      );
      if (incoming) {
        this.resolveIncomingAttack(incoming, playerHurtbox, stepCtx, (staggerFrames) => {
          this.bossActor?.onParried(staggerFrames);
        });
      }
    }

    this.updateTurecoHounds(dtSec, playerHurtbox, stepCtx);

    // 7. Sector, acoustics, and interactable proximity
    this.updateSectorContext(false);
    this.updateAudioSpatialState();
    this.nearestInteractable = this.findNearestInteractable();
  }

  private stepPlayerPhysics(
    dtSec: number,
    input: InputSnapshot,
    jumpedThisTick: boolean,
    overlappingLadder: LadderRuntime | null,
    stepCtx: PlayerStepContext
  ): void {
    const state = this.playerFSM.getState();

    if (this.dropThroughFrames > 0) {
      this.dropThroughFrames -= 1;
    }

    // Climbing state: locked to ladder axis
    if (state === 'Climb') {
      const ladder = overlappingLadder ?? this.activeLadder;
      if (ladder) {
        this.activeLadder = ladder;
        this.playerX += (ladder.centerX - this.playerX) * Math.min(1, dtSec * 18);
        this.playerVx = 0;
        if (input.moveY === -1) {
          this.playerVy = -PHYSICS.LADDER_UP_SPEED_PX;
        } else if (input.moveY === 1) {
          this.playerVy = PHYSICS.LADDER_DOWN_SPEED_PX;
        } else {
          this.playerVy = 0;
        }
        // The service shafts span three decks. Keep ordinary ladder speeds elsewhere.
        if(ladder.id.startsWith('shaft_'))this.playerVy*=1.7;
        this.playerY += this.playerVy * dtSec;
        this.stepDistAccum += Math.abs(this.playerVy * dtSec);
        if (this.stepDistAccum >= 22) {
          this.stepDistAccum = 0;
          gameEvents.emit('player:footstep', {
            material: 'metal',
            x: this.playerX,
            y: this.playerY
          });
        }

        const topY = ladder.y;
        const bottomY = ladder.y + ladder.h;
        if (this.playerY <= topY + 2 && input.moveY === -1) {
          this.playerY = topY;
          this.playerVy = 0;
          this.playerGrounded = true;
          this.activeLadder = null;
          this.playerFSM.exitClimb(stepCtx);
        } else if (this.playerY >= bottomY) {
          this.playerY = bottomY;
          this.playerVy = 0;
          this.playerGrounded = true;
          this.activeLadder = null;
          this.playerFSM.exitClimb(stepCtx);
        } else {
          this.playerGrounded = false;
        }
      }
      return;
    }

    this.activeLadder = null;

    // Horizontal velocity by state
    const waterPenalty = this.groundMaterial === 'puddle' ? PHYSICS.PUDDLE_SPEED_MULTIPLIER : 1;
    let targetVx = 0;
    let accel: number = this.playerGrounded ? PHYSICS.GROUND_ACCEL_PX : PHYSICS.AIR_ACCEL_PX;

    if (state === 'DodgeRoll') {
      const f = this.playerFSM.getFramesInState();
      const speed = f <= COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES + COMBAT_CONSTANTS.DODGE_IFRAMES
        ? 198
        : 45;
      this.playerVx = this.playerFSM.getDodgeDirection() * speed;
    } else if (state === 'Run' || state === 'Jump' || state === 'Fall') {
      targetVx = input.moveX * PHYSICS.RUN_SPEED_PX * waterPenalty;
      accel =
        input.moveX === 0 && this.playerGrounded
          ? PHYSICS.GROUND_FRICTION_PX
          : this.playerGrounded
            ? PHYSICS.GROUND_ACCEL_PX
            : PHYSICS.AIR_ACCEL_PX;
      this.approachVx(targetVx, accel, dtSec);
    } else if (state === 'Crouch') {
      targetVx = input.moveX * PHYSICS.CROUCH_SPEED_PX * waterPenalty;
      this.approachVx(targetVx, PHYSICS.GROUND_FRICTION_PX, dtSec);
    } else if (state === 'Heal') {
      targetVx = input.moveX * PHYSICS.HEAL_WALK_SPEED_PX;
      this.approachVx(targetVx, PHYSICS.GROUND_FRICTION_PX, dtSec);
    } else if (state === 'Hurt') {
      this.approachVx(0, COMBAT_CONSTANTS.KNOCKBACK_DECAY_PX, dtSec);
    } else if (state === 'LightAttack' || state === 'HeavyAttack' || state === 'Riposte') {
      const f = this.playerFSM.getFramesInState();
      const lungeVx = f <= 4 ? this.playerFSM.getFacing() * 44 : 0;
      this.approachVx(lungeVx, PHYSICS.GROUND_FRICTION_PX, dtSec);
    } else {
      this.approachVx(0, PHYSICS.GROUND_FRICTION_PX, dtSec);
    }

    // Jump launch & variable jump gravity
    if (jumpedThisTick) {
      this.playerVy = PHYSICS.JUMP_VEL_PX;
      this.playerGrounded = false;
      this.jumpedIntentionally = true;
      this.rolledOffLedge = false;
    }

    let gravity: number = PHYSICS.GRAVITY_FALL_PX;
    if (this.playerVy < 0) {
      gravity = input.jumpHeld ? PHYSICS.GRAVITY_UP_PX : PHYSICS.GRAVITY_CUT_PX;
    }
    this.playerVy = Math.min(PHYSICS.MAX_FALL_SPEED_PX, this.playerVy + gravity * dtSec);

    const prevGrounded = this.playerGrounded;
    const prevX = this.playerX;
    const bodyH =
      state === 'Crouch' ? PHYSICS.PLAYER_CROUCH_HURTBOX_H : PHYSICS.PLAYER_HURTBOX_H;

    const moved = this.world.moveBody({
      x: this.playerX,
      y: this.playerY,
      vx: this.playerVx,
      vy: this.playerVy,
      w: PHYSICS.PLAYER_HURTBOX_W,
      h: bodyH,
      dtSec,
      ignoreOneWay: this.dropThroughFrames > 0,
      triggerFragilePlanks: true
    });

    this.playerX = moved.x;
    this.playerY = moved.y;
    this.playerVx = moved.vx;
    this.playerVy = moved.vy;
    this.playerGrounded = moved.grounded;
    this.groundMaterial = moved.groundMaterial;

    if (this.playerGrounded) {
      this.jumpedIntentionally = false;
      this.rolledOffLedge = false;
      if (!prevGrounded) {
        gameServices.audio.playSfx('land_heavy', {
          worldX: this.playerX,
          worldY: this.playerY,
          volume: 0.7
        });
        this.ash.emitBurst(this.playerX, this.playerY - 2, 4, 'ash');
        if (this.groundMaterial === 'puddle') {
          this.waterRenderer.spawnSplash(this.playerX, this.playerY, 0.7);
        }
      }

      // Record safe ground for anti-softlock Ash Mark placement
      if (moved.standingOnFragilePlankId === null && this.groundMaterial !== 'puddle') {
        this.safeGroundX = this.playerX;
        this.safeGroundY = this.playerY;
        if (this.currentSector) {
          this.safeGroundSectorId = this.currentSector.id;
        }
      }

      // Footsteps
      this.stepDistAccum += Math.abs(this.playerX - prevX);
      if (this.stepDistAccum >= 22) {
        this.stepDistAccum = 0;
        gameEvents.emit('player:footstep', {
          material: this.groundMaterial,
          x: this.playerX,
          y: this.playerY
        });
      }
    } else if (prevGrounded && state === 'DodgeRoll') {
      this.rolledOffLedge = true;
    }

    // Deep lethal water check (El Canal Hondo & S05 Sluice)
    const deepWater = this.world.isPointInDeepWater(this.playerX, this.playerY - 4);
    if (deepWater && deepWater.lethal) {
      this.waterRenderer.spawnSplash(this.playerX, deepWater.y, 1.5);
      this.lamp.extinguishFromWater();
      gameServices.audio.setLampState(false);
      this.triggerPlayerDeath(true);
    }
  }

  private approachVx(targetVx: number, rate: number, dtSec: number): void {
    const diff = targetVx - this.playerVx;
    const step = rate * dtSec;
    if (Math.abs(diff) <= step) {
      this.playerVx = targetVx;
    } else {
      this.playerVx += Math.sign(diff) * step;
    }
  }

  private resolvePlayerActiveAttack(
    move: NonNullable<ReturnType<PlayerFSM['getActiveAttackMove']>>,
    _stepCtx: PlayerStepContext
  ): void {
    const playerOrigin: Vec2 = { x: this.playerX, y: this.playerY - 14 };
    const facing = this.playerFSM.getFacing();
    const swingId = this.playerFSM.getSwingId();
    const maxCharged = this.playerFSM.isMaxChargeAttack();

    // 1. Hollowed enemies
    for (const enemy of this.hollowedActors) {
      if (!enemy.alive) continue;
      const target = enemy.toCombatTarget();
      const result = this.combat.resolvePlayerAttackOnEnemy({
        weaponId: this.equippedWeaponId,
        move,
        swingId,
        maxCharged,
        playerOrigin,
        playerFacing: facing,
        enemy: target
      });
      if (result.hit) {
        this.caneOnHit();
        enemy.applyHitResult(target.hp, target.poise, result.knockbackVx, result.killed);
        this.hitstop.trigger(
          result.critical || move.id === 'heavy'
            ? COMBAT_CONSTANTS.HEAVY_HITSTOP_FRAMES
            : COMBAT_CONSTANTS.LIGHT_HITSTOP_FRAMES
        );
        this.ash.emitBurst(enemy.x, enemy.y - 16, result.critical ? 16 : 8, result.critical ? 'parry' : 'hit');
        this.triggerCameraShake(result.critical ? 4 : move.id === 'heavy' ? 3 : 1.5, result.critical ? 200 : 100);
        if (result.killed) {
          this.embers += enemy.spec.embersReward;
          if(isGuardian(enemy.id)) {
            gameServices.activeSave.player.embers=this.embers;
            gameServices.activeSave=gameServices.saveManager.markBossDefeated(gameServices.activeSave,enemy.id);
            this.restoreRelics();
            this.hud.showBanner(enemy.spec.name,enemy.id==='mini_remachador'?
              'Pulso de hierro · Recuperación de resistencia +20 %':'Eco del valle · Mayor halo de luz','ember',2600);
          }
          this.ash.emitBurst(enemy.x, enemy.y - 16, 14, 'ash');
          gameServices.audio.playSfx('hollowed_death', { worldX: enemy.x, worldY: enemy.y });
        }
      }
    }

    // 1b. La Maraña (Melee Arácnido)
    for (const marana of this.maranaActors) {
      if (!marana.alive) continue;
      const target = marana.toCombatTarget();
      const result = this.combat.resolvePlayerAttackOnEnemy({
        weaponId: this.equippedWeaponId,
        move,
        swingId,
        maxCharged,
        playerOrigin,
        playerFacing: facing,
        enemy: target
      });
      if (result.hit) {
        this.caneOnHit();
        marana.applyHitResult(target.hp, target.poise, result.knockbackVx, result.killed);
        this.hitstop.trigger(3);
        this.ash.emitBurst(marana.x, marana.y - 12, 10, 'hit');
        this.triggerCameraShake(2.2, 110);
        if (result.killed) {
          this.embers += 25;
          this.ash.emitBurst(marana.x, marana.y - 12, 14, 'ash');
          gameServices.audio.playSfx('hollowed_death', { worldX: marana.x, worldY: marana.y });
        }
      }
    }

    // 1c. Ánima de Brasa (Rango / Mage Élite)
    for (const anima of this.animaActors) {
      if (!anima.alive) continue;
      const target = anima.toCombatTarget();
      const result = this.combat.resolvePlayerAttackOnEnemy({
        weaponId: this.equippedWeaponId,
        move,
        swingId,
        maxCharged,
        playerOrigin,
        playerFacing: facing,
        enemy: target
      });
      if (result.hit) {
        this.caneOnHit();
        anima.applyHitResult(target.hp, target.poise, result.knockbackVx, result.killed);
        this.hitstop.trigger(3);
        this.ash.emitBurst(anima.x, anima.y, 12, 'ember');
        this.triggerCameraShake(2.5, 120);
        if (result.killed) {
          this.embers += 45;
          this.ash.emitBurst(anima.x, anima.y, 18, 'ember');
          gameServices.audio.playSfx('hollowed_death', { worldX: anima.x, worldY: anima.y });
        }
      }
    }

    // 2. River fauna (Caimans)
    for (const caiman of this.caimanActors) {
      if (!caiman.alive) continue;
      const target = caiman.toCombatTarget();
      const result = this.combat.resolvePlayerAttackOnEnemy({
        weaponId: this.equippedWeaponId,
        move,
        swingId,
        maxCharged,
        playerOrigin,
        playerFacing: facing,
        enemy: target
      });
      if (result.hit) {
        this.caneOnHit();
        caiman.applyHitResult(target.hp, target.poise, result.killed);
        this.ash.emitBurst(caiman.x, caiman.y, 10, 'hit');
        this.triggerCameraShake(2, 110);
        if (result.killed) {
          this.embers += caiman.spec.embersReward;
        }
      }
    }

    // 3. Mini-Boss (El Maquinista)
    if (this.bossActor && this.bossActor.alive && this.bossActor.isEngaged()) {
      const target = this.bossActor.toCombatTarget();
      const result = this.combat.resolvePlayerAttackOnEnemy({
        weaponId: this.equippedWeaponId,
        move,
        swingId,
        maxCharged,
        playerOrigin,
        playerFacing: facing,
        enemy: target
      });
      if (result.hit) {
        this.caneOnHit();
        this.bossActor.applyHitResult(
          target.hp,
          target.poise,
          result.knockbackVx,
          result.killed,
          move.id === 'heavy'
        );
        this.ash.emitBurst(
          this.bossActor.x,
          this.bossActor.y - 26,
          result.critical ? 20 : 10,
          result.critical ? 'parry' : 'hit'
        );
        this.triggerCameraShake(result.critical ? 4 : 2.5, result.critical ? 220 : 120);
        if (result.killed) {
          this.onBossDefeated();
        }
      }
    }

    // 4. Breakable barricade & breakable secret wall
    const hitbox = this.combat.computeAttackHitbox(playerOrigin, facing, move.reachPx + 6, 28);
    for (const wall of this.breakables) {
      if (wall.broken) continue;
      const targetKey = `wall_${wall.id}_${swingId}`;
      if (this.combat.rectsOverlap(hitbox, wall.rect) && !wall.sprite.getData(targetKey)) {
        wall.sprite.setData(targetKey, true);
        wall.hitsRemaining -= 1;
        this.triggerCameraShake(2, 90);
        this.ash.emitBurst(wall.rect.x + wall.rect.w * 0.5, wall.rect.y + wall.rect.h * 0.5, 10, 'ash');
        gameServices.audio.playSfx('hit_metal', {
          worldX: wall.rect.x,
          worldY: wall.rect.y
        });
        if (wall.hitsRemaining <= 0) {
          wall.broken = true;
          this.world.setSolidActive(wall.id, false);
          wall.sprite.setVisible(false);
          if (wall.isSecret) {
            this.lamp.markSecretRevealed(wall.id);
            gameServices.activeSave = gameServices.saveManager.markSecretDiscovered(
              gameServices.activeSave,
              wall.id
            );
            gameEvents.emit('world:secretRevealed', { secretId: wall.id });
            this.hud.showBanner('SECRETO REVELADO', gameServices.lore.uiStrings.secretRevealed, 'memory', 2400);
          }
        }
      }
    }
  }

  private resolveIncomingAttack(
    attack: IncomingEnemyAttack,
    playerHurtbox: Rect,
    stepCtx: PlayerStepContext,
    onEnemyParried?: (staggerFrames: number) => void
  ): void {
    // Protect lit Barril de Brasa sanctuary: enemies will not damage player resting within 44px of a lit barrel
    for (const b of this.barrels) {
      if (b.lit && Math.abs(this.playerX - b.x) <= 44 && Math.abs(this.playerY - b.y) <= 32) {
        return;
      }
    }

    // Prevent unavoidable off-screen damage (enemy origin outside camera viewport + 24px margin)
    const cam = this.cameras.main;
    if (
      attack.originX < cam.scrollX - 24 ||
      attack.originX > cam.scrollX + cam.width + 24
    ) {
      return;
    }

    const res = this.combat.resolveEnemyAttackOnPlayer({
      attack,
      playerHurtbox,
      playerHp: this.playerHp,
      playerFSM: this.playerFSM,
      playerStepCtx: stepCtx,
      stamina: this.stamina,
      onEnemyParried
    });

    if (res.outcome === 'missed' || res.outcome === 'dodged') {
      return;
    }

    if (res.outcome === 'parried') {
      const clashX = Math.round((this.playerX + attack.originX) * 0.5);
      const clashY = Math.round(this.playerY - 18);
      this.parryFlashSprite.setPosition(clashX, clashY).setVisible(true).play(ANIM_KEYS.PARRY_FLASH);
      this.lighting.triggerParryFlash(clashX, clashY);
      this.emitParryShockwaveVfx(clashX, clashY);
      this.triggerCameraPunch(-this.playerFSM.getFacing() * 4, -1.5);
      this.triggerCameraShake(2.8, 160);
      return;
    }

    // Hit or parry graze
    this.playerHp = Math.max(0, this.playerHp - res.damageTaken);
    this.playerVx = res.knockbackVx;
    this.playerHurtFlashMs = 180;
    this.triggerCameraShake(3.0, 150);
    this.ash.emitBurst(this.playerX, this.playerY - 14, 10, 'hit');

    if (res.damageTaken >= 26) {
      this.lamp.triggerDisruptionFlicker(LAMP_CONSTANTS.DISRUPTION_FLICKER_MS);
    }

    if (this.playerHp <= 0) {
      this.triggerPlayerDeath(false);
    }
  }

  private triggerPlayerDeath(isDrown: boolean): void {
    if (this.isDying) return;
    this.caneHits=0;
    this.activeLadder=null;
    this.isDying = true;
    this.playerHp = 0;
    this.deathRespawnTimerMs = 2400;
    this.nearestInteractable = null;
    gameServices.input.setTouchControlsVisible(false);
    this.hitstop.trigger(8, 'death');

    // Persist Ash Mark at last safe solid ground (anti-softlock)
    gameServices.activeSave.player.embers = this.embers;
    gameServices.activeSave = gameServices.saveManager.recordPlayerDeath(
      gameServices.activeSave,
      this.safeGroundX,
      this.safeGroundY,
      this.safeGroundSectorId,
      this.level.levelId
    );
    this.embers = 0;

    gameEvents.emit('player:died', {
      x: this.playerX,
      y: this.playerY,
      safeX: this.safeGroundX,
      safeY: this.safeGroundY,
      sectorId: this.safeGroundSectorId
    });

    const deathStrings = gameServices.lore.uiStrings.death;
    const engraved = gameServices.activeSave.player.engravedName;
    const subtitle = isDrown
      ? deathStrings.variants.drown
      : gameServices.activeSave.deathCount <= 1
        ? deathStrings.variants.first
        : deathStrings.variants.repeat;

    this.hud.showBanner(
      formatDiegeticText(deathStrings.title, engraved),
      formatDiegeticText(subtitle, engraved),
      'death',
      2300
    );

    if (this.bossGateLocked) {
      this.setBossArenaGateLocked(false);
      this.bossActor?.resetEncounter();
    }
  }

  private completeRespawnAfterDeath(): void {
    this.isDying = false;
    this.playerHp = this.playerMaxHp;
    this.thermosCharges = this.thermosMaxCharges;
    this.stamina.resetFull();
    this.lamp.clearDisruption();
    gameServices.input.setTouchControlsVisible(true);

    this.respawnStandardWorldEntities();
    this.spawnPlayerFromSave();
    this.camScrollX=Phaser.Math.Clamp(this.playerX-this.scale.width/2,0,this.world.worldWidthPx-this.scale.width);
    this.camScrollY=Phaser.Math.Clamp(this.playerY-this.scale.height*.6,0,this.world.worldHeightPx-this.scale.height);
    this.syncAshMarkVisual();

    if (gameServices.activeSave.deathCount === 1) {
      this.hud.showBanner(
        'MARCA DE CENIZA',
        'Tu ceniza aguarda donde caíste. Recupérala para recobrar tus Brasas.',
        'memory',
        2600
      );
    }

    const dummyCtx: PlayerStepContext = {
      input: gameServices.input.sample(0, true, false, false),
      buffer: gameServices.input.getBuffer(),
      stamina: this.stamina,
      weapon: this.combat.getWeaponFrameData(this.equippedWeaponId),
      isGrounded: true,
      onLadder: false,
      canRiposte: false,
      thermosCharges: this.thermosCharges,
      hp: this.playerHp,
      maxHp: this.playerMaxHp,
      lampOn: this.lamp.isOn(),
      dtMs: TIMESTEP.FIXED_DT_MS
    };
    this.playerFSM.respawnAtBarrel(dummyCtx);
    this.updateSectorContext(true);
    this.cameras.main.fadeIn(320, 8, 10, 13);
  }

  private tryInteract(stepCtx: PlayerStepContext): void {
    const candidate = this.nearestInteractable;
    if (!candidate) return;

    if (candidate.kind === 'surfaceExit') {
      gameServices.audio.playSfx('shortcut_unlock');
      this.cameras.main.fadeOut(450, 8, 10, 13);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENE_KEYS.SURFACE_ENDING);
      });
      return;
    }

    if (candidate.kind === 'controlSwitch' && !this.controlPuzzleSolved) {
      const sw = this.controlSwitches.find((s) => s.id === candidate.id);
      if (!sw) return;
      const expectedOrder = this.controlPuzzleStep + 1;
      if (sw.order === expectedOrder) {
        this.controlPuzzleStep += 1;
        gameServices.audio.playSfx('item_pickup', { worldX: sw.x, worldY: sw.y });
        this.ash.emitBurst(sw.x, sw.y - 12, 8, 'ember');
        if (this.controlPuzzleStep >= 3) {
          this.controlPuzzleSolved = true;
          this.embers += 35;
          gameServices.audio.playSfx('shortcut_unlock', { worldX: sw.x, worldY: sw.y });
          this.hud.showBanner(
            'ENERGÍA RESTAURADA',
            'El generador de emergencia activa el atajo de la estación.',
            'ember',
            2600
          );
          const sc = this.shortcuts.find((s) => s.def.id === 'shortcut_sluice_b2' && !s.activated);
          if (sc) this.activateShortcut(sc);
        } else {
          this.hud.showBanner(`INTERRUPTOR ${sw.label}`, 'Circuito acoplado.', 'sector', 1200);
        }
      } else {
        this.controlPuzzleStep = 0;
        gameServices.audio.playSfx('parry_whiff', { worldX: sw.x, worldY: sw.y });
        this.hud.showBanner(
          'SECUENCIA INCORRECTA',
          'Enciende la lámpara frente al tablero para leer la secuencia.',
          'sector',
          1800
        );
      }
      return;
    }

    if (candidate.kind === 'barrel') {
      const barrel = this.barrels.find((b) => b.def.id === candidate.id);
      if (!barrel) return;
      if (
        barrel.def.unlockRequiresBossDefeated &&
        !gameServices.activeSave.worldState.defeatedBosses.includes(barrel.def.unlockRequiresBossDefeated)
      ) {
        return;
      }

      const firstTime = !barrel.lit;
      barrel.lit = true;
      barrel.sprite.play(ANIM_KEYS.BARREL_LIT, true);

      this.playerHp = this.playerMaxHp;
      this.thermosCharges = this.thermosMaxCharges;
      this.stamina.resetFull();
      this.lamp.clearDisruption();
      this.playerFSM.enterRestAtBarrel(stepCtx);

      gameServices.activeSave.player.embers = this.embers;
      gameServices.activeSave = gameServices.saveManager.recordEmberBarrelRest(
        gameServices.activeSave,
        {
          levelId: this.level.levelId,
          roomId: barrel.def.sectorId,
          barrelId: barrel.def.id,
          spawnX: Math.round(barrel.x),
          spawnY: Math.round(barrel.y)
        }
      );

      this.respawnStandardWorldEntities();
      this.ash.emitBurst(barrel.x, barrel.y - 24, 18, 'ember');
      this.triggerCameraShake(1.6, 120);

      const engraved = gameServices.activeSave.player.engravedName;
      if (firstTime) {
        gameEvents.emit('world:barrelLit', {
          barrelId: barrel.def.id,
          sectorId: barrel.def.sectorId,
          firstTime: true
        });
        this.hud.showBanner(
          gameServices.lore.uiStrings.barrelFirstIgnite.title,
          formatDiegeticText(gameServices.lore.uiStrings.barrelFirstIgnite.subtitle, engraved),
          'ember',
          2800
        );
      } else {
        gameEvents.emit('world:barrelRest', {
          barrelId: barrel.def.id,
          sectorId: barrel.def.sectorId
        });
        const variants = gameServices.lore.uiStrings.barrelRest.variants;
        const line = variants[Math.floor(Math.random() * variants.length)] ?? variants[0] ?? '';
        this.hud.showBanner(
          gameServices.lore.uiStrings.barrelRest.title,
          formatDiegeticText(line, engraved),
          'ember',
          1800
        );
        this.openPauseMenu(true);
      }
      this.hud.showSavePulse();
      return;
    }

    if (candidate.kind === 'shortcut') {
      const sc = this.shortcuts.find((s) => s.def.id === candidate.id);
      if (!sc || sc.activated) return;
      this.activateShortcut(sc);
      return;
    }

    if (candidate.kind === 'pickup') {
      const pickup = this.pickups.find((p) => p.def.id === candidate.id);
      if (!pickup || pickup.collected) return;
      this.collectPickup(pickup);
      return;
    }

    if (candidate.kind === 'ashMark') {
      const res = gameServices.saveManager.recoverAshMark(gameServices.activeSave);
      gameServices.activeSave = res.save;
      this.embers = res.save.player.embers;
      this.syncAshMarkVisual();
      this.ash.emitBurst(this.playerX, this.playerY - 14, 14, 'ember');
      gameEvents.emit('world:ashMarkRecovered', { embersRecovered: res.recoveredEmbers });
      this.hud.showBanner(
        gameServices.lore.uiStrings.ashMarkRecovered.title,
        formatDiegeticText(
          gameServices.lore.uiStrings.ashMarkRecovered.subtitle,
          gameServices.activeSave.player.engravedName
        ),
        'memory',
        2400
      );
      return;
    }

    if (candidate.kind === 'loreNote') {
      const note = gameServices.lore.miniBoss.preEncounterNote;
      this.hud.showBanner(note.title, note.text.slice(0, 86) + '...', 'sector', 3600);
    }
  }

  private activateShortcut(sc: ShortcutRuntime): void {
    sc.activated = true;
    sc.sprite.setTexture(TEXTURE_KEYS.PROP_SHORTCUT_UNLOCKED);

    if (sc.def.unlocksLadderId) {
      this.world.unlockLadder(sc.def.unlocksLadderId);
      const ladVis = this.ladderVisuals.find((l) => l.id === sc.def.unlocksLadderId);
      if (ladVis) {
        ladVis.sprite.setSize(this.level.tileSize, ladVis.fullH).setAlpha(1);
      }
    }

    if (sc.def.opensGateId) {
      this.world.setSolidActive(sc.def.opensGateId, false);
      if (this.hydraulicGateSprite) {
        this.hydraulicGateSprite.setVisible(false);
      }
    }

    gameServices.activeSave = gameServices.saveManager.unlockShortcut(
      gameServices.activeSave,
      sc.def.id
    );
    this.refreshSeals();
    gameEvents.emit('world:shortcutUnlocked', {
      shortcutId: sc.def.id,
      unlocksLadderId: sc.def.unlocksLadderId
    });
    this.triggerCameraShake(2.4, 220);
    this.hud.showBanner(
      sc.def.id === 'shortcut_sluice_b2' ? gameServices.lore.uiStrings.gateB2Unlocked.title : 'ATAJO '+sc.def.label,
      sc.def.id === 'shortcut_sluice_b2' ? gameServices.lore.uiStrings.gateB2Unlocked.subtitle : 'Escalera desbloqueada en ambos sentidos',
      'ember',
      3000
    );
  }

  private collectPickup(pickup: PickupRuntime): void {
    if(pickup.collected || !canTake(gameServices.activeSave,pickup.def.id,this.lamp.isOn()))return;
    pickup.collected = true;
    pickup.sprite.setVisible(false);

    const names: string[] = [];
    for (const itemId of pickup.def.itemIds) {
      names.push(
        formatDiegeticText(
          gameServices.getItemName(itemId),
          gameServices.activeSave.player.engravedName
        )
      );

      this.embers+=gameServices.items.get(itemId)?.emberValue ?? 0;
      if(itemId===CANE && !gameServices.activeSave.inventory.weapons.some(w=>w.itemId===CANE))
        gameServices.activeSave.inventory.weapons.push({itemId:CANE,upgradeLevel:0,acquiredAt:new Date().toISOString(),inspected:true});
      if (itemId === 'item_oil_lamp') {
        this.lamp.setOn(true);
        gameServices.activeSave.player.lampOn = true;
        gameEvents.emit('player:lampToggled', { on: true, x: this.playerX, y: this.playerY - 14 });
      } else if (itemId === 'item_ember_thermos') {
        this.thermosCharges = this.thermosMaxCharges;
      } else if (gameServices.isWeaponId(itemId)) {
        this.equippedWeaponId = itemId;
        gameServices.activeSave.player.equippedWeaponId = itemId;
      } else if (itemId === 'relic_transit_token') {
        this.stamina.setRegenMultiplier(gameServices.activeSave.worldState.defeatedBosses.includes("mini_remachador")?1.32:1.12);
      }
    }

    if (!gameServices.activeSave.worldState.collectedWorldItems.includes(pickup.def.id)) {
      gameServices.activeSave.worldState.collectedWorldItems.push(pickup.def.id);
    }
    gameServices.activeSave.player.embers=this.embers;
    gameServices.saveManager.save(gameServices.activeSave);
    this.hud.showSavePulse();
    gameEvents.emit('world:itemPickedUp', {
      pickupId: pickup.def.id,
      itemIds: pickup.def.itemIds
    });

    const firstId = pickup.def.itemIds[0] ?? '';
    const subtitle =
      firstId === 'item_oil_lamp'
        ? gameServices.lore.introSequence.firstToolsWhispers.lamp
        : firstId === 'weapon_forged_rebar'
          ? 'El Apagón selló el subsuelo. Solo hierro y brasa abren paso.'
          : gameServices.items.get(firstId)?.effect.slice(0, 74) ?? '';

    this.hud.showBanner(names.join(' · '), subtitle, 'memory', 2400);
  }

  private engageBossArena(): void {
    if (!this.bossActor) return;
    this.bossActor.activate();
    this.setBossArenaGateLocked(true);
    gameServices.audio.playSfx('silbon_whistle_far', { ignoreCooldown: true });
    this.hud.showBanner(
      this.bossActor.name,
      formatDiegeticText(
        gameServices.lore.miniBoss.ambientIntroLine,
        gameServices.activeSave.player.engravedName
      ),
      'sector',
      3000
    );
  }

  private setBossArenaGateLocked(locked: boolean): void {
    this.bossGateLocked = locked;
    this.world.setSolidActive('boss_arena_temp_gate', locked);
    if (this.bossGateSprite) {
      this.bossGateSprite.setVisible(locked);
    }
  }

  private onBossDefeated(): void {
    if (!this.bossActor) return;
    this.embers += this.bossActor.spec.embersReward;
    this.setBossArenaGateLocked(false);

    gameServices.activeSave.player.embers = this.embers;
    gameServices.activeSave = gameServices.saveManager.markBossDefeated(
      gameServices.activeSave,
      this.bossActor.id
    );

    this.surfaceReady=true;
    this.world.unlockLadder('surface_rail');
    const ladder=this.ladderVisuals.find(l=>l.id==='surface_rail');
    if(ladder)ladder.sprite.setSize(16,ladder.fullH).setAlpha(1);
    const defeat = gameServices.lore.miniBoss.defeatBanner;
    this.hud.showBanner(
      defeat.title,
      formatDiegeticText(defeat.subtitle, gameServices.activeSave.player.engravedName),
      'memory',
      3200
    );
    this.hud.showBanner(
      'ACCESO A LA SUPERFICIE ABIERTO',
      'Sube la escalera del este y sigue los peldaños hasta la luz.',
      'ember',
      3000
    );
    this.triggerCameraShake(4.0, 260);
    this.ash.emitBurst(this.bossActor.x, this.bossActor.y - 32, 26, 'ember');
  }

  private openPlaytestSurvey(): void {
    const isMobile =
      typeof navigator !== 'undefined' &&
      /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const weaponInfo = gameServices.lore.starterWeapons.find(
      (w) => w.id === this.equippedWeaponId
    );
    gameServices.input.setTouchControlsVisible(false);
    gameServices.input.setKeyboardEnabled(false);

    this.playtestSurvey.open(
      {
        engravedName: gameServices.activeSave.player.engravedName,
        weaponName: weaponInfo?.name ?? gameServices.getItemName(this.equippedWeaponId),
        deathCount: gameServices.activeSave.deathCount,
        deviceType: isMobile ? 'Móvil' : 'PC'
      },
      () => {
        gameServices.input.setKeyboardEnabled(true);
        gameServices.input.setTouchControlsVisible(true);
      }
    );
  }

  private restoreRelics(): void {
    const save=gameServices.activeSave;
    const hasToken=this.level.pickups.some(p=>p.itemIds.includes('relic_transit_token') && save.worldState.collectedWorldItems.includes(p.id));
    this.stamina.setRegenMultiplier(1+(hasToken?.12:0)+(save.worldState.defeatedBosses.includes('mini_remachador')?.2:0));
  }

  private caneOnHit(): void {
    if(this.equippedWeaponId!==CANE)return;
    if(this.time.now-this.caneLastHit>3600)this.caneHits=0;
    this.caneLastHit=this.time.now;
    if(++this.caneHits<3)return;
    this.caneHits=0;
    this.playerHp=Math.min(this.playerMaxHp,this.playerHp+5);
    this.ash.emitBurst(this.playerX,this.playerY-12,8,'ember');
  }

  private refreshSeals():void {
    const g=this.gateArt.clear();
    const seal=(id:string,x:number,y:number,w:number,h:number,open:boolean)=>{
      if(!this.world.solids.some(s=>s.id===id))
        this.world.addDynamicSolid({id,x,y,w,h,material:'metal',active:!open});
      else this.world.setSolidActive(id,!open);
      if(open)return;
      g.fillStyle(0x3f3445).fillRect(x,y,w,h);
      if(h>w) {
        for(let a=y;a<y+h;a+=8)g.fillStyle(0xa383af,.65).fillRect(x+2,a,w-4,2);
      } else {
        for(let a=x;a<x+w;a+=8)g.fillStyle(0xd46347).fillRect(a,y,4,5);
      }
    };
    const t=this.level.tileSize;
    for(const l of this.world.ladders.filter(l=>l.id.startsWith('shaft_')))
      seal('seal_'+l.id,l.x-t,l.y,3*t,t,l.unlocked);
    seal('chapel_wall',195*t,68*t,t,45*t,gameServices.activeSave.worldState.discoveredSecrets.includes('secret_chapel'));
  }

  private updateRitual():void {
    const save=gameServices.activeSave;
    for(const p of this.pickups) {
      if(!p.def.id.startsWith('loot_') || p.collected)continue;
      p.sprite.setVisible(p.def.id!=='loot_cane' && canTake(save,p.def.id,this.lamp.isOn()));
    }
    if(!this.heardTrain && !this.lamp.isOn() && Math.abs(this.playerX-71*16)<44 &&
       Math.abs(this.playerY-46*16)<8 && this.playerFSM.getState()==='Crouch') {
      this.heardTrain=true;
      gameServices.audio.playSfx('shortcut_unlock');
      this.hud.showBanner('U-042 · ÚLTIMO SERVICIO','La radio del taller responde desde un tren vacío.','memory',2400);
    }
  }

  private renderRitual():void {
    const g=this.ritualArt.clear();
    const state=this.playerFSM.getState();
    const dir=this.playerFSM.getFacing();
    if(this.equippedWeaponId===CANE && !this.isDying && !['Climb','Heal','DodgeRoll','RestAtBarrel'].includes(state))
      drawCane(g,Math.round(this.playerX)+dir*7,Math.round(this.playerY)-10,dir,this.time.now,state==='LightAttack'||state==='HeavyAttack');
    const save=gameServices.activeSave;
    if(canTake(save,'loot_cane',this.lamp.isOn())&&!save.worldState.collectedWorldItems.includes('loot_cane'))
      drawCane(g,3496,1586,1,this.time.now,false);
  }

  private updateSecretRevelations(dtMs: number): void {
    const origin: Vec2 = { x: this.playerX, y: this.playerY - 14 };
    const facing = this.playerFSM.getFacing();

    for (const secret of this.secretDefs) {
      if(secret.type==='breakable_secret_wall')continue;
      if(secret.id==='secret_chapel' && !hasOfferings(gameServices.activeSave))continue;
      if (this.lamp.isSecretRevealed(secret.id)) {
        continue;
      }
      const center: Vec2 = {
        x: (secret.x + secret.w * 0.5) * this.level.tileSize,
        y: (secret.y + secret.h * 0.5) * this.level.tileSize
      };
      const revealedNow = this.lamp.updateSecretExposure(
        secret.id,
        origin,
        facing,
        center,
        dtMs,
        secret.revealRadiusPx
      );
      if (revealedNow) {
        if (secret.id === 'secret_s05_north_niche') {
          this.world.revealSecretBeams();
          for (const beam of this.secretBeamVisuals) {
            beam.sprite.setAlpha(0.95);
          }
          gameServices.activeSave = gameServices.saveManager.markSecretDiscovered(
            gameServices.activeSave,
            secret.id
          );
          gameEvents.emit('world:secretRevealed', { secretId: secret.id });
          this.hud.showBanner(
            'PASO OCULTO',
            gameServices.lore.uiStrings.secretRevealed,
            'memory',
            2200
          );
        } else {
          gameServices.activeSave=gameServices.saveManager.markSecretDiscovered(gameServices.activeSave,secret.id);
          if(secret.id==='secret_chapel')this.refreshSeals();
          this.hud.showBanner(secret.id==='secret_chapel'?'CAPILLA AHOGADA':'RASTRO DE LUZ',
            secret.id==='secret_chapel'?'El muro cede. Apaga la lámpara ante el altar.':'La luz descubre un objeto oculto.','memory',1600);
          gameEvents.emit('world:secretRevealed', { secretId: secret.id });
        }
      }
    }
  }

  private updateVisualFrame(dtSec: number): void {
    const vw = this.scale.width;
    const vh = this.scale.height;

    // 1. Player sprite & animations
    this.syncPlayerSprite();

    // 2. Fragile plank tells & collapse vibration (zero allocations)
    this.originReusable.x = this.playerX;
    this.originReusable.y = this.playerY - 14;
    const facing = this.playerFSM.getFacing();
    for (let i = 0; i < this.fragilePlankVisuals.length; i += 1) {
      const vis = this.fragilePlankVisuals[i]!;
      const plat = this.world.oneWayPlatforms.find((p) => p.id === vis.platformId);
      if (!plat) continue;
      if (plat.broken) {
        vis.sprite.setVisible(false);
        continue;
      }
      vis.sprite.setVisible(true);
      this.plankCenterReusable.x = vis.baseX + vis.w * 0.5;
      this.plankCenterReusable.y = vis.baseY;
      const lit = this.lamp.canSeeFragilePlank(
        this.originReusable,
        facing,
        this.plankCenterReusable
      );
      vis.sprite.setTexture(
        lit ? TEXTURE_KEYS.PLATFORM_WOOD_FRAGILE_LIT : TEXTURE_KEYS.PLATFORM_WOOD_FRAGILE
      );
      const jitterX = plat.steppedOn ? Math.round((Math.random() - 0.5) * 2) : 0;
      vis.sprite.setPosition(vis.baseX + jitterX, vis.baseY);
    }

    // 3. Smooth pixel-snapped camera: deadzone, 12% horizontal lookahead, fall preview, boss bounds & reduced motion
    const isClimbing = this.playerFSM.getState() === 'Climb';
    const desiredLookAhead = isClimbing ? 0 : facing * Math.round(vw * CAMERA_CONSTANTS.LOOKAHEAD_RATIO);
    this.camLookAheadX +=
      (desiredLookAhead - this.camLookAheadX) * Math.min(1, dtSec * CAMERA_CONSTANTS.LOOKAHEAD_LERP_RATE);

    const desiredFallPreview =
      !this.playerGrounded && this.playerVy > CAMERA_CONSTANTS.FALL_PREVIEW_VY_PX
        ? CAMERA_CONSTANTS.FALL_PREVIEW_OFFSET_PX
        : 0;
    this.camFallOffsetY += (desiredFallPreview - this.camFallOffsetY) * Math.min(1, dtSec * 4.5);

    const minCamX =
      this.bossActor && this.bossActor.isEngaged() ? 194 * this.level.tileSize : 0;
    const maxCamX =
      this.bossActor && this.bossActor.isEngaged()
        ? Math.max(minCamX, 240 * this.level.tileSize - vw)
        : Math.max(0, this.world.worldWidthPx - vw);

    const rawTargetX = Math.max(
      minCamX,
      Math.min(maxCamX, this.playerX + this.camLookAheadX - vw * 0.5)
    );
    const rawTargetY = Math.max(
      0,
      Math.min(this.world.worldHeightPx - vh, this.playerY + this.camFallOffsetY - vh * 0.6)
    );

    // Deadzone prevents micro-jitter when turning or stepping on ladders
    const dxCam = rawTargetX - this.camScrollX;
    const dyCam = rawTargetY - this.camScrollY;
    const followRate = Math.min(1, dtSec * CAMERA_CONSTANTS.FOLLOW_RATE);
    if (Math.abs(dxCam) > CAMERA_CONSTANTS.DEADZONE_X_PX || !isClimbing) {
      this.camScrollX += dxCam * followRate;
    }
    if (Math.abs(dyCam) > CAMERA_CONSTANTS.DEADZONE_Y_PX || desiredFallPreview > 0) {
      this.camScrollY += dyCam * followRate;
    }

    const motionScale = this.reducedMotion ? CAMERA_CONSTANTS.REDUCED_MOTION_SHAKE_SCALE : 1;

    if (Math.abs(this.punchX) > 0.05 || Math.abs(this.punchY) > 0.05) {
      const punchDecay = Math.exp(-dtSec * 22);
      this.punchX *= punchDecay;
      this.punchY *= punchDecay;
    } else {
      this.punchX = 0;
      this.punchY = 0;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeDurationMs > 0) {
      this.shakeElapsedMs += dtSec * 1000;
      const t = Math.min(1, this.shakeElapsedMs / this.shakeDurationMs);
      const decay = (1 - t) * (1 - t);
      shakeX = Math.round((Math.random() * 2 - 1) * this.shakeAmp * decay * motionScale);
      shakeY = Math.round((Math.random() * 2 - 1) * this.shakeAmp * decay * motionScale);
      if (t >= 1) {
        this.shakeDurationMs = 0;
      }
    }

    const scrollX = Math.round(this.camScrollX + this.punchX * motionScale + shakeX);
    const scrollY = Math.round(this.camScrollY + this.punchY * motionScale + shakeY);
    this.cameras.main.setScroll(scrollX, scrollY);

    // 4. Parallax
    const targetOpenSky = this.currentSector?.openSkyParallax ? 1 : 0;
    this.openSkyRatio += (targetOpenSky - this.openSkyRatio) * Math.min(1, dtSec * 3.5);
    this.parallax.setOpenSkyVisibility(targetOpenSky ? 1.0 : 0.34);
    this.parallax.update(scrollX, scrollY, dtSec);
    this.vista.update(this.currentSector,scrollX,scrollY,dtSec);

    // 5. Populate reusable frame pools (zero per-frame heap allocations)
    this.activeLights.length = 0;
    this.secretTargets.length = 0;
    this.waterReflections.length = 0;
    this.caimanPositions.length = 0;
    this.litBarrelPositions.length = 0;

    let lightIdx = 0;
    let reflIdx = 0;
    let secIdx = 0;
    let caimanIdx = 0;
    let barrelPosIdx = 0;

    if (this.lamp.isOn() && reflIdx < this.reflectionPool.length) {
      const r = this.reflectionPool[reflIdx++]!;
      r.x = this.playerX;
      r.y = this.playerY - 16;
      r.widthPx = 30;
      r.colorInt = PALETTE_INT.LAMP_AMBER;
      r.intensity = 0.95;
      this.waterReflections.push(r);
    }

    for (let i = 0; i < this.barrels.length; i += 1) {
      const b = this.barrels[i]!;
      if (!b.lit) continue;
      if (barrelPosIdx < this.barrelPosPool.length) {
        const bp = this.barrelPosPool[barrelPosIdx++]!;
        bp.x = b.x;
        bp.y = b.y;
        this.litBarrelPositions.push(bp);
      }
      if (lightIdx < this.lightPool.length) {
        const l = this.lightPool[lightIdx++]!;
        l.id = b.def.id;
        l.x = b.x;
        l.y = b.y - 26;
        l.radiusPx = 164;
        l.intensity = 1;
        l.kind = 'barrel';
        this.activeLights.push(l);
      }
      if (reflIdx < this.reflectionPool.length) {
        const r = this.reflectionPool[reflIdx++]!;
        r.x = b.x;
        r.y = b.y - 24;
        r.widthPx = 38;
        r.colorInt = PALETTE_INT.FIRE_GOLD;
        r.intensity = 1;
        this.waterReflections.push(r);
      }
    }

    if (this.equippedWeaponId===CANE && lightIdx<this.lightPool.length) {
      const light=this.lightPool[lightIdx++]!;
      Object.assign(light,{id:'melaza',x:this.playerX,y:this.playerY-14,radiusPx:55,intensity:.46,kind:'barrel'});
      this.activeLights.push(light);
    }
    if(canTake(gameServices.activeSave,'loot_cane',this.lamp.isOn()) &&
       !gameServices.activeSave.worldState.collectedWorldItems.includes('loot_cane') && lightIdx<this.lightPool.length){
      const glow=this.lightPool[lightIdx++]!;
      Object.assign(glow,{id:'altar',x:3496,y:1560,radiusPx:78,intensity:.65,kind:'barrel'});
      this.activeLights.push(glow);
    }
    // Skylight shaft in S07 Arena
    if (lightIdx < this.lightPool.length) {
      const l = this.lightPool[lightIdx++]!;
      l.id = 'shaft_s07_arena';
      l.x = 215 * this.level.tileSize;
      l.y = 18 * this.level.tileSize;
      l.radiusPx = 76;
      l.intensity = 0.8;
      l.kind = 'shaft';
      this.activeLights.push(l);
    }

    if (this.bossActor && this.bossActor.alive && this.bossActor.phase >= 2 && lightIdx < this.lightPool.length) {
      const l = this.lightPool[lightIdx++]!;
      l.id = 'boss_lantern_p2';
      l.x = this.bossActor.x + this.bossActor.facing * 12;
      l.y = this.bossActor.y - 36;
      l.radiusPx = this.bossActor.phase === 3 ? 132 : 96;
      l.intensity = this.bossActor.phase === 3 ? 1.0 : 0.72;
      l.kind = 'boss_lantern';
      this.activeLights.push(l);
    }

    const ashMark = gameServices.activeSave.ashMark;
    if (ashMark && ashMark.active && lightIdx < this.lightPool.length) {
      const l = this.lightPool[lightIdx++]!;
      l.id = 'ash_mark';
      l.x = ashMark.x;
      l.y = ashMark.y - 12;
      l.radiusPx = 54;
      l.intensity = 0.85;
      l.kind = 'ash_mark';
      this.activeLights.push(l);
    }

    // Secret & fragile plank highlights under lamp
    for (let i = 0; i < this.fragilePlankVisuals.length; i += 1) {
      const vis = this.fragilePlankVisuals[i]!;
      const plat = this.world.oneWayPlatforms.find((p) => p.id === vis.platformId);
      if (plat && !plat.broken && secIdx < this.secretTargetPool.length) {
        const st = this.secretTargetPool[secIdx++]!;
        st.x = vis.baseX;
        st.y = vis.baseY;
        st.w = vis.w;
        st.h = 6;
        st.revealRadiusPx = LAMP_CONSTANTS.PLANK_TELL_RADIUS_PX;
        st.kind = 'fragile_plank';
        this.secretTargets.push(st);
      }
    }
    for (let i = 0; i < this.secretDefs.length; i += 1) {
      const sec = this.secretDefs[i]!;
      const breakable = this.breakables.find((b) => b.id === sec.id);
      if (breakable?.broken || secIdx >= this.secretTargetPool.length) continue;
      const st = this.secretTargetPool[secIdx++]!;
      st.x = sec.x * this.level.tileSize;
      st.y = sec.y * this.level.tileSize;
      st.w = sec.w * this.level.tileSize;
      st.h = sec.h * this.level.tileSize;
      st.revealRadiusPx = sec.revealRadiusPx;
      st.kind = 'secret';
      this.secretTargets.push(st);
    }

    for (let i = 0; i < this.caimanActors.length; i += 1) {
      const c = this.caimanActors[i]!;
      if (c.alive && caimanIdx < this.caimanPosPool.length) {
        const cp = this.caimanPosPool[caimanIdx++]!;
        cp.x = c.x;
        cp.y = c.y;
        this.caimanPositions.push(cp);
      }
    }

    // 6. Water cross-section, Lighting 2D, Ash particles, and HUD
    this.waterRenderer.update(dtSec, scrollX, vw, this.waterReflections, this.caimanPositions);
    this.renderRitual();
    const lampState=this.lamp.getState();
    if(lampState.on && gameServices.activeSave.worldState.defeatedBosses.includes('mini_campanera'))lampState.haloRadiusPx+=22;
    this.lighting.update(
      {
        cameraScrollX: scrollX,
        cameraScrollY: scrollY,
        playerX: this.playerX,
        playerY: this.playerY,
        playerFacing: facing,
        lampState,
        openSkyRatio: this.openSkyRatio,
        lights: this.activeLights,
        secretTargets: this.secretTargets
      },
      dtSec
    );
    this.ash.update(dtSec, scrollX, scrollY, this.litBarrelPositions, !this.currentSector?.openSkyParallax);

    const hud = this.hudStateReusable;
    hud.engravedName = gameServices.activeSave.player.engravedName;
    hud.hp = this.playerHp;
    hud.maxHp = this.playerMaxHp;
    hud.stamina = this.stamina.getDisplayCurrent();
    hud.staminaMax = this.stamina.getMax();
    hud.staminaExhausted = this.stamina.isExhausted();
    hud.thermosCharges = this.thermosCharges;
    hud.thermosMaxCharges = this.thermosMaxCharges;
    hud.lampOn = this.lamp.isOn();
    hud.lampFlickering = this.lamp.getState().flickerRemainingMs > 0;
    hud.equippedWeaponId = this.equippedWeaponId;
    hud.embers = this.embers;
    hud.currentSectorName = this.currentSector?.name ?? '';
    hud.currentSectorSubtitle = this.currentSector?.subtitle ?? '';
    hud.contextPrompt = this.isDying ? null : (this.nearestInteractable?.prompt ?? null);
    const touchOverlay = gameServices.input.getTouchOverlay();
    touchOverlay.setInteractHighlight(!this.isDying && this.nearestInteractable !== null);
    touchOverlay.setLampHudState(this.lamp.isOn(), this.thermosCharges);
    this.drawWorldEnemyBarsAndMarkers();
    if (this.bossActor && this.bossActor.isEngaged()) {
      this.bossBarReusable.bossId = this.bossActor.id;
      this.bossBarReusable.name = this.bossActor.getDisplayName();
      this.bossBarReusable.hp = this.bossActor.hp;
      this.bossBarReusable.maxHp = this.bossActor.maxHp;
      this.bossBarReusable.phase = this.bossActor.phase;
      hud.bossBar = this.bossBarReusable;
    } else {
      hud.bossBar = null;
    }
    this.hud.update(hud, dtSec);

    if (this.fpsText || DebugOverlay.isEnabledFromUrl()) {
      this.fpsFrames += 1;
      this.fpsSampleMs += dtSec * 1000;
      if (this.fpsSampleMs >= 250) {
        const fps = Math.round((this.fpsFrames * 1000) / this.fpsSampleMs);
        this.fpsText?.setText(`${fps} FPS`);
        this.debugOverlay.update({
          fps,
          frameMs: this.fpsSampleMs / Math.max(1, this.fpsFrames),
          sectorId: this.currentSector?.id ?? '',
          state: this.playerFSM.getState(),
          x: this.playerX,
          y: this.playerY,
          vx: this.playerVx,
          vy: this.playerVy,
          hp: this.playerHp,
          stamina: this.stamina.getDisplayCurrent(),
          lampOn: this.lamp.isOn(),
          bossPhase: this.bossActor?.phase ?? 0
        });
        this.fpsFrames = 0;
        this.fpsSampleMs = 0;
      }
    }
  }

  private syncPlayerSprite(): void {
    this.playerSprite.setPosition(Math.round(this.playerX), Math.round(this.playerY));
    this.playerSprite.setFlipX(this.playerFSM.getFacing() === -1);
    this.playerBloom.setPosition(Math.round(this.playerX)+this.playerFSM.getFacing()*5,Math.round(this.playerY)-16)
      .setVisible(this.lamp.isOn() && this.playerHp>0)
      .setAlpha(.49+.055*Math.sin(this.time.now*.012)).setScale(.83);

    const state = this.playerFSM.getState();
    let animKey: string = ANIM_KEYS.PLAYER_IDLE;
    switch (state) {
      case 'Run':
        animKey = ANIM_KEYS.PLAYER_RUN;
        break;
      case 'Jump':
        animKey = ANIM_KEYS.PLAYER_JUMP;
        break;
      case 'Fall':
        animKey = ANIM_KEYS.PLAYER_FALL;
        break;
      case 'Crouch':
        animKey = ANIM_KEYS.PLAYER_CROUCH;
        break;
      case 'Climb':
        animKey = ANIM_KEYS.PLAYER_CLIMB;
        break;
      case 'LightAttack':
      case 'JumpAttack':
        animKey =
          this.equippedWeaponId === 'weapon_notched_machete'
            ? ANIM_KEYS.PLAYER_ATTACK_LIGHT_MACHETE
            : this.equippedWeaponId === 'weapon_heavy_pipe'
              ? ANIM_KEYS.PLAYER_ATTACK_LIGHT_PIPE
              : ANIM_KEYS.PLAYER_ATTACK_LIGHT_REBAR;
        break;
      case 'HeavyCharge':
      case 'HeavyAttack':
      case 'Riposte':
        animKey =
          this.equippedWeaponId === 'weapon_notched_machete'
            ? ANIM_KEYS.PLAYER_ATTACK_HEAVY_MACHETE
            : this.equippedWeaponId === 'weapon_heavy_pipe'
              ? ANIM_KEYS.PLAYER_ATTACK_HEAVY_PIPE
              : ANIM_KEYS.PLAYER_ATTACK_HEAVY_REBAR;
        break;
      case 'DodgeRoll':
        animKey = ANIM_KEYS.PLAYER_ROLL;
        break;
      case 'Parry':
        animKey = ANIM_KEYS.PLAYER_PARRY;
        break;
      case 'Heal':
      case 'RestAtBarrel':
        animKey = ANIM_KEYS.PLAYER_HEAL;
        break;
      case 'Hurt':
        animKey = ANIM_KEYS.PLAYER_HURT;
        break;
      case 'Death':
        animKey = ANIM_KEYS.PLAYER_DEATH;
        break;
      default:
        animKey = ANIM_KEYS.PLAYER_IDLE;
    }

    if(this.equippedWeaponId===CANE)animKey='cane_'+animKey;
    if (animKey !== this.lastPlayerAnimKey) {
      this.lastPlayerAnimKey = animKey;
      this.playerSprite.play(animKey, true);
    }

    if (state === 'DodgeRoll' && this.playerFSM.isInvulnerable()) {
      this.playerSprite.setAlpha(0.52);
      this.playerSprite.setTint(0xdce8f2);
    } else {
      this.playerSprite.setAlpha(1);
      if (this.playerHurtFlashMs > 0) {
        this.playerSprite.setTintFill(PALETTE_INT.BLOOD_FRESH);
      } else if (this.playerFSM.isParryActive()) {
        this.playerSprite.setTint(PALETTE_INT.SPARK_CORE);
      } else if (this.playerFSM.isChargingHeavy()) {
        this.playerSprite.setTint(PALETTE_INT.FIRE_GOLD);
      } else {
        this.playerSprite.clearTint();
      }
    }
  }

  private buildWorldGeometryAndProps(): void {
    const ts = this.level.tileSize;
    const save = gameServices.activeSave;

    wornStone(this);
    const wear=this.add.graphics().setDepth(RENDER_DEPTHS.TILES_SOLID+.05);
    // 2. Solid tiles (batched via TileSprites: top surface row + body fill)
    for (const s of this.level.solids) {
      const px = s.x * ts;
      const py = s.y * ts;
      const pw = s.w * ts;
      const ph = s.h * ts;
      const topKey =
        s.material === 'brick'
          ? TEXTURE_KEYS.TILE_BRICK_TOP
          : s.material === 'metal'
            ? TEXTURE_KEYS.TILE_METAL_TOP
            : s.material === 'wood'
              ? TEXTURE_KEYS.TILE_WOOD_TOP
              : 'platform-lip';
      const bodyKey =
        s.material === 'brick'
          ? TEXTURE_KEYS.TILE_BRICK_BODY
          : s.material === 'metal'
            ? TEXTURE_KEYS.TILE_METAL_BODY
            : s.material === 'wood'
              ? TEXTURE_KEYS.TILE_WOOD_BODY
              : 'cast-stone';

      this.add.tileSprite(px, py, pw, ts, topKey).setOrigin(0, 0).setDepth(RENDER_DEPTHS.TILES_SOLID);
      // Broken glints on damp, walkable edges. All marks stay inside the collider.
      if(s.material!=='wood'){
        for(let i=0;i<pw-10;i+=13){
          const seed=(i*73+s.x*29+s.y*13)%47;
          if(seed<14)continue;
          wear.fillStyle(seed>33?0xbbd9e4:0x293746,.65);
          wear.fillRect(px+i+1,py,seed%8+2,1);
          if(seed>36)wear.fillStyle(0x6e8d9e,.6).fillRect(px+i+3,py+2,1,seed%6+1);
        }
      }
      if (ph > ts) {
        this.add
          .tileSprite(px, py + ts, pw, ph - ts, bodyKey)
          .setOrigin(0, 0)
          .setDepth(RENDER_DEPTHS.TILES_SOLID);
      }
    }

    // 3. One-way platforms, fragile planks & secret beams
    const secretNorthRevealed = save.worldState.discoveredSecrets.includes('secret_s05_north_niche');
    if (secretNorthRevealed) {
      this.world.revealSecretBeams();
      this.lamp.markSecretRevealed('secret_s05_north_niche');
    }

    for (const p of this.world.oneWayPlatforms) {
      const key = p.fragile
        ? TEXTURE_KEYS.PLATFORM_WOOD_FRAGILE
        : p.material === 'metal'
          ? TEXTURE_KEYS.PLATFORM_METAL
          : TEXTURE_KEYS.PLATFORM_WOOD;
      const sprite = this.add
        .tileSprite(p.x, p.y, p.w, 6, key)
        .setOrigin(0, 0)
        .setDepth(RENDER_DEPTHS.PLATFORMS_LADDERS);

      if (p.fragile) {
        this.fragilePlankVisuals.push({
          platformId: p.id,
          baseX: p.x,
          baseY: p.y,
          w: p.w,
          sprite
        });
      } else if (p.isSecretBeam) {
        sprite.setAlpha(p.revealed ? 0.95 : 0);
        this.secretBeamVisuals.push({ platformId: p.id, sprite });
      }

      // Wooden stilts descending into canal under S03 wood scaffolds
      if (p.material === 'wood' && !p.fragile && p.x >= 64 * ts && p.x <= 108 * ts) {
        this.add
          .image(p.x + 8, p.y + 6, TEXTURE_KEYS.PROP_WOODEN_STILT)
          .setOrigin(0.5, 0)
          .setDepth(RENDER_DEPTHS.PROPS_BACK);
        if (p.w >= 48) {
          this.add
            .image(p.x + p.w - 8, p.y + 6, TEXTURE_KEYS.PROP_WOODEN_STILT)
            .setOrigin(0.5, 0)
            .setDepth(RENDER_DEPTHS.PROPS_BACK);
        }
      }
    }

    // 4. Ladders (unlocking saved shortcut ladder if already persisted)
    const b2Unlocked = save.worldState.unlockedShortcuts.includes('shortcut_sluice_b2');
    for (const l of this.world.ladders) {
      if ((l.id==='surface_rail' && this.surfaceReady) || this.level.shortcuts.some(sc=>sc.unlocksLadderId===l.id && save.worldState.unlockedShortcuts.includes(sc.id))) {
        l.unlocked = true;
      }
      const displayH = l.unlocked ? l.h : ts;
      const sprite = this.add
        .tileSprite(l.x, l.y, ts, displayH, TEXTURE_KEYS.TILE_LADDER)
        .setOrigin(0, 0)
        .setAlpha(l.unlocked ? 1 : 0.35)
        .setDepth(RENDER_DEPTHS.PLATFORMS_LADDERS);
      this.ladderVisuals.push({ id: l.id, x: l.x, y: l.y, fullH: l.h, sprite });
    }

    // 5. Breakable secret wall (S02 West Vault)
    this.secretDefs = [...this.level.secrets];
    for (const sec of this.level.secrets) {
      if (sec.type === 'breakable_secret_wall') {
        const alreadyBroken = save.worldState.discoveredSecrets.includes(sec.id);
        const rect: Rect = {
          x: sec.x * ts,
          y: sec.y * ts,
          w: sec.w * ts,
          h: sec.h * ts
        };
        this.world.addDynamicSolid({
          id: sec.id,
          ...rect,
          material: 'brick',
          active: !alreadyBroken
        });
        const sprite = this.add
          .tileSprite(rect.x, rect.y, rect.w, rect.h, TEXTURE_KEYS.TILE_BRICK_BODY)
          .setOrigin(0, 0)
          .setDepth(RENDER_DEPTHS.TILES_SOLID)
          .setVisible(!alreadyBroken);
        this.breakables.push({
          id: sec.id,
          rect,
          hitsRemaining: sec.hitsRequired ?? 2,
          broken: alreadyBroken,
          isSecret: true,
          sprite
        });
      }
    }

    // 6. Temporary S07 Boss Arena Lock Gate (invisible until fight starts)
    const bossGateRect: Rect = { x: 195 * ts, y: 31 * ts, w: ts, h: 6 * ts };
    this.world.addDynamicSolid({
      id: 'boss_arena_temp_gate',
      ...bossGateRect,
      material: 'metal',
      active: false
    });
    this.bossGateSprite = this.add
      .graphics()
      .setDepth(RENDER_DEPTHS.PLATFORMS_LADDERS)
      .setVisible(false);
    this.bossGateSprite.fillStyle(PALETTE_INT.RUST_DEEP, 0.92);
    this.bossGateSprite.fillRect(bossGateRect.x, bossGateRect.y, bossGateRect.w, bossGateRect.h);
    this.bossGateSprite.lineStyle(1, PALETTE_INT.OXIDE_MID, 0.9);
    this.bossGateSprite.strokeRect(bossGateRect.x + 1, bossGateRect.y + 1, bossGateRect.w - 2, bossGateRect.h - 2);

    // 7. Architectural Caracas Props (zero real brands/politics)
    for (const prop of this.level.props) {
      const px = prop.x * ts;
      const py = prop.y * ts;
      const pw = (prop.w ?? 2) * ts;
      const ph = (prop.h ?? 2) * ts;

      if (prop.type === 'destructible_barricade') {
        const id = prop.id ?? 'prop_s01_barricade';
        const rect: Rect = { x: px, y: py, w: pw, h: ph };
        this.world.addDynamicSolid({ id, ...rect, material: 'wood', active: true });
        const img = this.add
          .image(px + pw * 0.5, py + ph, TEXTURE_KEYS.PROP_BARRICADE)
          .setOrigin(0.5, 1)
          .setDepth(RENDER_DEPTHS.PLATFORMS_LADDERS);
        this.breakables.push({
          id,
          rect,
          hitsRemaining: 2,
          broken: false,
          isSecret: false,
          sprite: img
        });
        continue;
      }

      if (prop.type === 'hydraulic_gate') {
        const id = prop.id ?? 'gate_compuerta_b2';
        this.world.addDynamicSolid({
          id,
          x: px,
          y: py,
          w: pw,
          h: ph,
          material: 'metal',
          active: !b2Unlocked
        });
        this.hydraulicGateSprite = this.add
          .image(px + pw * 0.5, py + ph, TEXTURE_KEYS.PROP_BARRICADE)
          .setOrigin(0.5, 1)
          .setTint(PALETTE_INT.CONCRETE_MID)
          .setScale(1, ph / 48)
          .setDepth(RENDER_DEPTHS.PLATFORMS_LADDERS)
          .setVisible(!b2Unlocked);
        continue;
      }

      if (prop.type === 'lore_note_corpse') {
        this.loreNotePos = { x: px + ts * 0.5, y: py + ts };
        this.add
          .image(px + ts * 0.5, py + ts, TEXTURE_KEYS.PROP_PICKUP)
          .setOrigin(0.5, 1)
          .setTint(PALETTE_INT.BONE_PALE)
          .setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES);
        continue;
      }

      const keyMap: Record<string, string> = {
        sunken_train: TEXTURE_KEYS.PROP_SUNKEN_TRAIN,
        sign_estacion_04: TEXTURE_KEYS.PROP_SIGN_ESTACION_04,
        sign_compuerta_b2: TEXTURE_KEYS.PROP_SIGN_COMPUERTA_B2,
        sign_nivel_02: TEXTURE_KEYS.PROP_SIGN_NIVEL_02,
        broken_pillar: TEXTURE_KEYS.PROP_BROKEN_PILLAR,
        rebar_cluster: TEXTURE_KEYS.PROP_REBAR_CLUSTER,
        machinery_wheel: TEXTURE_KEYS.PROP_MACHINERY_WHEEL,
        hanging_cables: TEXTURE_KEYS.PROP_HANGING_CABLES
      };

      const texKey = keyMap[prop.type];
      if (texKey) {
        const img = this.add
          .image(px + pw * 0.5, py + ph, texKey)
          .setOrigin(0.5, 1)
          .setDepth(
            prop.type === 'sunken_train'
              ? RENDER_DEPTHS.WATER_BED + 2
              : RENDER_DEPTHS.PROPS_BACK
          );
        if (prop.type === 'hanging_cables') {
          img.setOrigin(0.5, 0).setPosition(px + pw * 0.5, py);
        }
      }
    }
  }

  private spawnWorldEntities(): void {
    const ts = this.level.tileSize;
    const save = gameServices.activeSave;

    // 1. Ember Barrels
    for (const def of this.level.barrels) {
      const lit = def.litByDefault || save.worldState.litBarrels.includes(def.id);
      const x = (def.x + 0.5) * ts;
      const y = (def.y + 1) * ts;
      const sprite = this.add
        .sprite(Math.round(x), Math.round(y), TEXTURE_KEYS.BARREL_SHEET, lit ? 1 : 0)
        .setOrigin(0.5, 1)
        .setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES);
      sprite.play(lit ? ANIM_KEYS.BARREL_LIT : ANIM_KEYS.BARREL_UNLIT);
      this.barrels.push({ def, x, y, lit, sprite });
    }

    // 2. Shortcuts (B-2 Valve/Lever)
    for (const def of this.level.shortcuts) {
      const activated = save.worldState.unlockedShortcuts.includes(def.id);
      const x = (def.x + 0.5) * ts;
      const y = (def.y + 1) * ts;
      const sprite = this.add
        .image(
          Math.round(x),
          Math.round(y),
          activated ? TEXTURE_KEYS.PROP_SHORTCUT_UNLOCKED : TEXTURE_KEYS.PROP_SHORTCUT_LOCKED
        )
        .setOrigin(0.5, 1)
        .setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES);
      this.shortcuts.push({ def, x, y, activated, sprite });
    }

    // 3. Pickups
    for (const def of this.level.pickups) {
      const collected = save.worldState.collectedWorldItems.includes(def.id);
      const x = (def.x + 0.5) * ts;
      const y = (def.y + 1) * ts;
      const sprite = this.add
        .image(Math.round(x), Math.round(y), TEXTURE_KEYS.PROP_PICKUP)
        .setOrigin(0.5, 1)
        .setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES)
        .setVisible(!collected && canTake(save,def.id,this.lamp.isOn()) && def.id!=='loot_cane');
      this.pickups.push({ def, x, y, collected, sprite });
    }

    // 4. Enemies, River Fauna, La Maraña, Ánima de Brasa, and Final Boss
    this.maranaActors = [];
    this.animaActors = [];
    for (const spawn of this.level.enemies) {
      if (spawn.type === 'marana_stalker') {
        this.maranaActors.push(new MaranaActor(this, spawn, ts));
        continue;
      }
      if (spawn.type === 'anima_brasa') {
        this.animaActors.push(new AnimaBrasaActor(this, spawn, ts));
        continue;
      }

      if(isGuardian(spawn.id) && save.worldState.defeatedBosses.includes(spawn.id))continue;
      const spec = gameServices.enemies[spawn.type];
      if (!spec) continue;

      if (spawn.type === 'river_caiman') {
        const water = this.world.waterVolumes.find(
          (w) =>
            w.depth === 'deep' &&
            spawn.y * ts >= w.y && spawn.y * ts <= w.y+w.h &&
            spawn.x * ts >= w.x &&
            spawn.x * ts <= w.x + w.w
        );
        const surfaceY = water ? water.y : (spawn.y - 2) * ts;
        this.caimanActors.push(new RiverFaunaActor(this, spawn, spec, ts, surfaceY));
      } else if (spawn.type === 'boss_machinist') {
        const defeated = save.worldState.defeatedBosses.includes(spawn.id);
        this.bossActor = new MachinistBossActor(this, spawn, spec, ts, defeated);
      } else {
        this.hollowedActors.push(new HollowedActor(this, spawn, spec, ts));
      }
    }

    // Preallocated Crimson Orb projectile pool (zero hot-loop GC) + World UI bars graphics
    this.crimsonOrbs = [];
    for (let i = 0; i < 6; i += 1) {
      const sprite = this.add
        .image(-200, -200, TEXTURE_KEYS.PROJECTILE_CRIMSON_ORB)
        .setDepth(RENDER_DEPTHS.COMBAT_VFX)
        .setVisible(false);
      this.crimsonOrbs.push({
        active: false,
        ownerId: '',
        reflected: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        damage: 20,
        lifeMs: 0,
        sprite
      });
    }
    this.worldUiGraphics = this.add.graphics().setDepth(RENDER_DEPTHS.COMBAT_VFX + 1);

    // 5. Player sprite, parry flash FX, S07 Sanctuary bone piles & preallocated Tureco Hound pool
    const texExt = TEXTURE_KEYS as Record<string, string>;
    const boneKey = texExt['PROP_BONE_PILE'] ?? texExt['BONE_PILE'];
    if (boneKey && this.textures.exists(boneKey)) {
      const boneXs = [201, 209, 219, 229];
      for (const bx of boneXs) {
        this.add
          .image(bx * ts, 37 * ts, boneKey)
          .setOrigin(0.5, 1)
          .setDepth(RENDER_DEPTHS.PROPS_BACK);
      }
    }

    this.turecoPool = [];
    const turecoTex = texExt['TURECO_HOUND_SHEET'] ?? TEXTURE_KEYS.CAIMAN_SHEET;
    for (let i = 0; i < 3; i += 1) {
      const sprite = this.add
        .sprite(-200, -200, turecoTex, 0)
        .setOrigin(0.5, 1)
        .setDepth(RENDER_DEPTHS.ENEMIES + 1)
        .setVisible(false);
      this.turecoPool.push({
        active: false,
        x: 0,
        y: 0,
        dir: 1,
        swingId: 0,
        recoilTriggered: false,
        sprite
      });
    }

    this.playerBloom=this.add.image(0,0,'sodium').setDepth(RENDER_DEPTHS.PLAYER-1).setBlendMode('ADD').setVisible(false);
    this.playerSprite = this.add
      .sprite(0, 0, TEXTURE_KEYS.PLAYER_SHEET, 0)
      .setOrigin(0.5, 1)
      .setDepth(RENDER_DEPTHS.PLAYER);
    this.parryFlashSprite = this.add
      .sprite(0, 0, TEXTURE_KEYS.PARRY_FLASH_SHEET, 0)
      .setOrigin(0.5, 0.5)
      .setDepth(RENDER_DEPTHS.COMBAT_VFX)
      .setVisible(false);
    this.parryFlashSprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      this.parryFlashSprite.setVisible(false);
    });
  }

  private spawnPlayerFromSave(): void {
    const save = gameServices.activeSave;
    const ts = this.level.tileSize;
    const bossQuickTest =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('boss') === '1';

    if (bossQuickTest) {
      this.playerX = 189 * ts;
      this.playerY = 36 * ts;
      this.safeGroundSectorId = 'S06_vestibulo_norte';
      this.lamp.setOn(true);
      gameServices.audio.setLampState(true);
    } else if (
      save.lastEmberBarrel.barrelId !== 'spawn_s01_initial' &&
      save.worldState.litBarrels.includes(save.lastEmberBarrel.barrelId)
    ) {
      this.playerX = save.lastEmberBarrel.spawnX;
      this.playerY = save.lastEmberBarrel.spawnY;
      this.safeGroundSectorId = save.lastEmberBarrel.roomId;
    } else {
      this.playerX = (this.level.spawn.x + 0.5) * ts;
      this.playerY = (this.level.spawn.y + 1) * ts;
      this.safeGroundSectorId = this.level.spawn.sectorId;
    }
    this.safeGroundX = this.playerX;
    this.safeGroundY = this.playerY;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerGrounded = true;
    this.playerSprite.setPosition(Math.round(this.playerX), Math.round(this.playerY));
  }

  private respawnStandardWorldEntities(): void {
    this.combat.clearSwingCache();
    for (const h of this.hollowedActors) {
      if (!isGuardian(h.id) || !gameServices.activeSave.worldState.defeatedBosses.includes(h.id)) h.respawn();
    }
    for (const c of this.caimanActors) {
      c.respawn();
    }
    this.world.resetFragilePlanks();
  }

  private syncAshMarkVisual(): void {
    const mark = gameServices.activeSave.ashMark;
    if (!mark || !mark.active) {
      this.ashMarkSprite?.setVisible(false);
      return;
    }
    if (!this.ashMarkSprite) {
      this.ashMarkSprite = this.add
        .image(mark.x, mark.y, TEXTURE_KEYS.PROP_ASH_MARK)
        .setOrigin(0.5, 1)
        .setDepth(RENDER_DEPTHS.WORLD_INTERACTABLES);
    } else {
      this.ashMarkSprite.setPosition(mark.x, mark.y).setVisible(true);
    }
  }

  private findNearestInteractable(): InteractableCandidate | null {
    const prompts = gameServices.lore.uiStrings.prompts;
    let best: { cand: InteractableCandidate; dist: number } | null = null;
    const consider = (cand: InteractableCandidate, maxDist: number): void => {
      const dist = Math.hypot(cand.x - this.playerX, cand.y - this.playerY);
      if (dist <= maxDist && (!best || dist < best.dist)) {
        best = { cand, dist };
      }
    };

    for (const b of this.barrels) {
      if (
        b.def.unlockRequiresBossDefeated &&
        !gameServices.activeSave.worldState.defeatedBosses.includes(b.def.unlockRequiresBossDefeated)
      ) {
        continue;
      }
      const label = b.lit ? prompts.restBarrel : prompts.igniteBarrel;
      consider(
        { kind: 'barrel', id: b.def.id, x: b.x, y: b.y, prompt: `[▲ / E] ${label} · BARRIL DE BRASA` },
        28
      );
    }

    for (const sc of this.shortcuts) {
      if (sc.activated) continue;
      consider(
        {
          kind: 'shortcut',
          id: sc.def.id,
          x: sc.x,
          y: sc.y,
          prompt: `[▲ / E] ${prompts.operateLever} · ${sc.def.label ?? 'COMPUERTA'}`
        },
        28
      );
    }

    for (const p of this.pickups) {
      if (p.collected || !canTake(gameServices.activeSave,p.def.id,this.lamp.isOn())) continue;
      const firstItem = p.def.itemIds[0] ?? '';
      const name = formatDiegeticText(
        gameServices.getItemName(firstItem),
        gameServices.activeSave.player.engravedName
      );
      consider(
        { kind: 'pickup', id: p.def.id, x: p.x, y: p.y, prompt: `[▲ / E] ${prompts.pickup} · ${name}` },
        24
      );
    }

    // Fase 5: Control Room 3-Switch environmental puzzle (S05)
    if (!this.controlPuzzleSolved) {
      for (const sw of this.controlSwitches) {
        consider(
          {
            kind: 'controlSwitch',
            id: sw.id,
            x: sw.x,
            y: sw.y,
            prompt: `[▲ / E] INTERRUPTOR ${sw.label}`
          },
          24
        );
      }
    }

    // Fase 6: Surface Exit at far east of S07 once boss is defeated
    const bossCleared =
      this.bossActor !== null &&
      (!this.bossActor.alive ||
        gameServices.activeSave.worldState.defeatedBosses.includes(this.bossActor.id));
    if (bossCleared) {
      consider(
        {
          kind: 'surfaceExit',
          id: 'surface_exit_s07',
          x: 236 * this.level.tileSize,
          y: 6 * this.level.tileSize,
          prompt: '[▲ / E] SUBIR A LA SUPERFICIE'
        },
        36
      );
    }

    const mark = gameServices.activeSave.ashMark;
    if (mark && mark.active) {
      consider(
        {
          kind: 'ashMark',
          id: 'ash_mark',
          x: mark.x,
          y: mark.y,
          prompt: `[▲ / E] ${prompts.recoverAshMark}`
        },
        26
      );
    }

    if (this.loreNotePos) {
      consider(
        {
          kind: 'loreNote',
          id: 'lore_final_shift_note',
          x: this.loreNotePos.x,
          y: this.loreNotePos.y,
          prompt: `[▲ / E] ${prompts.examine} · NOTA DEL TURNO FINAL`
        },
        26
      );
    }

    return best ? (best as { cand: InteractableCandidate }).cand : null;
  }

  private findRiposteCandidate(): HollowedActor | MachinistBossActor | null {
    const facing = this.playerFSM.getFacing();
    for (const h of this.hollowedActors) {
      if (!h.alive || !h.fsm.isOpenForRiposte()) continue;
      const dx = h.x - this.playerX;
      if (Math.abs(dx) <= 34 && Math.abs(h.y - this.playerY) <= 24 && dx * facing >= -8) {
        return h;
      }
    }
    if (this.bossActor && this.bossActor.alive && this.bossActor.isOpenForRiposte()) {
      const dx = this.bossActor.x - this.playerX;
      if (Math.abs(dx) <= 44 && Math.abs(this.bossActor.y - this.playerY) <= 32 && dx * facing >= -12) {
        return this.bossActor;
      }
    }
    return null;
  }

  private getPlayerHurtbox(): Rect {
    const h =
      this.playerFSM.getState() === 'Crouch'
        ? PHYSICS.PLAYER_CROUCH_HURTBOX_H
        : PHYSICS.PLAYER_HURTBOX_H;
    return {
      x: this.playerX - PHYSICS.PLAYER_HURTBOX_W * 0.5,
      y: this.playerY - h,
      w: PHYSICS.PLAYER_HURTBOX_W,
      h
    };
  }

  private isPlayerOverDeepWaterDanger(): boolean {
    for (const w of this.world.waterVolumes) {
      if (w.depth !== 'deep') continue;
      if (
        this.playerX >= w.x - 8 &&
        this.playerX <= w.x + w.w + 8 &&
        this.playerY >= w.y - 72 &&
        this.playerY <= w.y + w.h
      ) {
        return true;
      }
    }
    return false;
  }

  private updateSectorContext(force: boolean): void {
    const tx = this.playerX / this.level.tileSize;
    const ty = (this.playerY - 10) / this.level.tileSize;

    let matched: LevelSectorDef | null = null;
    for (const s of this.level.sectors) {
      const b = s.bounds;
      if (tx >= b.x && tx <= b.x + b.w && ty >= b.y && ty <= b.y + b.h) {
        matched = s;
        break;
      }
    }
    if (!matched) return;

    if (force || this.currentSector?.id !== matched.id) {
      this.currentSector = matched;
      gameEvents.emit('world:sectorChanged', {
        sectorId: matched.id,
        name: matched.name,
        subtitle: matched.subtitle,
        audioZone: matched.audioZone
      });
    }
  }

  private updateAudioSpatialState(): void {
    gameServices.audio.setListenerPosition(this.playerX, this.playerY - 14);
    gameServices.audio.setTunnelOcclusion(this.currentSector?.openSkyParallax ? 0.1 : 0.72);

    let closestBarrelDist = 9999;
    for (const b of this.barrels) {
      if (!b.lit) continue;
      const d = Math.hypot(b.x - this.playerX, b.y - this.playerY);
      if (d < closestBarrelDist) {
        closestBarrelDist = d;
      }
    }
    const proximity = closestBarrelDist < 220 ? Math.max(0, 1 - closestBarrelDist / 220) : 0;
    gameServices.audio.setBarrelProximity(proximity);
  }

  private triggerCameraShake(ampPx: number, durationMs: number): void {
    if (ampPx >= this.shakeAmp || this.shakeDurationMs <= 0) {
      this.shakeAmp = ampPx;
      this.shakeDurationMs = durationMs;
      this.shakeElapsedMs = 0;
    }
  }

  private handleScaleResize(gameSize: Phaser.Structs.Size): void {
    const w = gameSize.width;
    const h = gameSize.height;
    this.parallax?.resize(Math.max(w, 600), h);
    this.lighting?.resize(w, h);
    this.ash?.resize(w, h);
    this.hud?.resize(w, h);
  }

  private registerDebugApi(): void {
    if (typeof window === 'undefined') return;
    window.__CENIZA_DEBUG__ = {
      getState: () => ({
        engravedName: gameServices.activeSave.player.engravedName,
        sectorId: this.currentSector?.id ?? 'unknown',
        audioZone: gameServices.audio.getAcousticZone(),
        playerState: this.playerFSM.getState(),
        x: Math.round(this.playerX),
        y: Math.round(this.playerY),
        hp: this.playerHp,
        stamina: Math.round(this.stamina.getDisplayCurrent()),
        lampOn: this.lamp.isOn(),
        thermosCharges: this.thermosCharges,
        embers: this.embers,
        bossHp: this.bossActor?.hp ?? 0,
        bossPhase: this.bossActor?.phase ?? 1,
        aliveHollowed: this.hollowedActors.filter((h) => h.alive).length,
        aliveCaimans: this.caimanActors.filter((c) => c.alive).length
      }),
      teleportToSector: (sectorId: string) => {
        const ts = this.level.tileSize;
        const anchors: Record<string, Vec2> = {
          S08_capilla: { x: 217 * ts, y: 100 * ts },
          S09_talleres: { x: 42 * ts, y: 87 * ts },
          S10_mercado: { x: 105 * ts, y: 87 * ts },
          S11_catacumbas: { x: 146 * ts, y: 87 * ts },
          S12_santuario: { x: 162 * ts, y: 87 * ts },
          S01_sala_despertar: { x: 8 * ts, y: 61 * ts },
          S02_anden_colapsado: { x: 38 * ts, y: 46 * ts },
          S03_canal_hondo: { x: 75 * ts, y: 46 * ts },
          S04_galeria_drenaje: { x: 118 * ts, y: 47 * ts },
          S05_sala_compuertas: { x: 155 * ts, y: 26 * ts },
          S06_vestibulo_norte: { x: 180 * ts, y: 32 * ts },
          S07_arena_minijefe: { x: 202 * ts, y: 37 * ts }
        };
        const target = anchors[sectorId];
        if (!target) return false;
        this.activeLadder=null;
        this.playerX = target.x;
        this.playerY = target.y;
        this.playerVx = 0;
        this.playerVy = 0;
        this.updateSectorContext(true);
        return true;
      },
      toggleLamp: () => {
        const next = this.lamp.toggle();
        gameEvents.emit('player:lampToggled', { on: next, x: this.playerX, y: this.playerY - 14 });
        return next;
      },
      unlockShortcut: () => {
        const sc = this.shortcuts[0];
        if (sc && !sc.activated) {
          this.activateShortcut(sc);
        }
      },
      restAtFirstBarrel: () => {
        const b = this.barrels[0];
        if (b) {
          this.playerX = b.x;
          this.playerY = b.y;
          this.nearestInteractable = {
            kind: 'barrel',
            id: b.def.id,
            x: b.x,
            y: b.y,
            prompt: ''
          };
          this.tryInteract({
            input: gameServices.input.sample(0, true, false, false),
            buffer: gameServices.input.getBuffer(),
            stamina: this.stamina,
            weapon: this.combat.getWeaponFrameData(this.equippedWeaponId),
            isGrounded: true,
            onLadder: false,
            canRiposte: false,
            thermosCharges: this.thermosCharges,
            hp: this.playerHp,
            maxHp: this.playerMaxHp,
            lampOn: this.lamp.isOn(),
            dtMs: TIMESTEP.FIXED_DT_MS
          });
        }
      }
    };
  }

  private triggerCameraPunch(dx: number, dy: number): void {
    this.punchX = dx;
    this.punchY = dy;
  }

  private emitSlashSparksVfx(x: number, y: number, facing: 1 | -1): void {
    const ext = this.ash as AshParticleSystem & {
      emitSlashSparks?: (x: number, y: number, facing: 1 | -1) => void;
    };
    if (typeof ext.emitSlashSparks === 'function') {
      ext.emitSlashSparks(x, y, facing);
    } else {
      this.ash.emitBurst(x, y, 6, 'hit');
    }
  }

  private emitGroundSlamDustVfx(x: number, y: number): void {
    const ext = this.ash as AshParticleSystem & {
      emitGroundSlamDust?: (x: number, y: number) => void;
    };
    if (typeof ext.emitGroundSlamDust === 'function') {
      ext.emitGroundSlamDust(x, y);
    } else {
      this.ash.emitBurst(x, y - 2, 12, 'ash');
    }
  }

  private emitParryShockwaveVfx(x: number, y: number): void {
    const ext = this.ash as AshParticleSystem & {
      emitParryShockwave?: (x: number, y: number) => void;
    };
    if (typeof ext.emitParryShockwave === 'function') {
      ext.emitParryShockwave(x, y);
    } else {
      this.ash.emitBurst(x, y, 18, 'parry');
    }
  }

  private playSilbonWhistleSafe(distanceNormalized: number): void {
    const audioExt = gameServices.audio as typeof gameServices.audio & {
      playSilbonWhistle?: (d: number) => void;
    };
    if (typeof audioExt.playSilbonWhistle === 'function') {
      audioExt.playSilbonWhistle(distanceNormalized);
    } else {
      gameServices.audio.playSfx('silbon_whistle_far', { ignoreCooldown: true });
    }
  }

  private setAshFreezeVfx(durationMs: number): void {
    const ext = this.ash as AshParticleSystem & { setAshFreeze?: (ms: number) => void };
    ext.setAshFreeze?.(durationMs);
  }

  private emitWhistleDangerFlashVfx(x: number, y: number): void {
    const ext = this.ash as AshParticleSystem & {
      emitWhistleDangerFlash?: (x: number, y: number) => void;
    };
    if (typeof ext.emitWhistleDangerFlash === 'function') {
      ext.emitWhistleDangerFlash(x, y);
    } else {
      this.ash.emitBurst(x, y, 12, 'ash');
    }
  }

  private emitBoneShrapnelVfx(x: number, y: number, facing: 1 | -1): void {
    const ext = this.ash as AshParticleSystem & {
      emitBoneShrapnel?: (x: number, y: number, facing: 1 | -1) => void;
    };
    if (typeof ext.emitBoneShrapnel === 'function') {
      ext.emitBoneShrapnel(x, y, facing);
    } else {
      this.ash.emitBurst(x, y, 10, 'hit');
    }
  }

  private emitEmberTrailVfx(x: number, y: number): void {
    const ext = this.ash as AshParticleSystem & { emitEmberTrail?: (x: number, y: number) => void };
    if (typeof ext.emitEmberTrail === 'function') {
      ext.emitEmberTrail(x, y);
    } else {
      this.ash.emitBurst(x, y, 4, 'ember');
    }
  }

  private spawnTurecoHound(spawnX: number, groundY: number, dir: 1 | -1): void {
    const slot = this.turecoPool.find((t) => !t.active);
    if (!slot) return;
    slot.active = true;
    slot.x = spawnX;
    slot.y = groundY;
    slot.dir = dir;
    slot.swingId = ++this.turecoSwingCounter;
    slot.recoilTriggered = false;
    slot.sprite.setPosition(Math.round(spawnX), Math.round(groundY));
    slot.sprite.setFlipX(dir === -1);
    slot.sprite.setVisible(true);
    const animExt = ANIM_KEYS as Record<string, string>;
    const runAnim = animExt['TURECO_RUN'];
    if (runAnim && this.anims.exists(runAnim)) {
      slot.sprite.play(runAnim, true);
    }
    gameServices.audio.playSfx('silbon_tureco_bark', { worldX: spawnX, worldY: groundY });
  }

  private updateTurecoHounds(
    dtSec: number,
    playerHurtbox: Rect,
    stepCtx: PlayerStepContext
  ): void {
    const minX = 195 * this.level.tileSize;
    const maxX = 236 * this.level.tileSize;
    for (let i = 0; i < this.turecoPool.length; i += 1) {
      const t = this.turecoPool[i]!;
      if (!t.active) continue;
      t.x += t.dir * 148 * dtSec;
      t.sprite.setPosition(Math.round(t.x), Math.round(t.y));

      if (t.x < minX || t.x > maxX) {
        t.active = false;
        t.sprite.setVisible(false);
        continue;
      }

      // If a spectral Tureco passes close to El Silbón, he recoils briefly (folklore weakness!)
      if (
        !t.recoilTriggered &&
        this.bossActor &&
        this.bossActor.alive &&
        Math.abs(t.x - this.bossActor.x) <= 24
      ) {
        t.recoilTriggered = true;
        this.bossActor.recoilFromTureco(t.dir);
        this.emitEmberTrailVfx(this.bossActor.x, this.bossActor.y - 20);
      }

      const incoming: IncomingEnemyAttack = {
        attackerId: `tureco_${i}`,
        swingId: t.swingId,
        hitbox: { x: t.x - 16, y: t.y - 20, w: 32, h: 20 },
        originX: t.x,
        damage: 22,
        poiseDamage: 20,
        parryable: false
      };
      this.resolveIncomingAttack(incoming, playerHurtbox, stepCtx);
    }
  }

  private initOptionalFpsCounter(): void {
    this.playtestSurvey.close();
    this.fpsText?.destroy();
    this.fpsText = null;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('fps') !== '1') return;

    this.fpsText = this.add
      .text(10, 56, '60 FPS', {
        fontFamily: 'ui-monospace, Consolas, monospace',
        fontSize: '7px',
        color: '#7B898E',
        stroke: '#080A0D',
        strokeThickness: 2
      })
      .setOrigin(0, 0)
      .setScrollFactor(0, 0)
      .setDepth(RENDER_DEPTHS.HUD_BASE)
      .setResolution(2);
  }

  private quickWeaponHandler: ((ev: KeyboardEvent) => void) | null = null;

  private bindQuickWeaponSwitch(): void {
    if (typeof window === 'undefined') return;
    const selectWeapon = (weaponId: WeaponId): void => {
      if (this.equippedWeaponId === weaponId) return;
      this.equippedWeaponId = weaponId;
      gameServices.activeSave.player.equippedWeaponId = weaponId;
      gameServices.saveManager.save(gameServices.activeSave);
      gameServices.audio.playSfx('engraving_scratch', { volume: 0.7 });
      const info = gameServices.lore.starterWeapons.find((w) => w.id === weaponId);
      if(weaponId===CANE)this.hud.showBanner('Caña Bendita','Luz de melaza · Dulce penitencia','memory',1400);
      if (info) {
        this.hud.showBanner(info.name, info.tag, 'memory', 1400);
      }
    };

    this.quickWeaponHandler = (ev: KeyboardEvent) => {
      if (ev.key === '1') selectWeapon('weapon_forged_rebar');
      else if (ev.key === '2') selectWeapon('weapon_notched_machete');
      else if (ev.key === '3') selectWeapon('weapon_heavy_pipe');
      else if (ev.key === '4' && this.collectOwnedItemIds().has(CANE)) selectWeapon(CANE);
    };
    window.addEventListener('keydown', this.quickWeaponHandler);

    // Tap HUD weapon box (top-left 10..26, 25..41) on mobile/desktop to cycle weapons
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.x >= 6 && pointer.x <= 92 && pointer.y >= 22 && pointer.y <= 54) {
        const order: WeaponId[] = [
          'weapon_forged_rebar',
          'weapon_notched_machete',
          'weapon_heavy_pipe'
        ];
        if(this.collectOwnedItemIds().has(CANE)) order.push(CANE);
        const nextIdx = (order.indexOf(this.equippedWeaponId) + 1) % order.length;
        selectWeapon(order[nextIdx] ?? 'weapon_forged_rebar');
      }
    });
  }

  private stepCrimsonOrbs(dtSec: number, playerHurtbox: Rect): void {
    const dtMs = dtSec * 1000;
    const parryActive = this.playerFSM.isParryActive();
    const invuln = this.playerFSM.isInvulnerable(this.combat.getWeaponFrameData(this.equippedWeaponId));

    for (const orb of this.crimsonOrbs) {
      if (!orb.active) continue;
      orb.lifeMs -= dtMs;
      orb.x += orb.vx * dtSec;
      orb.y += orb.vy * dtSec;
      orb.sprite.setPosition(Math.round(orb.x), Math.round(orb.y));

      if (orb.lifeMs <= 0 || this.world.solids.some(s=>s.active && orb.x>=s.x && orb.x<s.x+s.w && orb.y>=s.y && orb.y<s.y+s.h)) {
        orb.active = false;
        orb.sprite.setVisible(false);
        continue;
      }

      if (!orb.reflected) {
        const hitPlayer =
          orb.x + 5 >= playerHurtbox.x &&
          orb.x - 5 <= playerHurtbox.x + playerHurtbox.w &&
          orb.y + 5 >= playerHurtbox.y &&
          orb.y - 5 <= playerHurtbox.y + playerHurtbox.h;

        if (hitPlayer) {
          if (parryActive) {
            // Parry reflects the crimson orb back at 2.1x speed for high damage!
            orb.reflected = true;
            orb.vx = -orb.vx * 2.1;
            orb.vy = -orb.vy * 2.1;
            orb.damage = 48;
            orb.lifeMs = 1600;
            orb.sprite.setTint(PALETTE_INT.FIRE_GOLD);
            this.hitstop.trigger(4);
            this.parryFlashSprite.setPosition(Math.round(orb.x), Math.round(orb.y)).setVisible(true).play(ANIM_KEYS.PARRY_FLASH, true);
            this.ash.emitParryShockwave(orb.x, orb.y);
            gameServices.audio.playSfx('parry_success', { worldX: orb.x, worldY: orb.y, ignoreCooldown: true });
            this.triggerCameraShake(2.6, 130);
          } else if (!invuln) {
            orb.active = false;
            orb.sprite.setVisible(false);
            this.playerHp = Math.max(0, this.playerHp - orb.damage);
            this.playerHurtFlashMs = 160;
            this.hitstop.trigger(3);
            this.ash.emitBurst(this.playerX, this.playerY - 14, 10, 'ember');
            gameServices.audio.playSfx('player_hurt', { worldX: this.playerX, worldY: this.playerY });
            this.triggerCameraShake(2.4, 140);
            if (this.playerHp <= 0) {
              this.triggerPlayerDeath(false);
            }
          }
        }
      } else {
        // Reflected orb strikes Ánima de Brasa or any enemy for massive damage
        for (const anima of this.animaActors) {
          if (!anima.alive) continue;
          const hb = anima.getHurtbox();
          if (orb.x + 6 >= hb.x && orb.x - 6 <= hb.x + hb.w && orb.y + 6 >= hb.y && orb.y - 6 <= hb.y + hb.h) {
            const hpAfter = Math.max(0, anima.hp - orb.damage);
            anima.applyHitResult(hpAfter, 0, Math.sign(orb.vx) * 120, hpAfter <= 0);
            this.hitstop.trigger(5);
            this.ash.emitBurst(anima.x, anima.y, 18, 'parry');
            gameServices.audio.playSfx('riposte_crit', { worldX: anima.x, worldY: anima.y });
            this.triggerCameraShake(3.2, 160);
            if (hpAfter <= 0) this.embers += 45;
            orb.active = false;
            orb.sprite.setVisible(false);
            break;
          }
        }
      }
    }
  }

  private drawWorldEnemyBarsAndMarkers(): void {
    const g = this.worldUiGraphics;
    if (!g) return;
    g.clear();

    const drawBar = (x: number, y: number, ratio: number, elite: boolean): void => {
      const w = elite ? 30 : 24;
      const bx = Math.round(x - w / 2);
      const by = Math.round(y);
      g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.9);
      g.fillRect(bx - 1, by - 1, w + 2, 5);
      g.fillStyle(elite ? 0x628ea8 : 0x3b1214, 1);
      g.fillRect(bx, by, w, 3);
      const fw = Math.round(w * Math.max(0, Math.min(1, ratio)));
      if (fw > 0) {
        g.fillStyle(elite ? 0x7cb2d1 : 0xb82828, 1);
        g.fillRect(bx, by, fw, 3);
        g.fillStyle(elite ? 0xbde2f5 : 0xe34b4b, 1);
        g.fillRect(bx, by, fw, 1);
      }
      if (elite) {
        // Steel-blue diamond endcaps (Image 1 General/Elite tier)
        g.fillStyle(0xbde2f5, 0.9);
        g.fillRect(bx - 3, by, 2, 3);
        g.fillRect(bx + w + 1, by, 2, 3);
      }
    };

    const drawTelegraphStar = (x: number, y: number): void => {
      const sx = Math.round(x);
      const sy = Math.round(y);
      const pulse = Math.sin(this.time.now * 0.025) > 0 ? 1 : 0;
      const arm = 5 + pulse;
      // Outer crimson-amber star rays (✦)
      g.fillStyle(0xff4d5a, 0.95);
      g.fillRect(sx - arm, sy - 1, arm * 2 + 1, 3);
      g.fillRect(sx - 1, sy - arm, 3, arm * 2 + 1);
      // Warm amber inner diamond
      g.fillStyle(0xffb347, 1);
      g.fillRect(sx - 3, sy - 1, 7, 3);
      g.fillRect(sx - 1, sy - 3, 3, 7);
      // Bright white-gold core
      g.fillStyle(0xfff2c2, 1);
      g.fillRect(sx - 1, sy - 1, 3, 3);
    };

    for (const h of this.hollowedActors) {
      if (h.alive && (h.hp < h.maxHp || isGuardian(h.id))) drawBar(h.x,h.y-40,h.hp/h.maxHp,isGuardian(h.id));
      if(h.alive && isGuardian(h.id)) {
        const bell=h.id==='mini_campanera';
        const color=bell?0xd8acff:0xffaf52;
        const x=Math.round(h.x),y=Math.round(h.y);
        g.fillStyle(color,.95).fillRect(x-7,y-36,14,3).fillRect(x-5,y-39,10,3);
        if (bell)g.fillRect(x-9,y-33,18,2);
        if(h.fsm.getState()==='Telegraph'||h.fsm.getState()==='Attack') {
          const radius=bell?(this.lamp.isOn()?52:82):54;
          g.fillStyle(color,.3).fillRect(x-radius,y-3,radius*2,3);
          if(bell)g.lineStyle(1,color,.65).strokeEllipse(x,y-15,radius*2,35);
        }
      }
      if (h.alive && h.fsm.getState() === 'Telegraph') drawTelegraphStar(h.x, h.y - 47);
    }
    for (const m of this.maranaActors) {
      if (m.alive && m.hp < m.maxHp) drawBar(m.x, m.y - 26, m.hp / m.maxHp, false);
      if (m.isTelegraphing()) drawTelegraphStar(m.x, m.y - 33);
    }
    for (const a of this.animaActors) {
      if (a.alive) drawBar(a.x, a.y - 24, a.hp / a.maxHp, true);
      if (a.isTelegraphing()) drawTelegraphStar(a.x, a.y - 31);
    }
    if (this.bossActor && this.bossActor.alive && this.bossActor.state === 'Telegraph') {
      drawTelegraphStar(this.bossActor.x, this.bossActor.y - 72);
    }

    // Fase 5: Lamp-revealed Control Room switch markers & II·I·III sequence clue in S05
    if (!this.controlPuzzleSolved) {
      for (const sw of this.controlSwitches) {
        const active = sw.order <= this.controlPuzzleStep;
        g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.9);
        g.fillRect(sw.x - 4, sw.y - 14, 8, 12);
        g.fillStyle(active ? PALETTE_INT.FIRE_GOLD : PALETTE_INT.UI_FRAME, 0.9);
        g.fillRect(sw.x - 2, sw.y - 12, 4, 4);
      }
      if (this.lamp.isOn() && Math.abs(this.playerX - 148 * 16) < 120 && Math.abs(this.playerY - 37 * 16) < 48) {
        // Luminous sequence dots above switches revealed ONLY with Lamp ON: II (1st), I (2nd), III (3rd)
        const hints: Array<[number, number]> = [
          [148 * 16, 1],
          [142 * 16, 2],
          [154 * 16, 3]
        ];
        for (const [hx, count] of hints) {
          for (let d = 0; d < count; d++) {
            g.fillStyle(PALETTE_INT.FIRE_GOLD, 0.85);
            g.fillRect(hx - count * 2 + d * 4, 37 * 16 - 22, 2, 2);
          }
        }
      }
    }

    // Fase 7: optional ?debug=1 hitbox wireframe overlay
    if (this.debugHitboxes) {
      const ph = this.playerFSM.getState() === 'Crouch' ? PHYSICS.PLAYER_CROUCH_HURTBOX_H : PHYSICS.PLAYER_HURTBOX_H;
      g.lineStyle(1, 0x44ff88, 0.9);
      g.strokeRect(
        Math.round(this.playerX - PHYSICS.PLAYER_HURTBOX_W * 0.5),
        Math.round(this.playerY - ph),
        PHYSICS.PLAYER_HURTBOX_W,
        ph
      );
      g.lineStyle(1, 0xff4455, 0.9);
      for (const h of this.hollowedActors) {
        if (!h.alive) continue;
        const hb = h.getHurtbox();
        g.strokeRect(Math.round(hb.x), Math.round(hb.y), hb.w, hb.h);
      }
      if (this.bossActor?.alive) {
        const bhb = this.bossActor.getHurtbox();
        g.strokeRect(Math.round(bhb.x), Math.round(bhb.y), bhb.w, bhb.h);
      }
    }

    // Floating golden "!" diamond above nearest interactable (pickup / barrel / shortcut)
    if (this.nearestInteractable) {
      const ix = Math.round(this.nearestInteractable.x);
      const bob = Math.round(Math.sin(this.time.now * 0.006) * 2);
      const iy = Math.round(this.nearestInteractable.y - 28 + bob);
      g.fillStyle(PALETTE_INT.ABYSS_VOID, 0.9);
      g.fillRect(ix - 5, iy - 5, 10, 10);
      g.lineStyle(1, PALETTE_INT.FIRE_GOLD, 0.95);
      g.strokeRect(ix - 5, iy - 5, 10, 10);
      g.fillStyle(PALETTE_INT.FIRE_GOLD, 1);
      g.fillRect(ix - 1, iy - 3, 2, 4);
      g.fillRect(ix - 1, iy + 2, 2, 2);
    }
  }

  private collectOwnedItemIds(): Set<string> {
    const owned = new Set<string>(['item_engraved_tag', 'item_oil_lamp', this.equippedWeaponId]);
    const save = gameServices.activeSave;
    for (const w of save.inventory.weapons) owned.add(w.itemId);
    for (const pickupId of save.worldState.collectedWorldItems) {
      const p = this.level.pickups.find((x) => x.id === pickupId);
      if (p) {
        for (const id of p.itemIds) owned.add(id);
      }
    }
    return owned;
  }

  private openPauseMenu(atBarrel = false): void {
    if (this.isPaused) return;
    this.isPaused = true;
    gameServices.input.setTouchControlsVisible(false);
    gameServices.input.setKeyboardEnabled(false);

    const save = gameServices.activeSave;
    const nearLitBarrel =
      atBarrel ||
      this.barrels.some(
        (b) => b.lit && Math.abs(this.playerX - b.x) <= 44 && Math.abs(this.playerY - b.y) <= 32
      );

    this.pauseOverlay.open({
      engravedName: save.player.engravedName,
      equippedWeaponId: this.equippedWeaponId,
      embers: this.embers,
      maxHp: this.playerMaxHp,
      hpUpgrades: save.player.hpUpgrades ?? 0,
      damageUpgrades: save.player.damageUpgrades ?? 0,
      atBarrel: nearLitBarrel,
      collectedItemIds: this.collectOwnedItemIds(),
      thermosCharges: this.thermosCharges,
      thermosMaxCharges: this.thermosMaxCharges,
      sectorName: this.currentSector?.name ?? 'ESTACIÓN 04 · SECTOR SUR',
      onSelectWeapon: (wid) => {
        this.equippedWeaponId = wid;
        save.player.equippedWeaponId = wid;
        gameServices.saveManager.save(save);
        this.hud.showSavePulse();
      },
      onUpgradeHp: (cost) => {
        if (this.embers < cost) return;
        this.embers -= cost;
        this.playerMaxHp += 15;
        this.playerHp = this.playerMaxHp;
        save.player.embers = this.embers;
        save.player.maxHp = this.playerMaxHp;
        save.player.hp = this.playerHp;
        save.player.hpUpgrades = (save.player.hpUpgrades ?? 0) + 1;
        gameServices.saveManager.save(save);
        gameServices.audio.playSfx('barrel_ignite');
        this.hud.showSavePulse();
        if ((save.player.hpUpgrades + (save.player.damageUpgrades ?? 0)) === 4) {
          this.hud.showBanner(
            'LA RESINA PESA',
            'Cuanto más arde la brasa, más corto se vuelve tu nombre.',
            'memory',
            2600
          );
        }
      },
      onUpgradeDamage: (cost) => {
        if (this.embers < cost) return;
        this.embers -= cost;
        save.player.embers = this.embers;
        save.player.damageUpgrades = (save.player.damageUpgrades ?? 0) + 1;
        this.combat.setDamageMultiplier(1 + save.player.damageUpgrades * 0.1);
        gameServices.saveManager.save(save);
        gameServices.audio.playSfx('parry_success');
        this.hud.showSavePulse();
        if (((save.player.hpUpgrades ?? 0) + save.player.damageUpgrades) === 4) {
          this.hud.showBanner(
            'LA RESINA PESA',
            'Cuanto más arde la brasa, más corto se vuelve tu nombre.',
            'memory',
            2600
          );
        }
      },
      onResume: () => {
        this.isPaused = false;
        gameServices.input.setKeyboardEnabled(true);
        gameServices.input.setTouchControlsVisible(true);
      },
      onReturnTitle: () => {
        this.isPaused = false;
        this.scene.start(SCENE_KEYS.NAME_ENGRAVING);
      }
    });
  }

  private cleanup(): void {
    this.pauseOverlay.close();
    this.debugOverlay.destroy();
    this.isPaused = false;
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleScaleResize, this);
    if (this.quickWeaponHandler && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.quickWeaponHandler);
      this.quickWeaponHandler = null;
    }
    gameServices.input.setTouchControlsVisible(false);

    for (const h of this.hollowedActors) h.destroy();
    for (const c of this.caimanActors) c.destroy();
    for (const m of this.maranaActors) m.destroy();
    for (const a of this.animaActors) a.destroy();
    for (const o of this.crimsonOrbs) o.sprite.destroy();
    for (const t of this.turecoPool) t.sprite.destroy();
    this.maranaActors = [];
    this.animaActors = [];
    this.crimsonOrbs = [];
    this.turecoPool = [];
    this.worldUiGraphics?.destroy();
    this.worldUiGraphics = null;
    this.bossActor?.destroy();

    this.playtestSurvey.close();
    this.fpsText?.destroy();
    this.fpsText = null;
    this.parallax?.destroy();
    this.waterRenderer?.destroy();
    this.lighting?.destroy();
    this.ash?.destroy();
    this.hud?.destroy();
  }
}
