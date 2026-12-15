import { COMBAT_CONSTANTS, LAMP_CONSTANTS, MOBILE_ASSISTS_MS } from '../config/physicsConstants';
import type {
  AttackMoveFrameData,
  Direction,
  InputSnapshot,
  PlayerStateId,
  WeaponFrameData
} from '../core/Types';
import type { InputBuffer } from '../input/InputBuffer';
import type { StaminaRegenMode, StaminaSystem } from '../systems/StaminaSystem';
import { StateMachine, type StateTransitionListener } from './StateMachine';

const LIGHT_TO_HEAVY_PROMOTE_MS = 140;
const HEAVY_AUTO_RELEASE_MS = 780;
const HURT_STATE_FRAMES = 18;
const HEAL_TOTAL_FRAMES = 54; // 900 ms @ 60Hz
const HEAL_CANCEL_DODGE_FRAME = 42; // 700 ms @ 60Hz
const DODGE_CANCEL_FRAME = 22;
const PARRY_REFUND_STAMINA = 25;

export interface PlayerStepContext {
  input: InputSnapshot;
  buffer: InputBuffer;
  stamina: StaminaSystem;
  weapon: WeaponFrameData;
  isGrounded: boolean;
  onLadder: boolean;
  canDescend?: boolean;
  canRiposte: boolean;
  thermosCharges: number;
  hp: number;
  maxHp: number;
  lampOn: boolean;
  dtMs: number;
}

export interface PlayerFrameEvents {
  jumped: boolean;
  droppedOneWay: boolean;
  lampToggled: boolean;
  healApplied: boolean;
  attackStarted: AttackMoveFrameData['id'] | null;
  dodgeStarted: boolean;
  parryStarted: boolean;
  riposteStarted: boolean;
  interactTriggered: boolean;
}

function createEmptyEvents(): PlayerFrameEvents {
  return {
    jumped: false,
    droppedOneWay: false,
    lampToggled: false,
    healApplied: false,
    attackStarted: null,
    dodgeStarted: false,
    parryStarted: false,
    riposteStarted: false,
    interactTriggered: false
  };
}

/**
 * Deterministic 60Hz Player FSM covering all 19 PlayerStateId states.
 * Pure TypeScript (zero Phaser dependency) for predictable physics & unit testing.
 */
export class PlayerFSM {
  private readonly fsm: StateMachine<PlayerStateId, PlayerStepContext>;
  private facing: Direction = 1;
  private comboStep: 1 | 2 = 1;
  private swingId = 0;
  private attackHoldAccumMs = 0;
  private chargeElapsedMs = 0;
  private lastAttackMaxCharged = false;
  private dodgeDirection: Direction = 1;
  private healAppliedInAnim = false;
  private lampToggleTargetOn = false;
  private postHurtInvulnFrames = 0;
  private events: PlayerFrameEvents = createEmptyEvents();

  constructor(
    initialState: PlayerStateId = 'Idle',
    onTransition?: StateTransitionListener<PlayerStateId>
  ) {
    this.fsm = new StateMachine<PlayerStateId, PlayerStepContext>(initialState, onTransition);
    this.registerStates();
  }

  public getState(): PlayerStateId {
    return this.fsm.getState();
  }

  public getPreviousState(): PlayerStateId | null {
    return this.fsm.getPreviousState();
  }

  public getFramesInState(): number {
    return this.fsm.getFramesInState();
  }

  public getFacing(): Direction {
    return this.facing;
  }

  public setFacing(dir: Direction): void {
    this.facing = dir;
  }

  public getDodgeDirection(): Direction {
    return this.dodgeDirection;
  }

  public getComboStep(): 1 | 2 {
    return this.comboStep;
  }

  public getSwingId(): number {
    return this.swingId;
  }

  public isMaxChargeAttack(): boolean {
    return this.lastAttackMaxCharged;
  }

  public isChargingHeavy(): boolean {
    return this.fsm.getState() === 'HeavyCharge';
  }

  public getChargeRatio(): number {
    if (this.fsm.getState() !== 'HeavyCharge') {
      return 0;
    }
    return Math.min(1, this.chargeElapsedMs / MOBILE_ASSISTS_MS.HEAVY_FULL_CHARGE);
  }

