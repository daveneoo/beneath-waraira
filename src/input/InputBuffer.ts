import { MOBILE_ASSISTS_MS } from '../config/physicsConstants';
import type { AxisValue } from '../core/Types';

export type BufferedCombatAction =
  | 'lightAttack'
  | 'heavyAttack'
  | 'dodge'
  | 'parry'
  | 'heal'
  | 'lampToggle'
  | 'interact';

export interface BufferedCombatEntry {
  action: BufferedCombatAction;
  remainingMs: number;
  moveX: AxisValue;
}

/**
 * Mobile-calibrated input assist buffer:
 * - Coyote Time: 120 ms (7 frames @ 60Hz)
 * - Jump Buffer: 133 ms (8 frames @ 60Hz)
 * - Combat Buffer: 167 ms (10 frames @ 60Hz), depth 1 (last-input-wins)
 */
export class InputBuffer {
  private coyoteRemainingMs = 0;
  private jumpBufferRemainingMs = 0;
  private combatEntry: BufferedCombatEntry | null = null;

  public update(
    dtMs: number,
    isGrounded: boolean,
    jumpedIntentionally = false,
    rolledOffLedge = false
  ): void {
    if (dtMs < 0) {
      return;
    }

    if (isGrounded) {
      this.coyoteRemainingMs = MOBILE_ASSISTS_MS.COYOTE_TIME;
    } else if (jumpedIntentionally || rolledOffLedge) {
      this.coyoteRemainingMs = 0;
    } else if (this.coyoteRemainingMs > 0) {
      this.coyoteRemainingMs = Math.max(0, this.coyoteRemainingMs - dtMs);
    }

    if (this.jumpBufferRemainingMs > 0) {
      this.jumpBufferRemainingMs = Math.max(0, this.jumpBufferRemainingMs - dtMs);
    }

    if (this.combatEntry !== null) {
      this.combatEntry.remainingMs -= dtMs;
      if (this.combatEntry.remainingMs <= 0) {
        this.combatEntry = null;
      }
    }
  }

  public canCoyoteJump(): boolean {
    return this.coyoteRemainingMs > 0;
  }

  public getCoyoteRemainingMs(): number {
    return this.coyoteRemainingMs;
  }

  public consumeCoyote(): void {
    this.coyoteRemainingMs = 0;
  }

  public bufferJump(): void {
    this.jumpBufferRemainingMs = MOBILE_ASSISTS_MS.JUMP_BUFFER;
  }

  public hasBufferedJump(): boolean {
    return this.jumpBufferRemainingMs > 0;
  }

  public consumeJump(): boolean {
    if (this.jumpBufferRemainingMs <= 0) {
      return false;
    }
    this.jumpBufferRemainingMs = 0;
    return true;
  }

  /**
   * Depth-1 last-input-wins buffer: pressing Dodge overrides a previously queued Attack.
   */
  public bufferCombat(action: BufferedCombatAction, moveX: AxisValue = 0): void {
    this.combatEntry = {
      action,
      remainingMs: MOBILE_ASSISTS_MS.COMBAT_INPUT_BUFFER,
      moveX
    };
  }

  public peekCombat(): BufferedCombatEntry | null {
    return this.combatEntry;
  }

  public consumeCombat(allowed?: readonly BufferedCombatAction[]): BufferedCombatEntry | null {
    if (!this.combatEntry) {
      return null;
    }
    if (allowed && !allowed.includes(this.combatEntry.action)) {
      return null;
    }
    const entry = this.combatEntry;
    this.combatEntry = null;
    return entry;
  }

  public clear(): void {
    this.coyoteRemainingMs = 0;
    this.jumpBufferRemainingMs = 0;
    this.combatEntry = null;
  }
}
