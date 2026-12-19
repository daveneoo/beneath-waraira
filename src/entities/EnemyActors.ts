import Phaser from 'phaser';
import { COMBAT_CONSTANTS, PHYSICS } from '../config/physicsConstants';
import { gameEvents } from '../core/EventBus';
import type { BossStateId, Direction, LevelEnemySpawnDef, Rect } from '../core/Types';
import { HollowedFSM, type HollowedStepContext } from '../fsm/HollowedFSM';
import { RiverFaunaFSM, type RiverFaunaStepContext } from '../fsm/RiverFaunaFSM';
import { PALETTE_INT, RENDER_DEPTHS } from '../rendering/Palette';
import { ANIM_KEYS, TEXTURE_KEYS } from '../rendering/PixelTextureFactory';
import type { CombatTargetEnemy, IncomingEnemyAttack } from '../systems/CombatSystem';
import type { LampLightSystem } from '../systems/LampLightSystem';
import type { EnemyArchetypeSpec } from './GameServices';
import type { PhysicsWorld } from './PhysicsWorld';

export interface PlayerSnapshotForAI {
  x: number;
  y: number;
  facing: Direction;
  alive: boolean;
  crouching: boolean;
  inShallowWater: boolean;
  inWaterOrLowScaffold: boolean;
  isClimbing: boolean;
  activeLadderX: number | null;
  safeBarrelX?: number | null;
}

/**
 * Hollowed (Vaciado) runtime entity tying HollowedFSM to Phaser sprite & AABB physics.
 */
export class HollowedActor {
  public readonly id: string;
  public readonly spawn: LevelEnemySpawnDef;
  public readonly spec: EnemyArchetypeSpec;
  public readonly sprite: Phaser.GameObjects.Sprite;
  public fsm: HollowedFSM;

  public x: number;
  public y: number;
  public vx = 0;
  public vy = 0;
  public hp: number;
  public maxHp: number;
  public poise: number;
  public poiseMax: number;
  public alive = true;
  public hurtFlashMs = 0;

  private readonly patrolMinPx: number;
  private readonly patrolMaxPx: number;
  private readonly spawnX: number;
  private readonly spawnY: number;
  private lastAnimKey = '';
  private lastCtx: HollowedStepContext | null = null;

  constructor(
    scene: Phaser.Scene,
    spawn: LevelEnemySpawnDef,
    spec: EnemyArchetypeSpec,
    tileSize: number
  ) {
    if (spawn.id === 'mini_remachador' || spawn.id === 'mini_campanera') {
      const bell = spawn.id === 'mini_campanera';
      spec = {...spec, name:bell?'La Campanera':'El Remachador', hp:bell?195:245,
        poiseMax:bell?48:72, attackRangePx:bell?76:50, damage:bell?18:27,
        patrolSpeedPx:18, chaseSpeedPx:bell?46:36, telegraphFrames:bell?48:43,
        attackActiveFrames:8, attackRecoveryFrames:bell?52:68, embersReward:85,
        hurtbox:{w:19,h:38}};
    }
    this.id = spawn.id;
    this.spawn = spawn;
    this.spec = spec;
    this.spawnX = (spawn.x + 0.5) * tileSize;
    this.spawnY = (spawn.y + 1) * tileSize;
    this.patrolMinPx = spawn.patrolMinX * tileSize;
    this.patrolMaxPx = (spawn.patrolMaxX + 1) * tileSize;

    this.x = this.spawnX;
    this.y = this.spawnY;
    this.hp = spec.hp;
    this.maxHp = spec.hp;
    this.poise = spec.poiseMax;
    this.poiseMax = spec.poiseMax;

    this.fsm = new HollowedFSM(
      {
        id: spawn.id,
        patrolSpeedPx: spec.patrolSpeedPx,
        chaseSpeedPx: spec.chaseSpeedPx ?? 64,
        attackRangePx: spec.attackRangePx ?? 26,
        leashRangePx: spec.leashRangePx ?? 220,
        telegraphFrames: spec.telegraphFrames ?? 24,
        attackActiveFrames: spec.attackActiveFrames ?? 6,
        attackRecoveryFrames: spec.attackRecoveryFrames ?? 22,
        damage: spec.damage,
        poiseDamage: spec.poiseDamage,
        parryable: spec.parryable,
        parryStaggerFrames: spec.parryStaggerFrames ?? COMBAT_CONSTANTS.PARRY_STAGGER_DURATION_FRAMES,
        poiseBreakStaggerFrames: spec.poiseBreakStaggerFrames ?? 36
      },
      -1
    );

    this.sprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.HOLLOWED_SHEET, 0)
      .setOrigin(0.5, 1)
      .setDepth(RENDER_DEPTHS.ENEMIES);

