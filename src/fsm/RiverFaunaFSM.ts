import { LAMP_CONSTANTS } from '../config/physicsConstants';
import type { Direction, RiverFaunaStateId } from '../core/Types';
import type { LampLightSystem } from '../systems/LampLightSystem';
import { StateMachine, type StateTransitionListener } from './StateMachine';

export interface RiverFaunaConfig {
  id: string;
  patrolSpeedPx: number;
  trackSpeedPx: number;
  ambushTriggerRangePx: number;
  ambushWarnMs: number;
  photophobiaExtraMs: number;
  lungeSpeedPx: number;
  lungeDurationFrames: number;
  submergeFrames: number;
  cooldownFrames: number;
  damage: number;
  poiseDamage: number;
}

export interface RiverFaunaStepContext {
  faunaX: number;
  faunaY: number;
  waterSurfaceY: number;
  patrolMinX: number;
  patrolMaxX: number;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  playerAlive: boolean;
  playerInWaterOrLowScaffold: boolean;
  lampSystem: LampLightSystem;
  dtMs: number;
}

export interface RiverFaunaStepOutput {
  state: RiverFaunaStateId;
  facing: Direction;
  desiredVelocityX: number;
  desiredVelocityY: number;
  attackActive: boolean;
  attackSwingId: number;
  ambushWarnJustStarted: boolean;
  visibleToPlayer: boolean;
  attractedByLamp: boolean;
  photophobiaDelayed: boolean;
}

/**
 * Deterministic 60Hz River Fauna (Baba / Pale Caiman) FSM:
 * SubmergedPatrol -> SurfaceAmbush (450 ms splash warn, +180 ms photophobia) -> Lunge (unparryable) -> Submerge.
 */
export class RiverFaunaFSM {
  private readonly fsm: StateMachine<RiverFaunaStateId, RiverFaunaStepContext>;
  private readonly config: RiverFaunaConfig;
  private facing: Direction = 1;
  private ambushTimerMs = 0;
  private ambushWarnTargetMs = 450;
  private photophobiaApplied = false;
  private cooldownFramesRemaining = 0;
  private swingId = 0;

  private desiredVelocityX = 0;
  private desiredVelocityY = 0;
  private ambushWarnJustStarted = false;
  private attractedByLamp = false;

  constructor(
    config: RiverFaunaConfig,
    initialFacing: Direction = 1,
    onTransition?: StateTransitionListener<RiverFaunaStateId>
  ) {
    this.config = config;
    this.facing = initialFacing;
    this.fsm = new StateMachine<RiverFaunaStateId, RiverFaunaStepContext>(
      'SubmergedPatrol',
      onTransition
    );
    this.registerStates();
  }

  public getState(): RiverFaunaStateId {
    return this.fsm.getState();
  }

  public getFramesInState(): number {
    return this.fsm.getFramesInState();
  }

  public getFacing(): Direction {
    return this.facing;
  }

  public isAttackActive(): boolean {
    return this.fsm.getState() === 'Lunge';
  }

  public getAttackSwingId(): number {
    return this.swingId;
  }

  public getConfig(): RiverFaunaConfig {
    return this.config;
  }

  public step(ctx: RiverFaunaStepContext): RiverFaunaStepOutput {
    this.desiredVelocityX = 0;
    this.desiredVelocityY = 0;
    this.ambushWarnJustStarted = false;
    this.attractedByLamp = false;

    if (this.cooldownFramesRemaining > 0) {
      this.cooldownFramesRemaining -= 1;
    }

    this.fsm.step(ctx, ctx.dtMs);

    const visibleToPlayer =
      this.fsm.getState() === 'Lunge' ||
      this.fsm.getState() === 'SurfaceAmbush' ||
      ctx.lampSystem.canSeeCaiman(
        { x: ctx.playerX, y: ctx.playerY },
        ctx.playerFacing,
        { x: ctx.faunaX, y: ctx.faunaY }
      );

    return {
      state: this.fsm.getState(),
      facing: this.facing,
      desiredVelocityX: this.desiredVelocityX,
      desiredVelocityY: this.desiredVelocityY,
      attackActive: this.isAttackActive(),
      attackSwingId: this.swingId,
      ambushWarnJustStarted: this.ambushWarnJustStarted,
      visibleToPlayer,
      attractedByLamp: this.attractedByLamp,
      photophobiaDelayed: this.photophobiaApplied
    };
  }

