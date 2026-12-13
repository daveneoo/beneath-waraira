import { COMBAT_CONSTANTS } from '../config/physicsConstants';
import type { Direction, HollowedStateId } from '../core/Types';
import type { LampLightSystem } from '../systems/LampLightSystem';
import { StateMachine, type StateTransitionListener } from './StateMachine';

export type HollowedExtendedStateId = HollowedStateId | 'Suspicious';

export interface HollowedConfig {
  id: string;
  patrolSpeedPx: number;
  chaseSpeedPx: number;
  attackRangePx: number;
  leashRangePx: number;
  telegraphFrames: number;
  attackActiveFrames: number;
  attackRecoveryFrames: number;
  damage: number;
  poiseDamage: number;
  parryable: boolean;
  parryStaggerFrames?: number;
  poiseBreakStaggerFrames?: number;
}

export interface HollowedStepContext {
  enemyX: number;
  enemyY: number;
  patrolMinX: number;
  patrolMaxX: number;
  playerX: number;
  playerY: number;
  playerAlive: boolean;
  playerCrouching: boolean;
  playerInShallowWater: boolean;
  hasLineOfSight: boolean;
  lampSystem: LampLightSystem;
  dtMs: number;
}

export interface HollowedStepOutput {
  state: HollowedExtendedStateId;
  canonicalState: HollowedStateId;
  facing: Direction;
  desiredVelocityX: number;
  attackActive: boolean;
  attackSwingId: number;
  justAlerted: boolean;
  parriedOpenForRiposte: boolean;
}

const ALERT_CONFIRM_FRAMES = 12;
const SUSPICIOUS_DURATION_MS = 3000;

/**
 * Deterministic 60Hz Hollowed (Vaciado) FSM:
 * Trance -> Suspicious -> Alert -> Chase -> Telegraph -> Attack -> Staggered (96f parried) -> Dead.
 */
export class HollowedFSM {
  private readonly fsm: StateMachine<HollowedExtendedStateId, HollowedStepContext>;
  private readonly config: HollowedConfig;
  private facing: Direction = -1;
  private reactionAccumMs = 0;
  private suspiciousRemainingMs = 0;
  private staggerRemainingFrames = 0;
  private parriedStagger = false;
  private swingId = 0;
  private desiredVelocityX = 0;
  private justAlerted = false;

  constructor(
    config: HollowedConfig,
    initialFacing: Direction = -1,
    onTransition?: StateTransitionListener<HollowedExtendedStateId>
  ) {
    this.config = config;
    this.facing = initialFacing;
    this.fsm = new StateMachine<HollowedExtendedStateId, HollowedStepContext>(
      'Trance',
      onTransition
    );
    this.registerStates();
  }

  public getState(): HollowedExtendedStateId {
    return this.fsm.getState();
  }

  public getCanonicalState(): HollowedStateId {
    const s = this.fsm.getState();
    return s === 'Suspicious' ? 'Alert' : s;
  }

  public getFramesInState(): number {
    return this.fsm.getFramesInState();
  }

  public getFacing(): Direction {
    return this.facing;
  }

  public getStaggerRemainingFrames(): number {
    return this.staggerRemainingFrames;
  }

  public isOpenForRiposte(): boolean {
    return this.fsm.getState() === 'Staggered' && this.parriedStagger && this.staggerRemainingFrames > 0;
  }

  public isAttackActive(): boolean {
    if (this.fsm.getState() !== 'Attack') {
      return false;
    }
    const f = this.fsm.getFramesInState();
    return f >= 1 && f <= this.config.attackActiveFrames;
  }

  public getAttackSwingId(): number {
    return this.swingId;
  }

  public getConfig(): HollowedConfig {
    return this.config;
  }

  /**
   * Called on successful player parry: staggers for 96 frames (1.6 s) for Riposte x2.5.
   */
  public enterParryStagger(
    ctx: HollowedStepContext,
    frames: number = this.config.parryStaggerFrames ?? COMBAT_CONSTANTS.PARRY_STAGGER_DURATION_FRAMES
  ): void {
    if (this.fsm.getState() === 'Dead') {
      return;
    }
    this.parriedStagger = true;
    this.staggerRemainingFrames = frames;
    this.fsm.transitionTo('Staggered', ctx, true);
  }

  public enterPoiseStagger(
    ctx: HollowedStepContext,
    frames: number = this.config.poiseBreakStaggerFrames ?? 36
  ): void {
    if (this.fsm.getState() === 'Dead') {
      return;
    }
    this.parriedStagger = false;
    this.staggerRemainingFrames = frames;
    this.fsm.transitionTo('Staggered', ctx, true);
  }

  public kill(ctx: HollowedStepContext): void {
    this.parriedStagger = false;
    this.staggerRemainingFrames = 0;
    this.fsm.transitionTo('Dead', ctx);
  }

  public step(ctx: HollowedStepContext): HollowedStepOutput {
    this.desiredVelocityX = 0;
    this.justAlerted = false;
    this.fsm.step(ctx, ctx.dtMs);

    return {
      state: this.fsm.getState(),
      canonicalState: this.getCanonicalState(),
      facing: this.facing,
      desiredVelocityX: this.desiredVelocityX,
      attackActive: this.isAttackActive(),
      attackSwingId: this.swingId,
      justAlerted: this.justAlerted,
      parriedOpenForRiposte: this.isOpenForRiposte()
    };
  }

