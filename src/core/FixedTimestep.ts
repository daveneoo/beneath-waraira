import { TIMESTEP } from '../config/physicsConstants';

export interface FixedTimestepOptions {
  fixedDtMs?: number;
  maxDeltaMs?: number;
  maxStepsPerFrame?: number;
}

export interface FixedStepResult {
  stepsExecuted: number;
  alpha: number;
}

/**
 * Deterministic 60Hz fixed-timestep accumulator that decouples simulation from 90Hz/120Hz display refresh rates.
 */
export class FixedTimestep {
  public readonly fixedDtMs: number;
  public readonly fixedDtSec: number;
  private readonly maxDeltaMs: number;
  private readonly maxStepsPerFrame: number;
  private accumulatorMs = 0;
  private totalTicks = 0;

  constructor(options: FixedTimestepOptions = {}) {
    this.fixedDtMs = options.fixedDtMs ?? TIMESTEP.FIXED_DT_MS;
    this.fixedDtSec = this.fixedDtMs / 1000;
    this.maxDeltaMs = options.maxDeltaMs ?? TIMESTEP.MAX_FRAME_DELTA_MS;
    this.maxStepsPerFrame = options.maxStepsPerFrame ?? TIMESTEP.MAX_STEPS_PER_FRAME;
  }

  public advance(rawDeltaMs: number, onStep: (dtSec: number, tick: number) => void): FixedStepResult {
    if (!Number.isFinite(rawDeltaMs) || rawDeltaMs <= 0) {
      return {
        stepsExecuted: 0,
        alpha: this.accumulatorMs / this.fixedDtMs
      };
    }

    const clampedDelta = Math.min(rawDeltaMs, this.maxDeltaMs);
    this.accumulatorMs += clampedDelta;

    let stepsExecuted = 0;
    while (this.accumulatorMs >= this.fixedDtMs && stepsExecuted < this.maxStepsPerFrame) {
      this.accumulatorMs -= this.fixedDtMs;
      this.totalTicks += 1;
      stepsExecuted += 1;
      onStep(this.fixedDtSec, this.totalTicks);
    }

    if (stepsExecuted >= this.maxStepsPerFrame && this.accumulatorMs >= this.fixedDtMs) {
      this.accumulatorMs = this.accumulatorMs % this.fixedDtMs;
    }

    return {
      stepsExecuted,
      alpha: this.accumulatorMs / this.fixedDtMs
    };
  }

  public getTicks(): number {
    return this.totalTicks;
  }

  public getAccumulatorMs(): number {
    return this.accumulatorMs;
  }

  public reset(): void {
    this.accumulatorMs = 0;
    this.totalTicks = 0;
  }
}