  private registerStates(): void {
    this.fsm.register('SubmergedPatrol', {
      onUpdate: (ctx) => {
        const attracted =
          ctx.playerAlive &&
          ctx.lampSystem.doesLightAttractCaiman(
            { x: ctx.playerX, y: ctx.playerY },
            { x: ctx.faunaX, y: ctx.faunaY }
          );
        this.attractedByLamp = attracted;

        if (attracted) {
          const targetX = Math.max(ctx.patrolMinX, Math.min(ctx.patrolMaxX, ctx.playerX));
          const dx = targetX - ctx.faunaX;
          if (Math.abs(dx) > 4) {
            this.facing = dx >= 0 ? 1 : -1;
            this.desiredVelocityX = this.facing * this.config.trackSpeedPx;
          }
        } else {
          if (ctx.faunaX <= ctx.patrolMinX) {
            this.facing = 1;
          } else if (ctx.faunaX >= ctx.patrolMaxX) {
            this.facing = -1;
          }
          this.desiredVelocityX = this.facing * this.config.patrolSpeedPx;
        }

        if (
          ctx.playerAlive &&
          this.cooldownFramesRemaining <= 0 &&
          ctx.playerInWaterOrLowScaffold
        ) {
          const horizDist = Math.abs(ctx.playerX - ctx.faunaX);
          const vertDist = Math.abs(ctx.playerY - ctx.waterSurfaceY);
          if (horizDist <= this.config.ambushTriggerRangePx && vertDist <= 42) {
            this.facing = ctx.playerX >= ctx.faunaX ? 1 : -1;
            this.fsm.transitionTo('SurfaceAmbush', ctx);
          }
        }
      }
    });

    this.fsm.register('SurfaceAmbush', {
      onEnter: () => {
        this.ambushTimerMs = 0;
        this.ambushWarnTargetMs = this.config.ambushWarnMs;
        this.photophobiaApplied = false;
        this.ambushWarnJustStarted = true;
      },
      onUpdate: (ctx, dtMs) => {
        this.ambushTimerMs += dtMs;

        // Short-range direct lamp beam triggers brief photophobia hesitation (+180 ms)
        if (
          !this.photophobiaApplied &&
          ctx.lampSystem.doesLightFlashStunCaiman(
            { x: ctx.playerX, y: ctx.playerY },
            ctx.playerFacing,
            { x: ctx.faunaX, y: ctx.faunaY }
          )
        ) {
          this.photophobiaApplied = true;
          this.ambushWarnTargetMs +=
            this.config.photophobiaExtraMs || LAMP_CONSTANTS.CAIMAN_FLASH_STUN_EXTRA_MS;
        }

        // Rise smoothly toward water surface
        if (ctx.faunaY > ctx.waterSurfaceY) {
          this.desiredVelocityY = -28;
        }

        if (this.ambushTimerMs >= this.ambushWarnTargetMs) {
          this.fsm.transitionTo('Lunge', ctx);
        }
      }
    });

    this.fsm.register('Lunge', {
      onEnter: () => {
        this.swingId += 1;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        this.desiredVelocityX = this.facing * this.config.lungeSpeedPx;
        this.desiredVelocityY = frames <= this.config.lungeDurationFrames * 0.5 ? -80 : 65;

        if (frames >= this.config.lungeDurationFrames) {
          this.fsm.transitionTo('Submerge', ctx);
        }
      }
    });

    this.fsm.register('Submerge', {
      onEnter: () => {
        this.cooldownFramesRemaining = this.config.cooldownFrames;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        this.desiredVelocityY = 34;
        if (frames >= this.config.submergeFrames) {
          this.fsm.transitionTo('SubmergedPatrol', ctx);
        }
      }
    });
  }
}