    if (spawn.id.startsWith('mini_')) this.sprite.setScale(1.32);
    if (spawn.type === 'hollowed_crawler') {
      // El Arrastrado: amenaza baja y encorvada
      this.sprite.setScale(1.04, 0.72);
    } else if (spawn.type === 'hollowed_watcher') {
      // Vigía de Ceniza: silueta más alta y vigilante, sensible a la luz
      this.sprite.setScale(0.96, 1.08);
    }
  }

  public getHurtbox(): Rect {
    const { w, h } = this.spec.hurtbox;
    return { x: this.x - w * 0.5, y: this.y - h, w, h };
  }

  public toCombatTarget(): CombatTargetEnemy {
    return {
      ashBound: this.id==='mini_campanera',
      id: this.id,
      hurtbox: this.getHurtbox(),
      hp: this.hp,
      poise: this.poise,
      poiseMax: this.poiseMax,
      isParriedStaggered: this.fsm.isOpenForRiposte(),
      onParryStaggered: (frames) => {
        if (this.lastCtx) {
          this.fsm.enterParryStagger(this.lastCtx, frames);
        }
      },
      onPoiseBroken: () => {
        if (this.lastCtx) {
          this.fsm.enterPoiseStagger(this.lastCtx);
        }
      }
    };
  }

  public applyHitResult(hpAfter: number, poiseAfter: number, knockbackVx: number, killed: boolean): void {
    this.hp = hpAfter;
    this.poise = poiseAfter;
    this.vx = knockbackVx;
    this.hurtFlashMs = 120;
    if (killed && this.alive) {
      this.alive = false;
      if (this.lastCtx) {
        this.fsm.kill(this.lastCtx);
      }
    }
  }

  public onParried(staggerFrames: number): void {
    if (this.lastCtx) {
      this.fsm.enterParryStagger(this.lastCtx, staggerFrames);
    }
    this.vx = -this.fsm.getFacing() * 75;
    this.hurtFlashMs = 140;
  }

  public update(
    dtSec: number,
    world: PhysicsWorld,
    player: PlayerSnapshotForAI,
    lamp: LampLightSystem
  ): IncomingEnemyAttack | null {
    const dtMs = dtSec * 1000;
    if (this.hurtFlashMs > 0) {
      this.hurtFlashMs = Math.max(0, this.hurtFlashMs - dtMs);
    }

    const ladderRetreatActive =
      this.alive &&
      player.isClimbing &&
      player.activeLadderX !== null &&
      Math.abs(this.x - player.activeLadderX) < 42;

    const ctx: HollowedStepContext = {
      enemyX: this.x,
      enemyY: this.y - 16,
      patrolMinX: this.patrolMinPx,
      patrolMaxX: this.patrolMaxPx,
      playerX: player.x,
      playerY: player.y - 14,
      playerAlive: player.alive && !ladderRetreatActive,
      playerCrouching: player.crouching,
      playerInShallowWater: player.inShallowWater,
      hasLineOfSight: Math.abs(this.x-player.x)<320 && Math.abs(this.y-player.y)<170 && world.hasLineOfSight(this.x, this.y - 16, player.x, player.y - 14),
      lampSystem: lamp,
      dtMs
    };
    this.lastCtx = ctx;

    const out = this.fsm.step(ctx);


    if (out.justAlerted) {
      gameEvents.emit('enemy:alerted', { enemyId: this.id, x: this.x, y: this.y - 18 });
    }

    if (this.alive) {
      let targetVx = out.desiredVelocityX;
      // Fair ladder AI: step back >= 34 px from ladder mouth while player climbs
      if (player.isClimbing && player.activeLadderX !== null) {
        const dxLadder = this.x - player.activeLadderX;
        if (Math.abs(dxLadder) < 34) {
          const awayDir: Direction = dxLadder >= 0 ? 1 : -1;
          targetVx = awayDir * 44;
        } else if (Math.abs(dxLadder) < 42 && Math.sign(targetVx) === -Math.sign(dxLadder)) {
          targetVx = 0;
        }
      }

      // Blend knockback decay with FSM desired velocity
      if (Math.abs(this.vx - targetVx) > 4) {
        const decel = COMBAT_CONSTANTS.KNOCKBACK_DECAY_PX * dtSec;
        if (this.vx > targetVx) {
          this.vx = Math.max(targetVx, this.vx - decel);
        } else {
          this.vx = Math.min(targetVx, this.vx + decel);
        }
      } else {
        this.vx = targetVx;
      }

      // Prevent walking off deep water ledges
      if (Math.abs(this.vx) > 2) {
        const probeX = this.x + Math.sign(this.vx) * 10;
        if (!world.hasGroundAhead(probeX, this.y)) {
          this.vx = 0;
        }
      }

      this.vy = Math.min(PHYSICS.MAX_FALL_SPEED_PX, this.vy + PHYSICS.GRAVITY_FALL_PX * dtSec);
      const moved = world.moveBody({
        x: this.x,
        y: this.y,
        vx: this.vx,
        vy: this.vy,
        w: this.spec.hurtbox.w,
        h: this.spec.hurtbox.h,
        dtSec
      });
      this.x = moved.x;
      this.y = moved.y;
      this.vx = moved.vx;
      this.vy = moved.vy;
    }

    this.syncVisuals(out.canonicalState, out.facing, out.parriedOpenForRiposte);

    if (!this.alive || !out.attackActive || ladderRetreatActive) {
      return null;
    }

    // The guardian pulses extend to both sides, but the low stomp can be jumped.
    if(this.id.startsWith('mini_')) {
      const bell=this.id==='mini_campanera';
      const radius=bell?(lamp.isOn()?52:82):54;
      return {attackerId:this.id,swingId:out.attackSwingId,originX:this.x,
        hitbox:{x:this.x-radius,y:this.y-(bell?33:10),w:radius*2,h:bell?33:10},
        damage:this.spec.damage,poiseDamage:this.spec.poiseDamage,parryable:bell};
    }
    // Tighter enemy attack hitbox (-4 px margin) for zero phantom hits
    const reach = Math.max(12, (this.spec.attackRangePx ?? 26) - 4);
    const hitbox: Rect = {
      x: out.facing === 1 ? this.x + 2 : this.x - reach - 2,
      y: this.y - 24,
      w: reach,
      h: 18
    };

    return {
      attackerId: this.id,
      swingId: out.attackSwingId,
      hitbox,
      originX: this.x,
      damage: this.spec.damage,
      poiseDamage: this.spec.poiseDamage,
      parryable: this.spec.parryable
    };
  }

  public respawn(): void {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.poise = this.poiseMax;
    this.alive = true;
    this.hurtFlashMs = 0;
    this.lastAnimKey = '';
    this.fsm = new HollowedFSM(this.fsm.getConfig(), -1);
    this.sprite.setAlpha(1).clearTint().setVisible(true);
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
  }

  public destroy(): void {
    this.sprite.destroy();
  }

  private syncVisuals(state: string, facing: Direction, parriedOpen: boolean): void {
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setFlipX(facing === -1);

    let animKey: string = ANIM_KEYS.HOLLOWED_TRANCE;
    switch (state) {
      case 'Chase':
      case 'Alert':
        animKey = ANIM_KEYS.HOLLOWED_WALK;
        break;
      case 'Telegraph':
        animKey = ANIM_KEYS.HOLLOWED_TELEGRAPH;
        break;
      case 'Attack':
        animKey = ANIM_KEYS.HOLLOWED_ATTACK;
        break;
      case 'Staggered':
        animKey = ANIM_KEYS.HOLLOWED_STAGGERED;
        break;
      case 'Dead':
        animKey = ANIM_KEYS.HOLLOWED_DEAD;
        break;
      default:
        animKey = ANIM_KEYS.HOLLOWED_TRANCE;
    }

    if(this.id==='mini_remachador'||this.id==='mini_campanera') animKey=this.id+'_'+animKey;
    if (animKey !== this.lastAnimKey) {
      this.lastAnimKey = animKey;
      this.sprite.play(animKey, true);
    }

    if (this.hurtFlashMs > 0) {
      this.sprite.setTintFill(PALETTE_INT.SPARK_CORE);
    } else if (parriedOpen) {
      this.sprite.setTint(PALETTE_INT.FIRE_GOLD);
    } else if (state === 'Telegraph') {
      this.sprite.setTint(PALETTE_INT.BONE_PALE);
    } else {
      this.sprite.clearTint();
    }

    this.sprite.setAlpha(this.alive ? 1 : 0.45);
    if(this.alive && this.id.startsWith('mini_') && this.hurtFlashMs<=0) {
      if(state!=='Telegraph') this.sprite.setTint(this.id==='mini_campanera'?0xe3a8ff:0xffb773);
      if(this.id==='mini_campanera' && state==='Telegraph') this.sprite.setAlpha(.15);
    }
  }
}

/**
 * River Fauna (Baba / Pale Caiman) swimming inside cross-section deep water volumes.
 */
export class RiverFaunaActor {
  public readonly id: string;
  public readonly spawn: LevelEnemySpawnDef;
  public readonly spec: EnemyArchetypeSpec;
  public readonly sprite: Phaser.GameObjects.Sprite;
  public fsm: RiverFaunaFSM;

  public x: number;
  public y: number;
  public hp: number;
  public maxHp: number;
  public poise: number;
  public poiseMax: number;
  public alive = true;
  public hurtFlashMs = 0;

  private readonly patrolMinPx: number;
  private readonly patrolMaxPx: number;
  private readonly waterSurfaceY: number;
  private readonly patrolDepthY: number;
  private readonly spawnX: number;
  private readonly spawnY: number;
  private lastAnimKey = '';