  public consumeEvents(): PlayerFrameEvents {
    const out = this.events;
    this.events = createEmptyEvents();
    return out;
  }

  public step(ctx: PlayerStepContext): PlayerFrameEvents {
    this.events = createEmptyEvents();
    if (this.postHurtInvulnFrames > 0) {
      this.postHurtInvulnFrames -= 1;
    }

    this.fsm.step(ctx, ctx.dtMs);
    ctx.stamina.update(ctx.dtMs, this.getStaminaRegenMode());
    return this.events;
  }

  /**
   * Returns current attack frame data only during the active hitbox frames.
   */
  public getActiveAttackMove(weapon: WeaponFrameData): AttackMoveFrameData | null {
    const move = this.getCurrentMove(weapon);
    if (!move) {
      return null;
    }
    const f = this.fsm.getFramesInState();
    if (f > move.startupFrames && f <= move.startupFrames + move.activeFrames) {
      return move;
    }
    return null;
  }

  public getCurrentMove(weapon: WeaponFrameData): AttackMoveFrameData | null {
    const state = this.fsm.getState();
    if (state === 'LightAttack') {
      return this.comboStep === 1 ? weapon.light1 : weapon.light2;
    }
    if (state === 'HeavyAttack') {
      return weapon.heavy;
    }
    if (state === 'JumpAttack') {
      return weapon.jumpAttack;
    }
    if (state === 'Riposte') {
      return weapon.riposte;
    }
    return null;
  }

  /**
   * True during DodgeRoll i-frames (immediate from frame 0 when startup is 0 -> f0..f16 = 16f),
   * Riposte invuln, or post-hurt invuln.
   */
  public isInvulnerable(weapon?: WeaponFrameData): boolean {
    if (this.postHurtInvulnFrames > 0) {
      return true;
    }
    const state = this.fsm.getState();
    const f = this.fsm.getFramesInState();
    if (state === 'DodgeRoll') {
      const start =
        COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES === 0
          ? 0
          : COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES + 1;
      const end = COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES + COMBAT_CONSTANTS.DODGE_IFRAMES;
      return f >= start && f <= end;
    }
    if (state === 'Riposte') {
      const total = weapon?.riposte.totalFrames ?? 32;
      return f >= 1 && f <= total - 4;
    }
    return false;
  }

  public isGhostCollision(): boolean {
    if (this.fsm.getState() !== 'DodgeRoll') {
      return false;
    }
    const f = this.fsm.getFramesInState();
    const start =
      COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES === 0
        ? 0
        : COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES + 1;
    const end = COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES + COMBAT_CONSTANTS.DODGE_IFRAMES;
    return f >= start && f <= end;
  }

  /**
   * Active parry window: f4..f14 (11 frames @ 60Hz = 183 ms).
   */
  public isParryActive(): boolean {
    if (this.fsm.getState() !== 'Parry') {
      return false;
    }
    const f = this.fsm.getFramesInState();
    const start = COMBAT_CONSTANTS.PARRY_STARTUP_FRAMES + 1;
    const end = COMBAT_CONSTANTS.PARRY_STARTUP_FRAMES + COMBAT_CONSTANTS.PARRY_ACTIVE_FRAMES;
    return f >= start && f <= end;
  }

  /**
   * Partial parry graze window: ±2 frames around active window (f2..f3 or f15..f16).
   */
  public isParryGraze(): boolean {
    if (this.fsm.getState() !== 'Parry') {
      return false;
    }
    const f = this.fsm.getFramesInState();
    const activeStart = COMBAT_CONSTANTS.PARRY_STARTUP_FRAMES + 1;
    const activeEnd = COMBAT_CONSTANTS.PARRY_STARTUP_FRAMES + COMBAT_CONSTANTS.PARRY_ACTIVE_FRAMES;
    const margin = COMBAT_CONSTANTS.PARRY_GRAZE_MARGIN_FRAMES;
    const earlyGraze = f >= activeStart - margin && f < activeStart;
    const lateGraze = f > activeEnd && f <= activeEnd + margin;
    return earlyGraze || lateGraze;
  }

