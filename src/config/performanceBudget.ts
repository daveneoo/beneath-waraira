export const VIEWPORT = {
  BASE_WIDTH: 480,
  BASE_HEIGHT: 270,
  MIN_WIDTH: 480,
  MAX_WIDTH: 600,
  FIXED_HEIGHT: 270,
  MIN_ASPECT_RATIO: 16 / 9,
  MAX_ASPECT_RATIO: 20 / 9
} as const;

export const PERFORMANCE_BUDGET = {
  TARGET_FPS: 60,
  FRAME_TIME_BUDGET_MS: 16.67,
  FRAME_TIME_SAFE_TARGET_MS: 11.0,
  MAX_DRAW_CALLS: 45,
  MAX_DYNAMIC_POINT_LIGHTS: 8,
  MAX_PARTICLES_NORMAL: 120,
  MAX_PARTICLES_THERMAL: 60,
  MAX_ATLAS_DIMENSION_PX: 2048,
  MAX_VRAM_MB: 48,
  MAX_RAM_MB: 180,
  MAX_AUDIO_VOICES_NORMAL: 16,
  MAX_AUDIO_VOICES_THERMAL: 12,
  THERMAL_DOWNGRADE_FPS: 52,
  THERMAL_RECOVERY_FPS: 56,
  THERMAL_SAMPLE_WINDOW_MS: 3000
} as const;

export interface QualityProfile {
  readonly lowPowerThermalMode: boolean;
  readonly maxParticles: number;
  readonly maxAudioVoices: number;
  readonly enableSecondaryWaterReflection: boolean;
  readonly fogUpdateHz: 30 | 60;
}

export function getQualityProfile(lowPowerThermalMode: boolean): QualityProfile {
  if (lowPowerThermalMode) {
    return {
      lowPowerThermalMode: true,
      maxParticles: PERFORMANCE_BUDGET.MAX_PARTICLES_THERMAL,
      maxAudioVoices: PERFORMANCE_BUDGET.MAX_AUDIO_VOICES_THERMAL,
      enableSecondaryWaterReflection: false,
      fogUpdateHz: 30
    };
  }

  return {
    lowPowerThermalMode: false,
    maxParticles: PERFORMANCE_BUDGET.MAX_PARTICLES_NORMAL,
    maxAudioVoices: PERFORMANCE_BUDGET.MAX_AUDIO_VOICES_NORMAL,
    enableSecondaryWaterReflection: true,
    fogUpdateHz: 60
  };
}

/**
 * Computes pixel-perfect logical width for a fixed 270px height across 16:9..20:9 displays.
 */
export function computeLogicalViewportSize(
  containerWidth: number,
  containerHeight: number
): { width: number; height: number } {
  if (containerWidth <= 0 || containerHeight <= 0) {
    return { width: VIEWPORT.BASE_WIDTH, height: VIEWPORT.BASE_HEIGHT };
  }

  const aspect = Math.min(
    VIEWPORT.MAX_ASPECT_RATIO,
    Math.max(VIEWPORT.MIN_ASPECT_RATIO, containerWidth / containerHeight)
  );
  const rawWidth = Math.round(VIEWPORT.FIXED_HEIGHT * aspect);
  const evenWidth = rawWidth % 2 === 0 ? rawWidth : rawWidth + 1;
  const clampedWidth = Math.min(VIEWPORT.MAX_WIDTH, Math.max(VIEWPORT.MIN_WIDTH, evenWidth));

  return {
    width: clampedWidth,
    height: VIEWPORT.FIXED_HEIGHT
  };
}
