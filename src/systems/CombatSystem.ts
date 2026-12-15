import { COMBAT_CONSTANTS } from '../config/physicsConstants';
import type { EventBus, GameEventMap } from '../core/EventBus';
import type { HitstopManager } from '../core/HitstopManager';
import type {
  AttackMoveFrameData,
  Direction,
  Rect,
  Vec2,
  WeaponFrameData,
  WeaponId
} from '../core/Types';
import weaponsData from '../data/weapons-framedata.json';
import type { PlayerFSM, PlayerStepContext } from '../fsm/PlayerFSM';
import type { StaminaSystem } from './StaminaSystem';

const PARRY_GRAZE_DAMAGE_MULTIPLIER = 0.5;
const PARRY_GRAZE_STAMINA_COST = 24;
const PARRY_GRAZE_HITSTOP_FRAMES = 4;
const PLAYER_HURT_HITSTOP_FRAMES = 5;

export interface CombatTargetEnemy {
  ashBound?: boolean;
  id: string;
  hurtbox: Rect;
  hp: number;
  poise: number;
  poiseMax: number;
  isParriedStaggered: boolean;
  onParryStaggered?: (frames: number) => void;
  onPoiseBroken?: () => void;
}

export interface PlayerAttackHitResult {
  hit: boolean;
  damage: number;
  poiseDamage: number;
  critical: boolean;
  poiseBroken: boolean;
  killed: boolean;
  knockbackVx: number;
  hitstopFrames: number;
}

export interface IncomingEnemyAttack {
  attackerId: string;
  swingId: number;
  hitbox: Rect;
  originX: number;
  damage: number;
  poiseDamage: number;
  parryable: boolean;
}

export type EnemyAttackOutcome = 'missed' | 'dodged' | 'parried' | 'parry_graze' | 'hit';

export interface EnemyAttackResolution {
  outcome: EnemyAttackOutcome;
  damageTaken: number;
  hitstopFrames: number;
  knockbackVx: number;
  healInterruptedBeforeApply: boolean;
  parryStaggerFrames: number;
}

const WEAPON_MAP = weaponsData.weapons as Record<WeaponId, WeaponFrameData>;

/**
 * Pure deterministic combat resolution system:
 * - Weapon frame data lookup
 * - Hitbox overlap & single-hit-per-swing tracking
 * - Dodge i-frames, Parry (11f active -> 10f hitstop + 96f stagger), Parry Graze, Riposte (x2.5)
 */
export class CombatSystem {
  private readonly hitstop: HitstopManager;
  private readonly events?: EventBus<GameEventMap>;
  private readonly playerSwingHitTargets = new Map<number, Set<string>>();
  private readonly enemySwingHitPlayer = new Set<string>();
  private damageMultiplier = 1;

  public setDamageMultiplier(mult: number): void {
    this.damageMultiplier = Math.max(0.5, Math.min(3, mult));
  }

  constructor(hitstop: HitstopManager, events?: EventBus<GameEventMap>) {
    this.hitstop = hitstop;
    this.events = events;
  }

  public getWeaponFrameData(weaponId: WeaponId): WeaponFrameData {
    return WEAPON_MAP[weaponId];
  }

  public computeAttackHitbox(
    origin: Vec2,
    facing: Direction,
    reachPx: number,
    heightPx = 30
  ): Rect {
    const generousReach = reachPx + 8;
    const generousHeight = heightPx + 6;
    return {
      x: facing === 1 ? origin.x - 2 : origin.x - generousReach + 2,
      y: origin.y - generousHeight * 0.5,
      w: generousReach,
      h: generousHeight
    };
  }

