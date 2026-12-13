import { LAMP_CONSTANTS } from '../config/physicsConstants';
import type { Direction, LampState, Vec2 } from '../core/Types';

const VACIADO_AGGRO_OFF_STAND_BACK_PX = 28;
const VACIADO_AGGRO_OFF_CROUCH_BACK_PX = 16;
const CAIMAN_VISIBLE_OFF_PX = 40;

const REACTION_MS_ON = 450;
const REACTION_MS_OFF_STAND = 900;
const REACTION_MS_OFF_CROUCH = 1200;

/**
 * Pure Light vs. Ash tactical system (Oil Lamp ON/OFF).
 * No consumable fuel grind: cost is purely tactical (aggro vs. visibility/secrets/traps).
 */
export class LampLightSystem {
  private on: boolean;
  private flickerRemainingMs = 0;
  private flickerPhase = 0;
  private readonly secretExposureMs = new Map<string, number>();
  private readonly revealedSecrets = new Set<string>();

  constructor(initialOn = false) {
    this.on = initialOn;
  }

  public isOn(): boolean {
    return this.on;
  }

  public setOn(value: boolean): boolean {
    if (this.on === value) {
      return false;
    }
    this.on = value;
    if (!this.on) {
      this.flickerRemainingMs = 0;
    }
    return true;
  }

  public toggle(): boolean {
    this.on = !this.on;
    if (!this.on) {
      this.flickerRemainingMs = 0;
    }
    return this.on;
  }

  /**
   * Heavy hits or shallow splashes momentarily halve lamp stability without consuming oil.
   */
  public triggerDisruptionFlicker(durationMs: number = LAMP_CONSTANTS.DISRUPTION_FLICKER_MS): void {
    if (!this.on) {
      return;
    }
    this.flickerRemainingMs = Math.max(this.flickerRemainingMs, durationMs);
  }

  public extinguishFromWater(): void {
    this.on = false;
    this.flickerRemainingMs = 0;
  }

  public clearDisruption(): void {
    this.flickerRemainingMs = 0;
  }

  public update(dtMs: number): void {
    if (dtMs <= 0) {
      return;
    }
    this.flickerPhase += dtMs * 0.018;
    if (this.flickerRemainingMs > 0) {
      this.flickerRemainingMs = Math.max(0, this.flickerRemainingMs - dtMs);
    }
  }

  public getState(): LampState {
    const isFlickering = this.on && this.flickerRemainingMs > 0;
    const disruptionScale = isFlickering ? 0.55 + 0.15 * Math.sin(this.flickerPhase * 4.5) : 1;
    const organicWave = this.on ? 0.96 + 0.04 * Math.sin(this.flickerPhase) : 0;

    return {
      on: this.on,
      flickerRemainingMs: this.flickerRemainingMs,
      haloRadiusPx: this.on
        ? Math.round(LAMP_CONSTANTS.ON_HALO_RADIUS_PX * disruptionScale)
        : LAMP_CONSTANTS.OFF_HALO_RADIUS_PX,
      coneRangePx: this.on
        ? Math.round(LAMP_CONSTANTS.ON_CONE_RANGE_PX * disruptionScale)
        : 0,
      coneAngleDeg: this.on ? LAMP_CONSTANTS.ON_CONE_ANGLE_DEG : 0,
      effectiveIntensity: this.on ? organicWave * disruptionScale : 0.2
    };
  }

  /**
   * Exact Hollowed (Vaciado) aggro radius table from docs/04-combat-and-mobile-controls.md.
   */
  public getVaciadoAggroRadiusPx(playerCrouching: boolean, playerBehindEnemy: boolean): number {
    if (this.on) {
      const base = playerBehindEnemy
        ? LAMP_CONSTANTS.VACIADO_AGGRO_ON_BACK_PX
        : LAMP_CONSTANTS.VACIADO_AGGRO_ON_FRONT_PX;
      return this.flickerRemainingMs > 0 ? Math.round(base * 0.75) : base;
    }
    if (playerCrouching) {
      return playerBehindEnemy
        ? VACIADO_AGGRO_OFF_CROUCH_BACK_PX
        : LAMP_CONSTANTS.VACIADO_AGGRO_OFF_CROUCH_PX;
    }
    return playerBehindEnemy
      ? VACIADO_AGGRO_OFF_STAND_BACK_PX
      : LAMP_CONSTANTS.VACIADO_AGGRO_OFF_STAND_PX;
  }

  public getVaciadoReactionMs(playerCrouching: boolean): number {
    if (this.on) {
      return REACTION_MS_ON;
    }
    return playerCrouching ? REACTION_MS_OFF_CROUCH : REACTION_MS_OFF_STAND;
  }