  public onParrySucceeded(ctx: PlayerStepContext): void {
    ctx.stamina.refund(PARRY_REFUND_STAMINA);
    this.fsm.transitionTo('Idle', ctx);
  }

  /**
   * Triggers Hurt or Death. If player was healing BEFORE f23, cancels heal cleanly
   * without consuming a Thermos charge (fair mobile rule).
   */
  public triggerHurt(ctx: PlayerStepContext, isFatal: boolean): { healInterruptedBeforeApply: boolean } {
    const healInterruptedBeforeApply =
      this.fsm.getState() === 'Heal' && !this.healAppliedInAnim;

    if (isFatal) {
      this.fsm.transitionTo('Death', ctx);
      return { healInterruptedBeforeApply };
    }
    this.postHurtInvulnFrames = COMBAT_CONSTANTS.HURT_POST_INVULN_FRAMES;
    this.fsm.transitionTo('Hurt', ctx, true);
    return { healInterruptedBeforeApply };
  }

  public enterRestAtBarrel(ctx: PlayerStepContext): void {
    this.fsm.transitionTo('RestAtBarrel', ctx);
  }

  public exitRestAtBarrel(ctx: PlayerStepContext): void {
    if (this.fsm.getState() === 'RestAtBarrel') {
      this.fsm.transitionTo('Idle', ctx);
    }
  }

  public exitClimb(ctx: PlayerStepContext): void {
    if (this.fsm.getState() === 'Climb') {
      this.fsm.transitionTo('Idle', ctx);
    }
  }

  public finishWakingUp(ctx: PlayerStepContext): void {
    if (this.fsm.getState() === 'WakingUp') {
      this.fsm.transitionTo('Idle', ctx);
    }
  }

  public respawnAtBarrel(ctx: PlayerStepContext): void {
    this.postHurtInvulnFrames = 0;
    this.comboStep = 1;
    ctx.stamina.resetFull();
    this.fsm.transitionTo('Idle', ctx, true);
  }

  private getStaminaRegenMode(): StaminaRegenMode {
    const state = this.fsm.getState();
    switch (state) {
      case 'Idle':
      case 'Crouch':
      case 'RestAtBarrel':
      case 'WakingUp':
      case 'Climb':
      case 'LampToggle':
        return 'idle';
      case 'Run':
      case 'Jump':
      case 'Fall':
        return 'run';
      default:
        return 'blocked';
    }
  }