  constructor(
    scene: Phaser.Scene,
    spawn: LevelEnemySpawnDef,
    spec: EnemyArchetypeSpec,
    tileSize: number,
    waterSurfaceY: number
  ) {
    this.id = spawn.id;
    this.spawn = spawn;
    this.spec = spec;
    this.spawnX = (spawn.x + 0.5) * tileSize;
    this.spawnY = (spawn.y + 0.5) * tileSize;
    this.patrolMinPx = spawn.patrolMinX * tileSize;
    this.patrolMaxPx = (spawn.patrolMaxX + 1) * tileSize;
    this.waterSurfaceY = waterSurfaceY;
    this.patrolDepthY = Math.max(waterSurfaceY + 26, this.spawnY);

    this.x = this.spawnX;
    this.y = this.patrolDepthY;
    this.hp = spec.hp;
    this.maxHp = spec.hp;
    this.poise = spec.poiseMax;
    this.poiseMax = spec.poiseMax;

    this.fsm = new RiverFaunaFSM(
      {
        id: spawn.id,
        patrolSpeedPx: spec.patrolSpeedPx,
        trackSpeedPx: spec.trackSpeedPx ?? 46,
        ambushTriggerRangePx: spec.ambushTriggerRangePx ?? 42,
        ambushWarnMs: spec.ambushWarnMs ?? 450,
        photophobiaExtraMs: spec.photophobiaExtraMs ?? 180,
        lungeSpeedPx: spec.lungeSpeedPx ?? 165,
        lungeDurationFrames: spec.lungeDurationFrames ?? 16,
        submergeFrames: spec.submergeFrames ?? 28,
        cooldownFrames: spec.cooldownFrames ?? 72,
        damage: spec.damage,
        poiseDamage: spec.poiseDamage
      },
      1
    );

    this.sprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.CAIMAN_SHEET, 0)
      .setOrigin(0.5, 0.5)
      .setDepth(RENDER_DEPTHS.WATER_FAUNA);
  }

  public getHurtbox(): Rect {
    const { w, h } = this.spec.hurtbox;
    return { x: this.x - w * 0.5, y: this.y - h * 0.5, w, h };
  }

  public toCombatTarget(): CombatTargetEnemy {
    return {
      id: this.id,
      hurtbox: this.getHurtbox(),
      hp: this.hp,
      poise: this.poise,
      poiseMax: this.poiseMax,
      isParriedStaggered: false
    };
  }

  public applyHitResult(hpAfter: number, poiseAfter: number, killed: boolean): void {
    this.hp = hpAfter;
    this.poise = poiseAfter;
    this.hurtFlashMs = 120;
    if (killed) {
      this.alive = false;
      this.sprite.setVisible(false);
    }
  }

  public update(
    dtSec: number,
    player: PlayerSnapshotForAI,
    lamp: LampLightSystem,
    onSplash?: (x: number, y: number, intensity: number) => void
  ): IncomingEnemyAttack | null {
    if (!this.alive) {
      return null;
    }

    const dtMs = dtSec * 1000;
    if (this.hurtFlashMs > 0) {
      this.hurtFlashMs = Math.max(0, this.hurtFlashMs - dtMs);
    }

    const ctx: RiverFaunaStepContext = {
      faunaX: this.x,
      faunaY: this.y,
      waterSurfaceY: this.waterSurfaceY,
      patrolMinX: this.patrolMinPx,
      patrolMaxX: this.patrolMaxPx,
      playerX: player.x,
      playerY: player.y,
      playerFacing: player.facing,
      playerAlive: player.alive,
      playerInWaterOrLowScaffold: player.inWaterOrLowScaffold,
      lampSystem: lamp,
      dtMs
    };

    const out = this.fsm.step(ctx);

    if (out.ambushWarnJustStarted) {
      gameEvents.emit('fauna:ambushWarn', { faunaId: this.id, x: this.x, y: this.waterSurfaceY });
      onSplash?.(this.x, this.waterSurfaceY, 1.0);
    }

    this.x += out.desiredVelocityX * dtSec;
    this.x = Math.max(this.patrolMinPx, Math.min(this.patrolMaxPx, this.x));

    if (out.desiredVelocityY !== 0) {
      this.y += out.desiredVelocityY * dtSec;
    } else if (out.state === 'SubmergedPatrol') {
      // Gently drift back to patrol depth
      this.y += (this.patrolDepthY - this.y) * Math.min(1, dtSec * 3);
    }
    this.y = Math.max(this.waterSurfaceY - 26, Math.min(this.patrolDepthY + 12, this.y));

    if (out.state === 'Lunge' && this.fsm.getFramesInState() === 1) {
      onSplash?.(this.x, this.waterSurfaceY, 1.4);
    }

    // Visuals: pale silhouette visible through water cross-section (more legible with lamp ON)
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setFlipX(out.facing === -1);
    this.sprite.setDepth(
      out.state === 'Lunge' ? RENDER_DEPTHS.ENEMIES : RENDER_DEPTHS.WATER_FAUNA
    );
    this.sprite.setAlpha(out.visibleToPlayer ? 0.94 : 0.32);

    const animKey =
      out.state === 'Lunge'
        ? ANIM_KEYS.CAIMAN_LUNGE
        : out.state === 'SurfaceAmbush'
          ? ANIM_KEYS.CAIMAN_AMBUSH
          : ANIM_KEYS.CAIMAN_SWIM;
    if (animKey !== this.lastAnimKey) {
      this.lastAnimKey = animKey;
      this.sprite.play(animKey, true);
    }

    if (this.hurtFlashMs > 0) {
      this.sprite.setTintFill(PALETTE_INT.SPARK_CORE);
    } else {
      this.sprite.clearTint();
    }

    if (!out.attackActive) {
      return null;
    }

    const hb = this.getHurtbox();
    return {
      attackerId: this.id,
      swingId: out.attackSwingId,
      hitbox: {
        x: hb.x + 2,
        y: hb.y + 2,
        w: Math.max(8, hb.w - 4),
        h: Math.max(8, hb.h - 4)
      },
      originX: this.x,
      damage: this.spec.damage,
      poiseDamage: this.spec.poiseDamage,
      parryable: false
    };
  }

  public respawn(): void {
    this.x = this.spawnX;
    this.y = this.patrolDepthY;
    this.hp = this.maxHp;
    this.poise = this.poiseMax;
    this.alive = true;
    this.hurtFlashMs = 0;
    this.lastAnimKey = '';
    this.fsm = new RiverFaunaFSM(this.fsm.getConfig(), 1);
    this.sprite.setVisible(true).setAlpha(0.32).clearTint();
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}

export interface SilbonBossCallbacks {
  onWhistleSafe?: (x: number, y: number) => void;
  onWhistleAmbushStart?: (x: number, y: number, ambushX: number) => void;
  onWhistleAmbushReappear?: (x: number, y: number) => void;
  onWhistleAmbushCountered?: (x: number, y: number) => void;
  onBoneCountStart?: (x: number, y: number) => void;
  onBoneCountClack?: (x: number, y: number) => void;
  onBoneCountShockwave?: (x: number, y: number) => void;
  onBoneShrapnel?: (x: number, y: number, facing: Direction) => void;
  onBoneSackSlam?: (x: number, y: number) => void;
  onBoneRattle?: (x: number, y: number) => void;
  onEmberTrail?: (x: number, y: number) => void;
  onSummonTureco?: (spawnX: number, y: number, dir: Direction) => void;
  onPhase2Entered?: () => void;
  onPhase3Entered?: () => void;
}

