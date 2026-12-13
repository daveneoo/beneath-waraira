import { COMBAT_CONSTANTS } from '../config/physicsConstants';

export type StaminaRegenMode = 'idle' | 'run' | 'blocked';

export interface StaminaSnapshot {
  current: number;
  max: number;
  exhausted: boolean;
  regenDelayRemainingMs: number;
}

const RUN_REGEN_PER_SEC = 30;
const EXHAUSTED_REGEN_PER_SEC = 24;
const EXHAUSTED_RECOVERY_THRESHOLD = 25;

/**
 * Dark Souls III-inspired stamina manager with "last breath" negative debt (-20 ST)
 * and exhaustion penalty when depleted.
 */
export class StaminaSystem {
  private current: number;
  private max: number;
  private exhausted = false;
  private regenDelayRemainingMs = 0;
  private regenMultiplier = 1;

  constructor(maxStamina: number = COMBAT_CONSTANTS.PLAYER_BASE_STAMINA) {
    this.max = Math.max(1, maxStamina);
    this.current = this.max;
  }

  /**
   * "Last breath" rule: if current > 0 and not exhausted, the player may initiate
   * any action even if cost exceeds remaining stamina (dipping into negative debt).
   */
  public canPerformAction(): boolean {
    return !this.exhausted && this.current > 0;
  }

  public consume(cost: number): boolean {
    if (cost <= 0) {
      return true;
    }
    if (!this.canPerformAction()) {
      return false;
    }
    this.current = Math.max(COMBAT_CONSTANTS.STAMINA_NEGATIVE_DEBT_FLOOR, this.current - cost);
    if (this.current <= 0) {
      this.exhausted = true;
      this.regenDelayRemainingMs = COMBAT_CONSTANTS.STAMINA_EXHAUST_DELAY_MS;
    } else {
      this.regenDelayRemainingMs = Math.max(
        this.regenDelayRemainingMs,
        COMBAT_CONSTANTS.STAMINA_REGEN_DELAY_MS
      );
    }
    return true;
  }

  /**
   * Used for parry-graze penalty or scripted drain even while already low.
   */
  public forceDrain(cost: number): void {
    if (cost <= 0) {
      return;
    }
    this.current = Math.max(COMBAT_CONSTANTS.STAMINA_NEGATIVE_DEBT_FLOOR, this.current - cost);
    if (this.current <= 0) {
      this.exhausted = true;
      this.regenDelayRemainingMs = COMBAT_CONSTANTS.STAMINA_EXHAUST_DELAY_MS;
    } else {
      this.regenDelayRemainingMs = Math.max(
        this.regenDelayRemainingMs,
        COMBAT_CONSTANTS.STAMINA_REGEN_DELAY_MS
      );
    }
  }

  public refund(amount: number): void {
    if (amount <= 0) {
      return;
    }
    this.current = Math.min(this.max, this.current + amount);
    if (this.exhausted && this.current >= EXHAUSTED_RECOVERY_THRESHOLD) {
      this.exhausted = false;
    }
  }

  public update(dtMs: number, mode: StaminaRegenMode): void {
    if (dtMs <= 0) {
      return;
    }
    if (mode === 'blocked') {
      return;
    }
    if (this.regenDelayRemainingMs > 0) {
      this.regenDelayRemainingMs = Math.max(0, this.regenDelayRemainingMs - dtMs);
      return;
    }
    if (this.current >= this.max) {
      this.current = this.max;
      return;
    }

    const baseRate = this.exhausted
      ? EXHAUSTED_REGEN_PER_SEC
      : mode === 'run'
        ? RUN_REGEN_PER_SEC
        : COMBAT_CONSTANTS.STAMINA_REGEN_PER_SEC;

    const delta = baseRate * this.regenMultiplier * (dtMs / 1000);
    this.current = Math.min(this.max, this.current + delta);

    if (this.exhausted && this.current >= EXHAUSTED_RECOVERY_THRESHOLD) {
      this.exhausted = false;
    }
  }

  public setRegenMultiplier(multiplier: number): void {
    this.regenMultiplier = Math.max(0.1, multiplier);
  }

  public resetFull(): void {
    this.current = this.max;
    this.exhausted = false;
    this.regenDelayRemainingMs = 0;
  }

  public getCurrent(): number {
    return this.current;
  }

  public getDisplayCurrent(): number {
    return Math.max(0, this.current);
  }

  public getMax(): number {
    return this.max;
  }

  public isExhausted(): boolean {
    return this.exhausted;
  }

  public getSnapshot(): StaminaSnapshot {
    return {
      current: this.current,
      max: this.max,
      exhausted: this.exhausted,
      regenDelayRemainingMs: this.regenDelayRemainingMs
    };
  }
}