  private tryGroundActions(ctx: PlayerStepContext): boolean {
    const { input, buffer, stamina, weapon } = ctx;

    // 1. Contextual interact
    if (input.interactPressed) {
      this.events.interactTriggered = true;
    }

    // 2. Climb ladder if pressing Up while overlapping ladder
    if (ctx.onLadder && (input.moveY === -1 || (ctx.canDescend && input.moveY === 1))) {
      this.fsm.transitionTo('Climb', ctx);
      return true;
    }

    // 3. Heal (Termo de Brasa) — waste guard: skip if full HP or 0 charges
    if (input.healTriggered || buffer.peekCombat()?.action === 'heal') {
      buffer.consumeCombat(['heal']);
      if (ctx.thermosCharges > 0 && ctx.hp < ctx.maxHp) {
        this.fsm.transitionTo('Heal', ctx);
        return true;
      }
    }

    // 4. Lamp toggle (tap)
    if (input.lampPressed || buffer.peekCombat()?.action === 'lampToggle') {
      buffer.consumeCombat(['lampToggle']);
      this.lampToggleTargetOn = !ctx.lampOn;
      this.fsm.transitionTo('LampToggle', ctx);
      return true;
    }

    // 5. Dodge / Parry
    const bufferedDodgeParry = buffer.peekCombat();
    if (
      input.dodgeParryPressed ||
      bufferedDodgeParry?.action === 'dodge' ||
      bufferedDodgeParry?.action === 'parry'
    ) {
      const consumed = buffer.consumeCombat(['dodge', 'parry']);
      const dir = input.moveX !== 0 ? input.moveX : (consumed?.moveX ?? 0);
      if (dir !== 0) {
        if (stamina.consume(COMBAT_CONSTANTS.DODGE_COST_ST)) {
          this.dodgeDirection = dir;
          this.facing = dir;
          this.fsm.transitionTo('DodgeRoll', ctx);
          return true;
        }
      } else if (stamina.consume(12)) {
        this.fsm.transitionTo('Parry', ctx);
        return true;
      }
    }

    // 6. Attack (Riposte priority -> LightAttack which can promote to HeavyCharge)
    if (
      input.attackPressed ||
      buffer.peekCombat()?.action === 'lightAttack' ||
      buffer.peekCombat()?.action === 'heavyAttack'
    ) {
      const buffered = buffer.consumeCombat(['lightAttack', 'heavyAttack']);
      if (ctx.canRiposte) {
        this.fsm.transitionTo('Riposte', ctx);
        return true;
      }
      if (buffered?.action === 'heavyAttack') {
        if (stamina.consume(weapon.heavy.staminaCost)) {
          this.lastAttackMaxCharged = false;
          this.fsm.transitionTo('HeavyAttack', ctx);
          return true;
        }
      } else if (stamina.consume(weapon.light1.staminaCost)) {
        this.comboStep = 1;
        this.attackHoldAccumMs = 0;
        this.fsm.transitionTo('LightAttack', ctx);
        return true;
      }
    }

    // 7. Jump (with coyote time + jump buffer) or Drop one-way platform
    if (input.jumpPressed || buffer.hasBufferedJump()) {
      if (input.moveY === 1 && ctx.isGrounded) {
        buffer.consumeJump();
        this.events.droppedOneWay = true;
        this.fsm.transitionTo('Fall', ctx);
        return true;
      }
      if (ctx.isGrounded || buffer.canCoyoteJump()) {
        buffer.consumeJump();
        buffer.consumeCoyote();
        this.events.jumped = true;
        this.fsm.transitionTo('Jump', ctx);
        return true;
      }
    }

    return false;
  }