type SilbonMoveKind =
  | 'bone_sack_sweep'
  | 'gaunt_claw_reach'
  | 'bone_shrapnel'
  | 'bone_count'
  | 'whistle_far_safe'
  | 'inverted_whistle_ambush'
  | 'bone_sack_slam'
  | 'ember_lash_combo';

/**
 * Final Boss of Ceniza en el Valle: EL SILBÓN (3-Phase Soulslike Boss).
 * Phase 1 (100-65%): El Peso del Saco — heavy sweeps, bone shrapnel, Bone Counting ritual (interrupt with Heavy!).
 * Phase 2 (65-30%): El Silbido Invertido — Do-Si whistle paradox + 3 visual cues + Lamp-OFF counterplay.
 * Phase 3 (30-0%): Ceniza del Mandador — fiery lash combos + spectral Tureco hounds.
 */
export class MachinistBossActor {
  public readonly id: string;
  public readonly name: string;
  public readonly phase3Name: string;
  public readonly spec: EnemyArchetypeSpec;
  public readonly sprite: Phaser.GameObjects.Sprite;

  public x: number;
  public y: number;
  public vx = 0;
  public vy = 0;
  public facing: Direction = -1;
  public hp: number;
  public maxHp: number;
  public poise: number;
  public poiseMax: number;
  public phase: 1 | 2 | 3 = 1;
  public state: BossStateId = 'Dormant';
  public alive = true;
  public hurtFlashMs = 0;

  private readonly arenaMinX: number;
  private readonly arenaMaxX: number;
  private readonly spawnX: number;
  private readonly spawnY: number;

  private framesInState = 0;
  private staggerFramesRemaining = 0;
  private parriedStagger = false;
  private swingId = 0;
  private currentMove: SilbonMoveKind = 'bone_sack_sweep';
  private ambushTeleported = false;
  private ambushTargetX = 0;
  private slamVfxTriggered = false;
  private shrapnelTriggered = false;
  private attackCounter = 0;
  private turecoCooldownFrames = 0;
  private lastAnimKey = '';