  private evaluateDetection(ctx: HollowedStepContext): { detected: boolean; reactionRequiredMs: number } {
    if (!ctx.playerAlive) {
      return { detected: false, reactionRequiredMs: 9999 };
    }
    const dx = ctx.playerX - ctx.enemyX;
    const dy = ctx.playerY - ctx.enemyY;
    const dist = Math.hypot(dx, dy);

    const playerBehind = dx * this.facing < 0;
    const aggroRadius = ctx.lampSystem.getVaciadoAggroRadiusPx(ctx.playerCrouching, playerBehind);
    const noiseRadius = ctx.lampSystem.getNoiseAlertRadiusPx(
      ctx.playerCrouching,
      ctx.playerInShallowWater
    );

    const visualDetected = ctx.hasLineOfSight && dist <= aggroRadius;
    const noiseDetected = dist <= noiseRadius;

    return {
      detected: visualDetected || noiseDetected,
      reactionRequiredMs: ctx.lampSystem.getVaciadoReactionMs(ctx.playerCrouching)
    };
  }

  private registerStates(): void {
    this.fsm.register('Trance', {
      onEnter: () => {
        this.reactionAccumMs = 0;
      },
      onUpdate: (ctx, dtMs) => {
        // Routine patrol loop between patrolMinX and patrolMaxX
        if (ctx.patrolMaxX - ctx.patrolMinX > 6) {
          if (ctx.enemyX <= ctx.patrolMinX) {
            this.facing = 1;
          } else if (ctx.enemyX >= ctx.patrolMaxX) {
            this.facing = -1;
          }
          this.desiredVelocityX = this.facing * this.config.patrolSpeedPx;
        }

        const { detected, reactionRequiredMs } = this.evaluateDetection(ctx);
        if (detected) {
          this.reactionAccumMs += dtMs;
          if (this.reactionAccumMs >= reactionRequiredMs) {
            this.facing = ctx.playerX >= ctx.enemyX ? 1 : -1;
            this.fsm.transitionTo('Alert', ctx);
          }
        } else if (this.reactionAccumMs >= 150) {
          // Brief lamp flash triggered suspicion without full aggro
          this.facing = ctx.playerX >= ctx.enemyX ? 1 : -1;
          this.reactionAccumMs = 0;
          this.suspiciousRemainingMs = SUSPICIOUS_DURATION_MS;
          this.fsm.transitionTo('Suspicious', ctx);
        } else {
          this.reactionAccumMs = Math.max(0, this.reactionAccumMs - dtMs * 0.5);
        }
      }
    });

    this.fsm.register('Suspicious', {
      onUpdate: (ctx, dtMs) => {
        this.suspiciousRemainingMs -= dtMs;
        this.desiredVelocityX = this.facing * (this.config.patrolSpeedPx * 0.65);

        const { detected, reactionRequiredMs } = this.evaluateDetection(ctx);
        if (detected) {
          this.reactionAccumMs += dtMs * 1.4;
          if (this.reactionAccumMs >= reactionRequiredMs) {
            this.facing = ctx.playerX >= ctx.enemyX ? 1 : -1;
            this.fsm.transitionTo('Alert', ctx);
            return;
          }
        }

        if (this.suspiciousRemainingMs <= 0) {
          this.fsm.transitionTo('Trance', ctx);
        }
      }
    });

    this.fsm.register('Alert', {
      onEnter: () => {
        this.justAlerted = true;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        this.facing = ctx.playerX >= ctx.enemyX ? 1 : -1;
        if (frames >= ALERT_CONFIRM_FRAMES) {
          this.fsm.transitionTo('Chase', ctx);
        }
      }
    });

    this.fsm.register('Chase', {
      onUpdate: (ctx) => {
        if (!ctx.playerAlive) {
          this.fsm.transitionTo('Trance', ctx);
          return;
        }
        const dx = ctx.playerX - ctx.enemyX;
        const dy = ctx.playerY - ctx.enemyY;
        const dist = Math.hypot(dx, dy);

        if (dist > this.config.leashRangePx) {
          this.fsm.transitionTo('Trance', ctx);
          return;
        }

        this.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) <= this.config.attackRangePx && Math.abs(dy) <= 28) {
          this.fsm.transitionTo('Telegraph', ctx);
          return;
        }
        this.desiredVelocityX = this.facing * this.config.chaseSpeedPx;
      }
    });

    this.fsm.register('Telegraph', {
      onUpdate: (ctx, _dtMs, frames) => {
        if (!ctx.playerAlive) {
          this.fsm.transitionTo('Trance', ctx);
          return;
        }
        if (frames >= this.config.telegraphFrames) {
          this.fsm.transitionTo('Attack', ctx);
        }
      }
    });

    this.fsm.register('Attack', {
      onEnter: () => {
        this.swingId += 1;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        const total = this.config.attackActiveFrames + this.config.attackRecoveryFrames;
        if (frames >= total) {
          this.fsm.transitionTo(ctx.playerAlive ? 'Chase' : 'Trance', ctx);
        }
      }
    });

    this.fsm.register('Staggered', {
      onUpdate: (ctx) => {
        if (this.staggerRemainingFrames > 0) {
          this.staggerRemainingFrames -= 1;
        }
        if (this.staggerRemainingFrames <= 0) {
          this.parriedStagger = false;
          this.fsm.transitionTo(ctx.playerAlive ? 'Chase' : 'Trance', ctx);
        }
      }
    });

    this.fsm.register('Dead', {});
  }
}