  private registerStates(): void {
    this.fsm.register('WakingUp', {
      onUpdate: (ctx, _dtMs, frames) => {
        if (ctx.input.moveX !== 0 || ctx.input.interactPressed || frames >= 120) {
          this.fsm.transitionTo('Idle', ctx);
        }
      }
    });

    this.fsm.register('Idle', {
      onUpdate: (ctx) => {
        if (!ctx.isGrounded && !ctx.buffer.canCoyoteJump()) {
          this.fsm.transitionTo('Fall', ctx);
          return;
        }
        if (this.tryGroundActions(ctx)) {
          return;
        }
        if (ctx.input.moveY === 1 && ctx.isGrounded) {
          this.fsm.transitionTo('Crouch', ctx);
          return;
        }
        if (ctx.input.moveX !== 0) {
          this.facing = ctx.input.moveX;
          this.fsm.transitionTo('Run', ctx);
        }
      }
    });

    this.fsm.register('Run', {
      onUpdate: (ctx) => {
        if (!ctx.isGrounded && !ctx.buffer.canCoyoteJump()) {
          this.fsm.transitionTo('Fall', ctx);
          return;
        }
        if (this.tryGroundActions(ctx)) {
          return;
        }
        if (ctx.input.moveY === 1 && ctx.isGrounded) {
          this.fsm.transitionTo('Crouch', ctx);
          return;
        }
        if (ctx.input.moveX === 0) {
          this.fsm.transitionTo('Idle', ctx);
          return;
        }
        this.facing = ctx.input.moveX;
      }
    });

    this.fsm.register('Crouch', {
      onUpdate: (ctx) => {
        if (!ctx.isGrounded) {
          this.fsm.transitionTo('Fall', ctx);
          return;
        }
        if (this.tryGroundActions(ctx)) {
          return;
        }
        if (ctx.input.moveX !== 0) {
          this.facing = ctx.input.moveX;
        }
        if (ctx.input.moveY !== 1) {
          this.fsm.transitionTo(ctx.input.moveX !== 0 ? 'Run' : 'Idle', ctx);
        }
      }
    });

    this.fsm.register('Jump', {
      onUpdate: (ctx, _dtMs, frames) => {
        if (ctx.input.moveX !== 0) {
          this.facing = ctx.input.moveX;
        }
        if (ctx.onLadder && ctx.input.moveY === -1) {
          this.fsm.transitionTo('Climb', ctx);
          return;
        }
        if (ctx.input.attackPressed && ctx.stamina.consume(ctx.weapon.jumpAttack.staminaCost)) {
          this.fsm.transitionTo('JumpAttack', ctx);
          return;
        }
        if (ctx.isGrounded && frames > 2) {
          this.fsm.transitionTo(ctx.input.moveX !== 0 ? 'Run' : 'Idle', ctx);
          return;
        }
        if (frames >= 23) {
          this.fsm.transitionTo('Fall', ctx);
        }
      }
    });

    this.fsm.register('Fall', {
      onUpdate: (ctx) => {
        if (ctx.input.moveX !== 0) {
          this.facing = ctx.input.moveX;
        }
        if (ctx.onLadder && ctx.input.moveY === -1) {
          this.fsm.transitionTo('Climb', ctx);
          return;
        }
        // Coyote jump allowance right after walking off ledge
        if ((ctx.input.jumpPressed || ctx.buffer.hasBufferedJump()) && ctx.buffer.canCoyoteJump()) {
          ctx.buffer.consumeJump();
          ctx.buffer.consumeCoyote();
          this.events.jumped = true;
          this.fsm.transitionTo('Jump', ctx);
          return;
        }
        if (ctx.input.attackPressed && ctx.stamina.consume(ctx.weapon.jumpAttack.staminaCost)) {
          this.fsm.transitionTo('JumpAttack', ctx);
          return;
        }
        if (ctx.isGrounded) {
          this.fsm.transitionTo(ctx.input.moveX !== 0 ? 'Run' : 'Idle', ctx);
        }
      }
    });

    this.fsm.register('JumpAttack', {
      onEnter: () => {
        this.swingId += 1;
        this.lastAttackMaxCharged = false;
        this.events.attackStarted = 'jumpAttack';
      },
      onUpdate: (ctx, _dtMs, frames) => {
        const move = ctx.weapon.jumpAttack;
        if (
          move.cancelToDodgeFrame !== undefined &&
          frames >= move.cancelToDodgeFrame &&
          ctx.isGrounded &&
          ctx.buffer.peekCombat()?.action === 'dodge'
        ) {
          const entry = ctx.buffer.consumeCombat(['dodge']);
          if (entry && ctx.stamina.consume(COMBAT_CONSTANTS.DODGE_COST_ST)) {
            this.dodgeDirection = entry.moveX !== 0 ? entry.moveX : this.facing;
            this.fsm.transitionTo('DodgeRoll', ctx);
            return;
          }
        }
        if (frames >= move.totalFrames) {
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('Climb', {
      onUpdate: (ctx) => {
        if (ctx.input.jumpPressed) {
          this.events.jumped = true;
          this.fsm.transitionTo('Jump', ctx);
          return;
        }
        if (ctx.isGrounded && ctx.input.moveX !== 0) {
          this.facing = ctx.input.moveX;
          this.fsm.transitionTo('Run', ctx);
          return;
        }
        if (!ctx.onLadder) {
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('LightAttack', {
      onEnter: () => {
        this.swingId += 1;
        this.lastAttackMaxCharged = false;
        this.events.attackStarted = this.comboStep === 1 ? 'light1' : 'light2';
      },
      onUpdate: (ctx, dtMs, frames) => {
        const move = this.comboStep === 1 ? ctx.weapon.light1 : ctx.weapon.light2;

        // Zero-latency mobile trick: promote L1 startup to HeavyCharge if finger stays held >= 140 ms
        if (
          this.comboStep === 1 &&
          frames <= move.startupFrames &&
          ctx.input.attackHeld
        ) {
          this.attackHoldAccumMs += dtMs;
          if (this.attackHoldAccumMs >= LIGHT_TO_HEAVY_PROMOTE_MS) {
            this.chargeElapsedMs = this.attackHoldAccumMs;
            this.fsm.transitionTo('HeavyCharge', ctx);
            return;
          }
        }

        // Dodge cancel window (last-input-wins survival priority)
        if (
          move.cancelToDodgeFrame !== undefined &&
          frames >= move.cancelToDodgeFrame &&
          (ctx.input.dodgeParryPressed || ctx.buffer.peekCombat()?.action === 'dodge')
        ) {
          const consumed = ctx.buffer.consumeCombat(['dodge', 'parry']);
          const dir = ctx.input.moveX !== 0 ? ctx.input.moveX : (consumed?.moveX ?? 0);
          if (dir !== 0 && ctx.stamina.consume(COMBAT_CONSTANTS.DODGE_COST_ST)) {
            this.dodgeDirection = dir;
            this.facing = dir;
            this.fsm.transitionTo('DodgeRoll', ctx);
            return;
          }
        }

        // L1 -> L2 chain window (max 2-hit deliberate chain)
        if (
          this.comboStep === 1 &&
          move.cancelToNextFrame !== undefined &&
          frames >= move.cancelToNextFrame &&
          (ctx.input.attackPressed || ctx.buffer.peekCombat()?.action === 'lightAttack')
        ) {
          ctx.buffer.consumeCombat(['lightAttack']);
          if (ctx.stamina.consume(ctx.weapon.light2.staminaCost)) {
            this.comboStep = 2;
            this.fsm.transitionTo('LightAttack', ctx, true);
            return;
          }
        }

        if (frames >= move.totalFrames) {
          this.comboStep = 1;
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('HeavyCharge', {
      onEnter: () => {
        // Carry over initial hold time if promoted from L1 startup
        this.chargeElapsedMs = Math.max(this.chargeElapsedMs, LIGHT_TO_HEAVY_PROMOTE_MS);
      },
      onUpdate: (ctx, dtMs) => {
        this.chargeElapsedMs += dtMs;
        const released = !ctx.input.attackHeld;
        const autoRelease = this.chargeElapsedMs >= HEAVY_AUTO_RELEASE_MS;

        if (released || autoRelease) {
          const extraCost = Math.max(0, ctx.weapon.heavy.staminaCost - ctx.weapon.light1.staminaCost);
          ctx.stamina.forceDrain(extraCost);
          this.lastAttackMaxCharged = this.chargeElapsedMs >= MOBILE_ASSISTS_MS.HEAVY_FULL_CHARGE;
          this.chargeElapsedMs = 0;
          this.fsm.transitionTo('HeavyAttack', ctx);
        }
      }
    });

    this.fsm.register('HeavyAttack', {
      onEnter: () => {
        this.swingId += 1;
        this.events.attackStarted = 'heavy';
      },
      onUpdate: (ctx, _dtMs, frames) => {
        const move = ctx.weapon.heavy;
        if (
          move.cancelToDodgeFrame !== undefined &&
          frames >= move.cancelToDodgeFrame &&
          ctx.buffer.peekCombat()?.action === 'dodge'
        ) {
          const consumed = ctx.buffer.consumeCombat(['dodge']);
          if (consumed && ctx.stamina.consume(COMBAT_CONSTANTS.DODGE_COST_ST)) {
            this.dodgeDirection = consumed.moveX !== 0 ? consumed.moveX : this.facing;
            this.fsm.transitionTo('DodgeRoll', ctx);
            return;
          }
        }
        if (frames >= move.totalFrames) {
          this.comboStep = 1;
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('DodgeRoll', {
      onEnter: () => {
        this.events.dodgeStarted = true;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        const total =
          COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES +
          COMBAT_CONSTANTS.DODGE_IFRAMES +
          COMBAT_CONSTANTS.DODGE_RECOVERY_FRAMES;

        if (frames >= DODGE_CANCEL_FRAME) {
          const buffered = ctx.buffer.peekCombat();
          if (buffered?.action === 'lightAttack' && ctx.stamina.consume(ctx.weapon.light1.staminaCost)) {
            ctx.buffer.consumeCombat(['lightAttack']);
            this.comboStep = 1;
            this.fsm.transitionTo('LightAttack', ctx);
            return;
          }
        }

        if (frames >= total) {
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('Parry', {
      onEnter: () => {
        this.events.parryStarted = true;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        // Roll-latch during startup (first 2 frames = 33 ms): if player pushed direction right after tap, convert to roll
        const rollLatchFrames = Math.max(2, COMBAT_CONSTANTS.DODGE_STARTUP_FRAMES);
        if (frames <= rollLatchFrames && ctx.input.moveX !== 0) {
          const diff = Math.max(0, COMBAT_CONSTANTS.DODGE_COST_ST - 12);
          ctx.stamina.forceDrain(diff);
          this.dodgeDirection = ctx.input.moveX;
          this.facing = ctx.input.moveX;
          this.fsm.transitionTo('DodgeRoll', ctx);
          return;
        }

        const totalFailFrames =
          COMBAT_CONSTANTS.PARRY_STARTUP_FRAMES +
          COMBAT_CONSTANTS.PARRY_ACTIVE_FRAMES +
          COMBAT_CONSTANTS.PARRY_FAIL_RECOVERY_FRAMES;

        if (frames >= totalFailFrames) {
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('Riposte', {
      onEnter: () => {
        this.swingId += 1;
        this.lastAttackMaxCharged = false;
        this.events.riposteStarted = true;
        this.events.attackStarted = 'riposte';
      },
      onUpdate: (ctx, _dtMs, frames) => {
        if (frames >= ctx.weapon.riposte.totalFrames) {
          ctx.stamina.refund(COMBAT_CONSTANTS.RIPOSTE_STAMINA_REFUND);
          this.fsm.transitionTo('Idle', ctx);
        }
      }
    });

    this.fsm.register('LampToggle', {
      onEnter: () => {
        this.events.lampToggled = true;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        const duration = this.lampToggleTargetOn
          ? LAMP_CONSTANTS.TOGGLE_ON_FRAMES
          : LAMP_CONSTANTS.TOGGLE_OFF_FRAMES;
        if (frames >= duration) {
          this.fsm.transitionTo(ctx.input.moveX !== 0 ? 'Run' : 'Idle', ctx);
        }
      }
    });

    this.fsm.register('Heal', {
      onEnter: () => {
        this.healAppliedInAnim = false;
      },
      onUpdate: (ctx, _dtMs, frames) => {
        if (frames === COMBAT_CONSTANTS.HEAL_APPLY_FRAME && !this.healAppliedInAnim) {
          this.healAppliedInAnim = true;
          this.events.healApplied = true;
        }

        // Dodge cancel window from f42 (700 ms)
        if (
          frames >= HEAL_CANCEL_DODGE_FRAME &&
          (ctx.input.dodgeParryPressed || ctx.buffer.peekCombat()?.action === 'dodge')
        ) {
          const consumed = ctx.buffer.consumeCombat(['dodge']);
          const rawDir = ctx.input.moveX !== 0 ? ctx.input.moveX : (consumed?.moveX ?? 0);
          const dir: Direction = rawDir !== 0 ? rawDir : this.facing;
          if (ctx.stamina.consume(COMBAT_CONSTANTS.DODGE_COST_ST)) {
            this.dodgeDirection = dir;
            this.facing = dir;
            this.fsm.transitionTo('DodgeRoll', ctx);
            return;
          }
        }

        if (frames >= HEAL_TOTAL_FRAMES) {
          this.fsm.transitionTo('Idle', ctx);
        }
      }
    });

    this.fsm.register('Hurt', {
      onUpdate: (ctx, _dtMs, frames) => {
        if (frames >= HURT_STATE_FRAMES) {
          this.fsm.transitionTo(ctx.isGrounded ? 'Idle' : 'Fall', ctx);
        }
      }
    });

    this.fsm.register('Death', {});

    this.fsm.register('RestAtBarrel', {
      onEnter: (ctx) => {
        ctx.stamina.resetFull();
      },
      onUpdate: (ctx, _dtMs, frames) => {
        if (frames > 20 && (ctx.input.moveX !== 0 || ctx.input.dodgeParryPressed || ctx.input.jumpPressed)) {
          this.fsm.transitionTo('Idle', ctx);
        }
      }
    });
  }
}