  constructor(
    scene: Phaser.Scene,
    spawn: LevelEnemySpawnDef,
    spec: EnemyArchetypeSpec,
    tileSize: number,
    alreadyDefeated: boolean
  ) {
    this.id = spawn.id;
    this.name = spec.name;
    this.phase3Name =
      (spec as EnemyArchetypeSpec & { phase3Name?: string }).phase3Name ??
      'EL SILBÓN, CENIZA DEL MANDADOR';
    this.spec = spec;
    this.spawnX = (spawn.x + 0.5) * tileSize;
    this.spawnY = (spawn.y + 1) * tileSize;
    this.arenaMinX = spawn.patrolMinX * tileSize;
    this.arenaMaxX = (spawn.patrolMaxX + 1) * tileSize;

    this.x = this.spawnX;
    this.y = this.spawnY;
    this.hp = alreadyDefeated ? 0 : spec.hp;
    this.maxHp = spec.hp;
    this.poise = spec.poiseMax;
    this.poiseMax = spec.poiseMax;
    this.alive = !alreadyDefeated;
    this.state = alreadyDefeated ? 'Dead' : 'Dormant';

    this.sprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.BOSS_EL_SILBON_SHEET, 0)
      .setOrigin(0.5, 1)
      .setDepth(RENDER_DEPTHS.ENEMIES)
      .setVisible(!alreadyDefeated);
  }

  public getDisplayName(): string {
    return this.phase === 3 ? this.phase3Name : this.name;
  }

  public isCountingBones(): boolean {
    return this.alive && this.state === 'Telegraph' && this.currentMove === 'bone_count';
  }

  public recoilFromTureco(dir: Direction): void {
    if (!this.alive || this.state === 'Dead' || this.state === 'PhaseTransition') return;
    this.vx = dir * 55;
    this.hurtFlashMs = 100;
  }

  public activate(): void {
    if (!this.alive || this.state !== 'Dormant') {
      return;
    }
    this.transitionTo('Idle');
    gameEvents.emit('boss:started', { bossId: this.id, name: this.name });
  }

  public isEngaged(): boolean {
    return this.alive && this.state !== 'Dormant' && this.state !== 'Dead';
  }

  public isOpenForRiposte(): boolean {
    return this.state === 'Staggered' && this.parriedStagger && this.staggerFramesRemaining > 0;
  }

  public getHurtbox(): Rect {
    const { w, h } = this.spec.hurtbox;
    return { x: this.x - w * 0.5, y: this.y - h, w, h };
  }

  public toCombatTarget(): CombatTargetEnemy {
    return {
      ashBound: true,
      id: this.id,
      hurtbox: this.getHurtbox(),
      hp: this.hp,
      poise: this.poise,
      poiseMax: this.poiseMax,
      isParriedStaggered: this.isOpenForRiposte(),
      onParryStaggered: (frames) => this.onParried(frames),
      onPoiseBroken: () => {
        if (this.alive && this.state !== 'PhaseTransition') {
          this.parriedStagger = false;
          this.staggerFramesRemaining = this.spec.poiseBreakStaggerFrames ?? 48;
          this.transitionTo('Staggered');
        }
      }
    };
  }

  public onParried(staggerFrames: number): void {
    if (!this.alive) return;
    this.parriedStagger = true;
    this.staggerFramesRemaining = staggerFrames;
    this.vx = -this.facing * 50;
    this.hurtFlashMs = 150;
    this.transitionTo('Staggered');
  }

  public applyHitResult(
    hpAfter: number,
    poiseAfter: number,
    knockbackVx: number,
    killed: boolean,
    isHeavyAttack = false
  ): void {
    const wasCounting = this.isCountingBones();
    this.hp = hpAfter;
    this.poise = poiseAfter;
    this.vx = knockbackVx * 0.45;
    this.hurtFlashMs = 110;

    if (killed && this.alive) {
      this.alive = false;
      this.transitionTo('Dead');
      gameEvents.emit('boss:defeated', { bossId: this.id });
      return;
    }

    // Interrupting Bone Count with a Heavy Attack staggers El Silbón for critical Riposte!
    if (wasCounting && isHeavyAttack) {
      this.onParried(96);
    }

    const specExt = this.spec as EnemyArchetypeSpec & {
      phase2Threshold?: number;
      phase3HpRatio?: number;
    };
    const p2Ratio = specExt.phase2Threshold ?? 0.65;
    const p3Ratio = specExt.phase3HpRatio ?? 0.3;

    if (this.phase === 1 && this.hp <= this.maxHp * p2Ratio) {
      this.phase = 2;
      this.transitionTo('PhaseTransition');
      gameEvents.emit('boss:phaseChanged', { bossId: this.id, phase: 2 });
    } else if (this.phase === 2 && this.hp <= this.maxHp * p3Ratio) {
      this.phase = 3;
      this.turecoCooldownFrames = 60;
      this.transitionTo('PhaseTransition');
    }
  }

  public resetEncounter(): void {
    if (!this.alive) return;
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.poise = this.poiseMax;
    this.phase = 1;
    this.facing = -1;
    this.parriedStagger = false;
    this.staggerFramesRemaining = 0;
    this.transitionTo('Dormant');
  }

  public update(
    dtSec: number,
    world: PhysicsWorld,
    player: PlayerSnapshotForAI,
    callbacks?: SilbonBossCallbacks,
    playerLampOn = true
  ): IncomingEnemyAttack | null {
    const dtMs = dtSec * 1000;
    if (this.hurtFlashMs > 0) {
      this.hurtFlashMs = Math.max(0, this.hurtFlashMs - dtMs);
    }
    if (this.turecoCooldownFrames > 0) {
      this.turecoCooldownFrames -= 1;
    }

    this.framesInState += 1;
    let desiredVx = 0;
    let attackActive = false;

    const dx = player.x - this.x;
    const distX = Math.abs(dx);
    const attackRange = this.spec.attackRangePx ?? 50;

    const getMoveTimings = (): { telegraph: number; active: number; recovery: number } => {
      switch (this.currentMove) {
        case 'gaunt_claw_reach':
          return { telegraph: 22, active: 6, recovery: 20 };
        case 'bone_shrapnel':
          return { telegraph: 26, active: 6, recovery: 22 };
        case 'bone_count':
          return { telegraph: 156, active: 8, recovery: 28 }; // 2.6s kneel counting
        case 'whistle_far_safe':
          return { telegraph: 70, active: 0, recovery: 12 }; // Safe heal window
        case 'inverted_whistle_ambush':
          return { telegraph: 42, active: 6, recovery: 24 };
        case 'bone_sack_slam':
          return { telegraph: 30, active: 8, recovery: 28 };
        case 'ember_lash_combo':
          return { telegraph: 18, active: 10, recovery: 20 };
        case 'bone_sack_sweep':
        default:
          return { telegraph: 28, active: 8, recovery: 24 };
      }
    };

    const timings = getMoveTimings();

    if (this.alive) {
      // Phase 3: periodically summon Spectral Tureco Hounds running across the arena floor
      if (this.phase === 3 && this.isEngaged() && player.alive && this.turecoCooldownFrames <= 0) {
        this.turecoCooldownFrames = 260;
        const fromLeft = this.x > (this.arenaMinX + this.arenaMaxX) * 0.5;
        const spawnX = fromLeft ? this.arenaMinX + 8 : this.arenaMaxX - 8;
        callbacks?.onSummonTureco?.(spawnX, this.y, fromLeft ? 1 : -1);
      }

      switch (this.state) {
        case 'Dormant':
          this.facing = dx >= 0 ? 1 : -1;
          break;
        case 'Idle':
          this.facing = dx >= 0 ? 1 : -1;
          if (player.alive && this.framesInState >= (this.phase === 3 ? 14 : 20)) {
            if (this.phase === 2 && distX > attackRange + 20) {
              this.transitionTo('Telegraph');
            } else {
              this.transitionTo(distX <= attackRange + 16 ? 'Telegraph' : 'Advance');
            }
          }
          break;
        case 'Advance':
          this.facing = dx >= 0 ? 1 : -1;
          desiredVx =
            this.facing *
            ((this.spec.chaseSpeedPx ?? 72) * (this.phase === 3 ? 1.28 : this.phase === 2 ? 1.12 : 1));
          if (this.framesInState % 24 === 1) {
            callbacks?.onBoneRattle?.(this.x, this.y);
          }
          if (this.phase === 3 && this.framesInState % 8 === 0) {
            callbacks?.onEmberTrail?.(this.x, this.y - 26);
          }
          if (!player.alive) {
            this.transitionTo('Idle');
          } else if (distX <= attackRange) {
            this.transitionTo('Telegraph');
          }
          break;
        case 'Telegraph':
          if (this.framesInState === 1) {
            this.facing = dx >= 0 ? 1 : -1;
            this.attackCounter += 1;
            this.ambushTeleported = false;
            this.slamVfxTriggered = false;
            this.shrapnelTriggered = false;

            if (this.phase === 1) {
              const slot = this.attackCounter % 4;
              this.currentMove =
                slot === 0
                  ? 'bone_count'
                  : slot === 2
                    ? 'bone_shrapnel'
                    : slot === 1
                      ? 'bone_sack_sweep'
                      : 'gaunt_claw_reach';
            } else if (this.phase === 2) {
              const slot = this.attackCounter % 3;
              this.currentMove =
                slot === 1
                  ? 'inverted_whistle_ambush'
                  : slot === 2
                    ? 'whistle_far_safe'
                    : 'bone_sack_sweep';
            } else {
              const slot = this.attackCounter % 3;
              this.currentMove =
                slot === 1
                  ? 'ember_lash_combo'
                  : slot === 2
                    ? 'bone_sack_slam'
                    : 'inverted_whistle_ambush';
            }

            if (this.currentMove === 'bone_count') {
              callbacks?.onBoneCountStart?.(this.x, this.y);
            } else if (this.currentMove === 'whistle_far_safe') {
              callbacks?.onWhistleSafe?.(this.x, this.y - 44);
            } else if (this.currentMove === 'inverted_whistle_ambush') {
              this.ambushTargetX = Math.max(
                this.arenaMinX + 16,
                Math.min(this.arenaMaxX - 16, player.x - player.facing * 34)
              );
              callbacks?.onWhistleAmbushStart?.(this.x, this.y - 36, this.ambushTargetX);
            } else {
              callbacks?.onBoneRattle?.(this.x, this.y - 24);
            }
          }

          if (this.currentMove === 'bone_count' && this.framesInState % 36 === 10) {
            callbacks?.onBoneCountClack?.(this.x, this.y - 10);
          }

          if (this.currentMove === 'whistle_far_safe') {
            // Backs away slowly while whistling loudly (clear safe healing window)
            desiredVx = -this.facing * 32;
          }

          if (
            this.currentMove === 'inverted_whistle_ambush' &&
            !this.ambushTeleported &&
            this.framesInState >= 24
          ) {
            this.ambushTeleported = true;
            this.x = this.ambushTargetX;
            this.facing = player.x >= this.x ? 1 : -1;

            // Tactical Counterplay: turning the Lamp OFF during the whispered whistle foils the ambush!
            if (!playerLampOn) {
              callbacks?.onWhistleAmbushCountered?.(this.x, this.y - 28);
              this.onParried(72);
              break;
            }
            callbacks?.onWhistleAmbushReappear?.(this.x, this.y - 28);
          }

          if (this.framesInState >= timings.telegraph) {
            if (this.currentMove === 'whistle_far_safe') {
              this.transitionTo('Idle');
            } else {
              this.swingId += 1;
              this.transitionTo('Attack');
            }
          }
          break;
        case 'Attack':
          if (this.framesInState <= timings.active) {
            attackActive = true;
            if (this.currentMove === 'bone_sack_slam' && !this.slamVfxTriggered) {
              this.slamVfxTriggered = true;
              callbacks?.onBoneSackSlam?.(this.x + this.facing * 26, this.y);
            } else if (this.currentMove === 'bone_count' && !this.slamVfxTriggered) {
              this.slamVfxTriggered = true;
              callbacks?.onBoneCountShockwave?.(this.x, this.y);
            } else if (this.currentMove === 'bone_shrapnel' && !this.shrapnelTriggered) {
              this.shrapnelTriggered = true;
              callbacks?.onBoneShrapnel?.(this.x + this.facing * 18, this.y - 24, this.facing);
            } else if (this.currentMove === 'ember_lash_combo' && this.framesInState % 2 === 0) {
              callbacks?.onEmberTrail?.(this.x + this.facing * 32, this.y - 28);
            }
            desiredVx =
              this.facing *
              (this.currentMove === 'bone_sack_slam' || this.currentMove === 'bone_count'
                ? 24
                : this.currentMove === 'ember_lash_combo'
                  ? 96
                  : this.currentMove === 'inverted_whistle_ambush'
                    ? 84
                    : 52);
          }
          if (this.framesInState >= timings.active + timings.recovery) {
            this.transitionTo('Idle');
          }
          break;
        case 'PhaseTransition':
          if (this.framesInState === 1) {
            if (this.phase === 2) {
              callbacks?.onPhase2Entered?.();
            } else if (this.phase === 3) {
              callbacks?.onPhase3Entered?.();
            }
          }
          if (this.phase === 3 && this.framesInState % 4 === 0) {
            callbacks?.onEmberTrail?.(this.x, this.y - 36);
          }
          if (this.framesInState >= 48) {
            this.transitionTo('Advance');
          }
          break;
        case 'Staggered':
          this.staggerFramesRemaining -= 1;
          if (this.staggerFramesRemaining <= 0) {
            this.parriedStagger = false;
            this.transitionTo('Idle');
          }
          break;
        case 'Dead':
          break;
      }

      const decel = COMBAT_CONSTANTS.KNOCKBACK_DECAY_PX * dtSec;
      if (Math.abs(this.vx - desiredVx) > 4) {
        this.vx += Math.sign(desiredVx - this.vx) * Math.min(decel, Math.abs(desiredVx - this.vx));
      } else {
        this.vx = desiredVx;
      }

      this.vy = Math.min(PHYSICS.MAX_FALL_SPEED_PX, this.vy + PHYSICS.GRAVITY_FALL_PX * dtSec);
      const moved = world.moveBody({
        x: this.x,
        y: this.y,
        vx: this.vx,
        vy: this.vy,
        w: this.spec.hurtbox.w,
        h: this.spec.hurtbox.h,
        dtSec
      });
      this.x = Math.max(this.arenaMinX, Math.min(this.arenaMaxX, moved.x));
      this.y = moved.y;
      this.vx = moved.vx;
      this.vy = moved.vy;
    }

    this.syncVisuals();

    if (!this.alive || !attackActive) {
      return null;
    }

    if (this.currentMove === 'bone_count') {
      const shockW = 180;
      return {
        attackerId: this.id,
        swingId: this.swingId,
        hitbox: { x: this.x - shockW * 0.5, y: this.y - 44, w: shockW, h: 44 },
        originX: this.x,
        damage: 34,
        poiseDamage: 55,
        parryable: false
      };
    }

    if (this.currentMove === 'bone_sack_slam') {
      const shockW = 128;
      return {
        attackerId: this.id,
        swingId: this.swingId,
        hitbox: {
          x: this.x + this.facing * 18 - shockW * 0.5,
          y: this.y - 38,
          w: shockW,
          h: 38
        },
        originX: this.x,
        damage: this.spec.phase2EmberSlamDamage ?? 46,
        poiseDamage: 60,
        parryable: false
      };
    }

    if (this.currentMove === 'bone_shrapnel') {
      const coneW = 92;
      return {
        attackerId: this.id,
        swingId: this.swingId,
        hitbox: {
          x: this.facing === 1 ? this.x + 8 : this.x - coneW - 8,
          y: this.y - 42,
          w: coneW,
          h: 36
        },
        originX: this.x,
        damage: 24,
        poiseDamage: 22,
        parryable: true
      };
    }

    const rawReach =
      this.currentMove === 'ember_lash_combo'
        ? 56
        : this.currentMove === 'bone_sack_sweep'
          ? 52
          : this.currentMove === 'gaunt_claw_reach'
            ? 46
            : 42;
    const reach = Math.max(20, rawReach - 4);
    const dmg =
      this.currentMove === 'ember_lash_combo'
        ? 38
        : this.currentMove === 'gaunt_claw_reach'
          ? 28
          : this.currentMove === 'inverted_whistle_ambush'
            ? 34
            : 34;

    return {
      attackerId: this.id,
      swingId: this.swingId,
      hitbox: {
        x: this.facing === 1 ? this.x - 2 : this.x - reach + 2,
        y: this.y - 50,
        w: reach,
        h: 44
      },
      originX: this.x,
      damage: dmg,
      poiseDamage: this.spec.poiseDamage,
      parryable: true
    };
  }

  public destroy(): void {
    this.sprite.destroy();
  }

  private transitionTo(next: BossStateId): void {
    this.state = next;
    this.framesInState = 0;
  }

  private syncVisuals(): void {
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y));
    this.sprite.setFlipX(this.facing === -1);

    let animKey: string = ANIM_KEYS.EL_SILBON_IDLE;
    switch (this.state) {
      case 'Advance':
        animKey = ANIM_KEYS.EL_SILBON_WALK;
        break;
      case 'Telegraph':
        animKey =
          this.currentMove === 'bone_count'
            ? ANIM_KEYS.EL_SILBON_COUNT_BONES
            : ANIM_KEYS.EL_SILBON_TELEGRAPH;
        break;
      case 'Attack':
        animKey =
          this.phase === 3 ? ANIM_KEYS.EL_SILBON_PHASE3_ATTACK : ANIM_KEYS.EL_SILBON_ATTACK;
        break;
      case 'PhaseTransition':
        animKey = this.phase === 3 ? ANIM_KEYS.EL_SILBON_PHASE3 : ANIM_KEYS.EL_SILBON_PHASE2;
        break;
      case 'Staggered':
        animKey = ANIM_KEYS.EL_SILBON_STAGGERED;
        break;
      case 'Dead':
        animKey = ANIM_KEYS.EL_SILBON_DEAD;
        break;
      default:
        animKey = this.phase === 3 ? ANIM_KEYS.EL_SILBON_PHASE3 : ANIM_KEYS.EL_SILBON_IDLE;
    }

    if (animKey !== this.lastAnimKey) {
      this.lastAnimKey = animKey;
      this.sprite.play(animKey, true);
    }

    // Supernatural stretching in Phase 2 & 3
    this.sprite.setScale(1, this.phase >= 2 ? 1.07 : 1);

    if (this.hurtFlashMs > 0) {
      this.sprite.setTintFill(PALETTE_INT.SPARK_CORE);
    } else if (this.isOpenForRiposte()) {
      this.sprite.setTint(PALETTE_INT.FIRE_GOLD);
    } else if (this.currentMove === 'bone_count' && this.state === 'Telegraph') {
      this.sprite.setTint(PALETTE_INT.BONE_PALE);
    } else if (this.phase === 3 && this.alive) {
      this.sprite.setTint(0xffcbb0);
    } else if (this.state === 'Telegraph' && this.currentMove === 'bone_sack_slam') {
      this.sprite.setTint(PALETTE_INT.LAMP_AMBER);
    } else if (this.phase === 2 && this.alive) {
      this.sprite.setTint(0xdce6ea);
    } else {
      this.sprite.clearTint();
    }

    const vanishedForAmbush =
      this.state === 'Telegraph' &&
      this.currentMove === 'inverted_whistle_ambush' &&
      !this.ambushTeleported;
    this.sprite.setAlpha(!this.alive ? 0.5 : vanishedForAmbush ? 0.14 : 1);
  }
}