  public rectsOverlap(a: Rect, b: Rect): boolean {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  public resolvePlayerAttackOnEnemy(params: {
    weaponId: WeaponId;
    move: AttackMoveFrameData;
    swingId: number;
    maxCharged: boolean;
    playerOrigin: Vec2;
    playerFacing: Direction;
    enemy: CombatTargetEnemy;
  }): PlayerAttackHitResult {
    const { move, swingId, maxCharged, playerOrigin, playerFacing, enemy } = params;

    let hitBucket = this.playerSwingHitTargets.get(swingId);
    if (hitBucket?.has(enemy.id)) {
      return {
        hit: false,
        damage: 0,
        poiseDamage: 0,
        critical: false,
        poiseBroken: false,
        killed: false,
        knockbackVx: 0,
        hitstopFrames: 0
      };
    }

    const hitbox = this.computeAttackHitbox(playerOrigin, playerFacing, move.reachPx, 26);
    if (!this.rectsOverlap(hitbox, enemy.hurtbox)) {
      return {
        hit: false,
        damage: 0,
        poiseDamage: 0,
        critical: false,
        poiseBroken: false,
        killed: false,
        knockbackVx: 0,
        hitstopFrames: 0
      };
    }

    if (!hitBucket) {
      // Keep map compact by keeping only the latest swing id
      this.playerSwingHitTargets.clear();
      hitBucket = new Set<string>();
      this.playerSwingHitTargets.set(swingId, hitBucket);
    }
    hitBucket.add(enemy.id);

    const isRiposte = move.id === 'riposte' || enemy.isParriedStaggered;
    let damage =
      maxCharged && move.maxChargeDamage !== undefined ? move.maxChargeDamage : move.baseDamage;
    if (enemy.isParriedStaggered && move.id !== 'riposte') {
      damage = Math.round(damage * COMBAT_CONSTANTS.RIPOSTE_MULTIPLIER);
    }
    // Fase 3: Cabilla Forjada precision bonus after Parry (+20% riposte/post-parry damage)
    if (isRiposte && params.weaponId === 'weapon_forged_rebar') {
      damage = Math.round(damage * 1.2);
    }
    if(params.weaponId==='weapon_cana_bendita' && enemy.ashBound) damage=Math.round(damage*1.25);
    if (this.damageMultiplier !== 1) {
      damage = Math.round(damage * this.damageMultiplier);
    }

    const poiseDamage =
      maxCharged && move.maxChargePoiseDamage !== undefined
        ? move.maxChargePoiseDamage
        : move.poiseDamage;

    enemy.hp = Math.max(0, enemy.hp - damage);
    enemy.poise = Math.max(0, enemy.poise - poiseDamage);
    const killed = enemy.hp <= 0;
    const poiseBroken = !killed && enemy.poise <= 0;

    if (poiseBroken) {
      enemy.poise = enemy.poiseMax;
      enemy.onPoiseBroken?.();
    }

    const hitstopFrames = isRiposte ? Math.max(12, move.hitstopFrames) : move.hitstopFrames;
    this.hitstop.trigger(hitstopFrames, isRiposte ? 'riposte' : move.id);

    const knockbackVx = playerFacing * move.knockbackPxPerSec;

    if (isRiposte) {
      this.events?.emit('combat:riposte', {
        targetId: enemy.id,
        damage,
        x: enemy.hurtbox.x + enemy.hurtbox.w * 0.5,
        y: enemy.hurtbox.y + enemy.hurtbox.h * 0.5
      });
    } else {
      this.events?.emit('combat:hit', {
        targetId: enemy.id,
        damage,
        heavy: move.id === 'heavy',
        critical: false,
        x: enemy.hurtbox.x + enemy.hurtbox.w * 0.5,
        y: enemy.hurtbox.y + enemy.hurtbox.h * 0.5
      });
    }

    return {
      hit: true,
      damage,
      poiseDamage,
      critical: isRiposte,
      poiseBroken,
      killed,
      knockbackVx,
      hitstopFrames
    };
  }

  public resolveEnemyAttackOnPlayer(params: {
    attack: IncomingEnemyAttack;
    playerHurtbox: Rect;
    playerHp: number;
    playerFSM: PlayerFSM;
    playerStepCtx: PlayerStepContext;
    stamina: StaminaSystem;
    onEnemyParried?: (staggerFrames: number) => void;
  }): EnemyAttackResolution {
    const {
      attack,
      playerHurtbox,
      playerHp,
      playerFSM,
      playerStepCtx,
      stamina,
      onEnemyParried
    } = params;

    const swingKey = `${attack.attackerId}:${attack.swingId}`;
    if (this.enemySwingHitPlayer.has(swingKey) || !this.rectsOverlap(attack.hitbox, playerHurtbox)) {
      return {
        outcome: 'missed',
        damageTaken: 0,
        hitstopFrames: 0,
        knockbackVx: 0,
        healInterruptedBeforeApply: false,
        parryStaggerFrames: 0
      };
    }

    // 1. DodgeRoll i-frames (14f), Riposte i-frames, or post-hurt invuln
    if (playerFSM.isInvulnerable(playerStepCtx.weapon)) {
      return {
        outcome: 'dodged',
        damageTaken: 0,
        hitstopFrames: 0,
        knockbackVx: 0,
        healInterruptedBeforeApply: false,
        parryStaggerFrames: 0
      };
    }

    this.enemySwingHitPlayer.add(swingKey);
    if (this.enemySwingHitPlayer.size > 64) {
      this.enemySwingHitPlayer.clear();
      this.enemySwingHitPlayer.add(swingKey);
    }

    const playerCenterX = playerHurtbox.x + playerHurtbox.w * 0.5;
    const knockDir: Direction = playerCenterX >= attack.originX ? 1 : -1;

    // 2. Full Parry (active window f4..f14 = 11f -> 10f hitstop + 96f stagger + stamina refund)
    if (attack.parryable && playerFSM.isParryActive()) {
      const hitstopFrames = COMBAT_CONSTANTS.PARRY_HITSTOP_FRAMES;
      const staggerFrames = COMBAT_CONSTANTS.PARRY_STAGGER_DURATION_FRAMES;

      this.hitstop.trigger(hitstopFrames, 'parry');
      playerFSM.onParrySucceeded(playerStepCtx);
      onEnemyParried?.(staggerFrames);

      this.events?.emit('combat:parrySuccess', {
        attackerId: attack.attackerId,
        x: playerCenterX,
        y: playerHurtbox.y + playerHurtbox.h * 0.5,
        hitstopFrames
      });

      return {
        outcome: 'parried',
        damageTaken: 0,
        hitstopFrames,
        knockbackVx: 0,
        healInterruptedBeforeApply: false,
        parryStaggerFrames: staggerFrames
      };
    }

    // 3. Partial Parry Graze (±2f margin): 50% damage, stamina cost, no enemy stagger
    if (attack.parryable && playerFSM.isParryGraze()) {
      const reducedDamage = Math.round(attack.damage * PARRY_GRAZE_DAMAGE_MULTIPLIER);
      stamina.forceDrain(PARRY_GRAZE_STAMINA_COST);
      this.hitstop.trigger(PARRY_GRAZE_HITSTOP_FRAMES, 'parry_graze');

      const hpRemaining = Math.max(0, playerHp - reducedDamage);
      if (hpRemaining <= 0) {
        playerFSM.triggerHurt(playerStepCtx, true);
      }

      this.events?.emit('player:damaged', {
        amount: reducedDamage,
        hpRemaining,
        sourceX: attack.originX
      });

      return {
        outcome: 'parry_graze',
        damageTaken: reducedDamage,
        hitstopFrames: PARRY_GRAZE_HITSTOP_FRAMES,
        knockbackVx: knockDir * 95,
        healInterruptedBeforeApply: false,
        parryStaggerFrames: 0
      };
    }

    // 4. Clean hit taken
    const hpRemaining = Math.max(0, playerHp - attack.damage);
    const { healInterruptedBeforeApply } = playerFSM.triggerHurt(playerStepCtx, hpRemaining <= 0);
    this.hitstop.trigger(PLAYER_HURT_HITSTOP_FRAMES, 'player_hurt');

    this.events?.emit('player:damaged', {
      amount: attack.damage,
      hpRemaining,
      sourceX: attack.originX
    });

    return {
      outcome: 'hit',
      damageTaken: attack.damage,
      hitstopFrames: PLAYER_HURT_HITSTOP_FRAMES,
      knockbackVx: knockDir * 115,
      healInterruptedBeforeApply,
      parryStaggerFrames: 0
    };
  }

  public clearSwingCache(): void {
    this.playerSwingHitTargets.clear();
    this.enemySwingHitPlayer.clear();
  }
}