  public getNoiseAlertRadiusPx(playerCrouching: boolean, inShallowWater: boolean): number {
    if (this.on) {
      return inShallowWater ? 104 : 72;
    }
    if (playerCrouching) {
      return inShallowWater ? 32 : 18;
    }
    return inShallowWater ? 80 : 48;
  }

  public isPointIlluminated(
    origin: Vec2,
    facing: Direction,
    target: Vec2,
    maxConeOverridePx?: number
  ): boolean {
    const state = this.getState();
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distSq = dx * dx + dy * dy;

    if (distSq <= state.haloRadiusPx * state.haloRadiusPx) {
      return true;
    }
    if (!this.on || state.coneRangePx <= 0) {
      return false;
    }

    const coneRange = maxConeOverridePx !== undefined
      ? Math.min(state.coneRangePx, maxConeOverridePx)
      : state.coneRangePx;

    if (distSq > coneRange * coneRange) {
      return false;
    }
    if (dx * facing < 0) {
      return false;
    }

    const angleRad = Math.atan2(Math.abs(dy), Math.abs(dx));
    const halfConeRad = ((state.coneAngleDeg * 0.5) * Math.PI) / 180;
    return angleRad <= halfConeRad;
  }

  public canSeeFragilePlank(origin: Vec2, facing: Direction, plankCenter: Vec2): boolean {
    if (!this.on) {
      return false;
    }
    return this.isPointIlluminated(origin, facing, plankCenter, LAMP_CONSTANTS.PLANK_TELL_RADIUS_PX);
  }

  public updateSecretExposure(
    secretId: string,
    origin: Vec2,
    facing: Direction,
    secretCenter: Vec2,
    dtMs: number,
    revealRadiusPx: number = LAMP_CONSTANTS.SECRET_REVEAL_RADIUS_PX
  ): boolean {
    if (this.revealedSecrets.has(secretId)) {
      return true;
    }
    if (!this.on) {
      this.secretExposureMs.set(secretId, 0);
      return false;
    }
    const dx = secretCenter.x - origin.x;
    const dy = secretCenter.y - origin.y;
    const inRadius = dx * dx + dy * dy <= revealRadiusPx * revealRadiusPx;
    const lit = inRadius && this.isPointIlluminated(origin, facing, secretCenter, revealRadiusPx);

    if (!lit) {
      this.secretExposureMs.set(secretId, 0);
      return false;
    }

    const next = (this.secretExposureMs.get(secretId) ?? 0) + dtMs;
    this.secretExposureMs.set(secretId, next);
    if (next >= LAMP_CONSTANTS.SECRET_REVEAL_DURATION_MS) {
      this.revealedSecrets.add(secretId);
      return true;
    }
    return false;
  }

  public isSecretRevealed(secretId: string): boolean {
    return this.revealedSecrets.has(secretId);
  }

  public markSecretRevealed(secretId: string): void {
    this.revealedSecrets.add(secretId);
  }

  public canSeeCaiman(origin: Vec2, facing: Direction, caimanPos: Vec2): boolean {
    const dx = caimanPos.x - origin.x;
    const dy = caimanPos.y - origin.y;
    const distSq = dx * dx + dy * dy;
    if (!this.on) {
      return distSq <= CAIMAN_VISIBLE_OFF_PX * CAIMAN_VISIBLE_OFF_PX;
    }
    return (
      distSq <= LAMP_CONSTANTS.CAIMAN_VISIBLE_ON_PX * LAMP_CONSTANTS.CAIMAN_VISIBLE_ON_PX &&
      this.isPointIlluminated(origin, facing, caimanPos, LAMP_CONSTANTS.CAIMAN_VISIBLE_ON_PX)
    );
  }

  public doesLightAttractCaiman(origin: Vec2, caimanPos: Vec2): boolean {
    if (!this.on) {
      return false;
    }
    const dx = caimanPos.x - origin.x;
    const dy = caimanPos.y - origin.y;
    return dx * dx + dy * dy <= LAMP_CONSTANTS.CAIMAN_LIGHT_ATTRACT_PX * LAMP_CONSTANTS.CAIMAN_LIGHT_ATTRACT_PX;
  }

  public doesLightFlashStunCaiman(origin: Vec2, facing: Direction, caimanPos: Vec2): boolean {
    if (!this.on) {
      return false;
    }
    const dx = caimanPos.x - origin.x;
    const dy = caimanPos.y - origin.y;
    const distSq = dx * dx + dy * dy;
    return (
      distSq <= LAMP_CONSTANTS.CAIMAN_FLASH_STUN_PX * LAMP_CONSTANTS.CAIMAN_FLASH_STUN_PX &&
      dx * facing >= 0
    );
  }
}