/**
 * La Maraña (Melee Arácnido — Imagen 2):
 * Patrulla baja y rápida de cables/sombras con reflejo en el suelo húmedo.
 * Intensifica brillo rojo 0.4s antes de embestir.
 */
export class MaranaActor {
  public readonly id: string;
  public readonly sprite: Phaser.GameObjects.Sprite;
  public readonly reflectionSprite: Phaser.GameObjects.Sprite;
  public x: number;
  public y: number;
  public vx = 0;
  public hp = 68;
  public maxHp = 68;
  public poise = 20;
  public poiseMax = 20;
  public alive = true;
  public hurtFlashMs = 0;
  public readonly isElite = false;

  private readonly minX: number;
  private readonly maxX: number;
  private facing: Direction = -1;
  private mode: 'patrol' | 'telegraph' | 'lunge' | 'recover' | 'staggered' | 'dead' = 'patrol';
  private timerMs = 0;
  private swingId = 500;
  private lastAnimKey = '';

  constructor(scene: Phaser.Scene, spawn: LevelEnemySpawnDef, tileSize: number) {
    this.id = spawn.id;
    this.x = (spawn.x + 0.5) * tileSize;
    this.y = (spawn.y + 1) * tileSize;
    this.minX = spawn.patrolMinX * tileSize;
    this.maxX = (spawn.patrolMaxX + 1) * tileSize;

    this.reflectionSprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.MARANA_SHEET, 0)
      .setOrigin(0.5, 0)
      .setFlipY(true)
      .setAlpha(0.28)
      .setDepth(RENDER_DEPTHS.ENEMIES - 1);

