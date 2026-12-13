import Phaser from 'phaser';
import { VIEWPORT, computeLogicalViewportSize } from './performanceBudget';

export const GAME_BACKGROUND_COLOR = '#080A0D';

export interface CreateGameConfigOptions {
  parent?: string | HTMLElement;
  scenes: Phaser.Types.Scenes.SceneType[];
  containerWidth?: number;
  containerHeight?: number;
}

export function createPhaserGameConfig(
  options: CreateGameConfigOptions
): Phaser.Types.Core.GameConfig {
  const viewport =
    options.containerWidth !== undefined && options.containerHeight !== undefined
      ? computeLogicalViewportSize(options.containerWidth, options.containerHeight)
      : { width: VIEWPORT.BASE_WIDTH, height: VIEWPORT.BASE_HEIGHT };

  return {
    type: Phaser.AUTO,
    parent: options.parent ?? 'game-container',
    width: viewport.width,
    height: viewport.height,
    backgroundColor: GAME_BACKGROUND_COLOR,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    powerPreference: 'high-performance',
    input: {
      activePointers: 4
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: viewport.width,
      height: viewport.height,
      min: {
        width: VIEWPORT.MIN_WIDTH,
        height: VIEWPORT.FIXED_HEIGHT
      },
      max: {
        width: 2400,
        height: 1080
      }
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false
      }
    },
    scene: options.scenes
  };
}
