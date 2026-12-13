/**
 * Manages frame-accurate combat freeze frames (hitstop) for parry, heavy hits, riposte, and death.
 */
export class HitstopManager {
  private remainingFrames = 0;
  private activeReason = '';

  public trigger(frames: number, reason = 'combat'): void {
    const clamped = Math.max(0, Math.round(frames));
    if (clamped > this.remainingFrames) {
      this.remainingFrames = clamped;
      this.activeReason = reason;
    }
  }

  /**
   * Consumes one simulation tick if hitstop is active.
   * Returns true while simulation should stay frozen.
   */
  public consumeTick(): boolean {
    if (this.remainingFrames <= 0) {
      return false;
    }
    this.remainingFrames -= 1;
    if (this.remainingFrames === 0) {
      this.activeReason = '';
    }
    return true;
  }

  public isFrozen(): boolean {
    return this.remainingFrames > 0;
  }

  public getRemainingFrames(): number {
    return this.remainingFrames;
  }

  public getActiveReason(): string {
    return this.activeReason;
  }

  public clear(): void {
    this.remainingFrames = 0;
    this.activeReason = '';
  }
}