    this.sprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.MARANA_SHEET, 0)
      .setOrigin(0.5, 1)
      .setDepth(RENDER_DEPTHS.ENEMIES);
  }

  public isTelegraphing(): boolean {
    return this.alive && this.mode === 'telegraph';
  }

  public getHurtbox(): Rect {
    return { x: this.x - 14, y: this.y - 20, w: 28, h: 20 };
  }

  public toCombatTarget(): CombatTargetEnemy {
    return {
      id: this.id,
      hurtbox: this.getHurtbox(),
      hp: this.hp,
      poise: this.poise,
      poiseMax: this.poiseMax,
      isParriedStaggered: this.mode === 'staggered',
      onParryStaggered: (frames) => this.onParried(frames),
      onPoiseBroken: () => {
        this.mode = 'staggered';
        this.timerMs = 650;
      }
    };
  }

  public applyHitResult(hpAfter: number, poiseAfter: number, knockbackVx: number, killed: boolean): void {
    this.hp = hpAfter;
    this.poise = poiseAfter;
    this.vx = knockbackVx;
    this.hurtFlashMs = 120;
    if (killed && this.alive) {
      this.alive = false;
      this.mode = 'dead';
      this.reflectionSprite.setAlpha(0.12);
    }
  }

  public onParried(staggerFrames: number): void {
    this.mode = 'staggered';
    this.timerMs = (staggerFrames / 60) * 1000;
    this.vx = -this.facing * 90;
    this.hurtFlashMs = 150;
  }

  public update(dtSec: number, player: PlayerSnapshotForAI): IncomingEnemyAttack | null {
    const dtMs = dtSec * 1000;
    if (this.hurtFlashMs > 0) this.hurtFlashMs = Math.max(0, this.hurtFlashMs - dtMs);

    if (!this.alive) {
      this.syncVisuals();
      return null;
    }

    const dx = player.x - this.x;
    const dy = Math.abs(player.y - this.y);
    const absDx = Math.abs(dx);
    let incoming: IncomingEnemyAttack | null = null;

    const ladderGuard =
      player.isClimbing &&
      player.activeLadderX !== null &&
      Math.abs(this.x - player.activeLadderX) < 42;

    if (ladderGuard && player.activeLadderX !== null) {
      const dxLadder = this.x - player.activeLadderX;
      if (this.mode === 'telegraph' || this.mode === 'lunge') {
        this.mode = 'patrol';
      }
      if (Math.abs(dxLadder) < 34) {
        this.facing = dxLadder >= 0 ? 1 : -1;
        this.vx = this.facing * 52;
      } else {
        this.vx = 0;
      }
    } else if (this.mode === 'staggered' || this.mode === 'recover') {
      this.timerMs -= dtMs;
      this.vx *= 0.85;
      if (this.timerMs <= 0) this.mode = 'patrol';
    } else if (this.mode === 'patrol') {
      this.vx = this.facing * 58;
      if (this.x <= this.minX) this.facing = 1;
      else if (this.x >= this.maxX) this.facing = -1;

      if (player.alive && absDx < 96 && dy < 36) {
        this.facing = dx >= 0 ? 1 : -1;
        this.vx = this.facing * 86;
        if (absDx < 58) {
          this.mode = 'telegraph';
          this.timerMs = 400; // 0.4s crimson glow intensification before lunge
          this.vx = 0;
        }
      }
    } else if (this.mode === 'telegraph') {
      this.timerMs -= dtMs;
      this.vx = 0;
      if (this.timerMs <= 0) {
        this.mode = 'lunge';
        this.timerMs = 240;
        this.swingId += 1;
        this.vx = this.facing * 195;
      }
    } else if (this.mode === 'lunge') {
      this.timerMs -= dtMs;
      incoming = {
        attackerId: this.id,
        swingId: this.swingId,
        hitbox: { x: this.x + (this.facing === 1 ? -2 : -22), y: this.y - 18, w: 24, h: 14 },
        damage: 18,
        poiseDamage: 16,
        parryable: true,
        originX: this.x
      };
      if (this.timerMs <= 0) {
        this.mode = 'recover';
        this.timerMs = 420;
        this.vx = 0;
      }
    }

    this.x = Math.max(this.minX - 16, Math.min(this.maxX + 16, this.x + this.vx * dtSec));
    this.syncVisuals();
    return incoming;
  }

  private syncVisuals(): void {
    const rx = Math.round(this.x);
    const ry = Math.round(this.y);
    this.sprite.setPosition(rx, ry).setFlipX(this.facing === -1);
    this.reflectionSprite.setPosition(rx, ry + 1).setFlipX(this.facing === -1);

    const anim =
      this.mode === 'dead'
        ? ANIM_KEYS.MARANA_DEAD
        : this.mode === 'telegraph'
          ? ANIM_KEYS.MARANA_TELEGRAPH
          : this.mode === 'lunge'
            ? ANIM_KEYS.MARANA_LUNGE
            : ANIM_KEYS.MARANA_PATROL;
    if (anim !== this.lastAnimKey) {
      this.lastAnimKey = anim;
      this.sprite.play(anim, true);
      this.reflectionSprite.play(anim, true);
    }

    if (this.hurtFlashMs > 0) this.sprite.setTintFill(PALETTE_INT.SPARK_CORE);
    else if (this.mode === 'telegraph') this.sprite.setTint(0xff6b7a);
    else if (this.mode === 'staggered') this.sprite.setTint(PALETTE_INT.FIRE_GOLD);
    else this.sprite.clearTint();
  }

  public destroy(): void {
    this.sprite.destroy();
    this.reflectionSprite.destroy();
  }
}

export interface CrimsonOrbSpawn {
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
}

/**
 * Ánima de Brasa (Rango / Mage Élite — Imagen 3):
 * Flota manteniendo distancia (retrocede si te acercas), carga 0.65s y dispara orbe carmesí parreable.
 */
export class AnimaBrasaActor {
  public readonly id: string;
  public readonly sprite: Phaser.GameObjects.Sprite;
  public x: number;
  public y: number;
  public hp = 85;
  public maxHp = 85;
  public poise = 25;
  public poiseMax = 25;
  public alive = true;
  public hurtFlashMs = 0;
  public readonly isElite = true;

  private readonly baseY: number;
  private readonly minX: number;
  private readonly maxX: number;
  private facing: Direction = -1;
  private mode: 'float' | 'charge' | 'cast' | 'staggered' | 'dead' = 'float';
  private timerMs = 900;
  private elapsedSec = 0;
  private lastAnimKey = '';

  constructor(scene: Phaser.Scene, spawn: LevelEnemySpawnDef, tileSize: number) {
    this.id = spawn.id;
    this.x = (spawn.x + 0.5) * tileSize;
    this.baseY = (spawn.y + 0.5) * tileSize;
    this.y = this.baseY;
    this.minX = spawn.patrolMinX * tileSize;
    this.maxX = (spawn.patrolMaxX + 1) * tileSize;

    this.sprite = scene.add
      .sprite(Math.round(this.x), Math.round(this.y), TEXTURE_KEYS.ANIMA_BRASA_SHEET, 0)
      .setOrigin(0.5, 0.5)
      .setDepth(RENDER_DEPTHS.ENEMIES);
  }

  public isTelegraphing(): boolean {
    return this.alive && this.mode === 'charge';
  }

  public getHurtbox(): Rect {
    return { x: this.x - 11, y: this.y - 16, w: 22, h: 32 };
  }

  public toCombatTarget(): CombatTargetEnemy {
    return {
      ashBound: true,
      id: this.id,
      hurtbox: this.getHurtbox(),
      hp: this.hp,
      poise: this.poise,
      poiseMax: this.poiseMax,
      isParriedStaggered: this.mode === 'staggered',
      onParryStaggered: () => {
        this.mode = 'staggered';
        this.timerMs = 900;
      },
      onPoiseBroken: () => {
        this.mode = 'staggered';
        this.timerMs = 600;
      }
    };
  }

  public applyHitResult(hpAfter: number, poiseAfter: number, knockbackVx: number, killed: boolean): void {
    this.hp = hpAfter;
    this.poise = poiseAfter;
    this.x = Math.max(this.minX, Math.min(this.maxX, this.x + knockbackVx * 0.08));
    this.hurtFlashMs = 130;
    if (killed && this.alive) {
      this.alive = false;
      this.mode = 'dead';
    }
  }

  public update(
    dtSec: number,
    player: PlayerSnapshotForAI,
    onChargeStart: (x: number, y: number) => void
  ): CrimsonOrbSpawn | null {
    const dtMs = dtSec * 1000;
    this.elapsedSec += dtSec;
    if (this.hurtFlashMs > 0) this.hurtFlashMs = Math.max(0, this.hurtFlashMs - dtMs);

    if (!this.alive) {
      this.syncVisuals();
      return null;
    }

    this.y = this.baseY + Math.sin(this.elapsedSec * 2.6) * 5;
    const dx = player.x - this.x;
    const absDx = Math.abs(dx);
    const dy = Math.abs(player.y - 14 - this.y);
    this.facing = dx >= 0 ? 1 : -1;

    let orb: CrimsonOrbSpawn | null = null;

    if (this.mode === 'staggered') {
      this.timerMs -= dtMs;
      if (this.timerMs <= 0) {
        this.mode = 'float';
        this.timerMs = 700;
      }
    } else if (this.mode === 'float') {
      // Maintain mid-range distance (retreat if player closes in)
      if (player.alive && absDx < 78 && dy < 72) {
        this.x -= this.facing * 52 * dtSec;
      } else if (player.alive && absDx > 148 && absDx < 220 && dy < 88) {
        this.x += this.facing * 32 * dtSec;
      }
      this.x = Math.max(this.minX, Math.min(this.maxX, this.x));

      this.timerMs -= dtMs;
      if (player.alive && absDx <= 190 && dy < 84 && this.timerMs <= 0) {
        this.mode = 'charge';
        this.timerMs = 650; // 0.65s crimson orb charge telegraph
        onChargeStart(this.x, this.y);
      }
    } else if (this.mode === 'charge') {
      this.timerMs -= dtMs;
      if (this.timerMs <= 0) {
        this.mode = 'cast';
        this.timerMs = 320;
        const aimX = player.x - this.x;
        const aimY = player.y - 16 - this.y;
        const len = Math.max(1, Math.hypot(aimX, aimY));
        const speed = 138;
        orb = {
          ownerId: this.id,
          x: this.x + this.facing * 12,
          y: this.y,
          vx: (aimX / len) * speed,
          vy: (aimY / len) * speed,
          damage: 20
        };
      }
    } else if (this.mode === 'cast') {
      this.timerMs -= dtMs;
      if (this.timerMs <= 0) {
        this.mode = 'float';
        this.timerMs = 1350;
      }
    }

    this.syncVisuals();
    return orb;
  }

  private syncVisuals(): void {
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y)).setFlipX(this.facing === -1);
    const anim =
      this.mode === 'dead'
        ? ANIM_KEYS.ANIMA_DEAD
        : this.mode === 'charge'
          ? ANIM_KEYS.ANIMA_CHARGE
          : this.mode === 'cast'
            ? ANIM_KEYS.ANIMA_CAST
            : ANIM_KEYS.ANIMA_FLOAT;
    if (anim !== this.lastAnimKey) {
      this.lastAnimKey = anim;
      this.sprite.play(anim, true);
    }
    if (this.hurtFlashMs > 0) this.sprite.setTintFill(PALETTE_INT.SPARK_CORE);
    else if (this.mode === 'charge') this.sprite.setTint(0xff8095);
    else if (this.mode === 'staggered') this.sprite.setTint(PALETTE_INT.FIRE_GOLD);
    else this.sprite.clearTint();
    this.sprite.setAlpha(this.alive ? 1 : 0.35);
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}
