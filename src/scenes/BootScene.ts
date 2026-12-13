import Phaser from 'phaser';
import { gameServices } from '../entities/GameServices';
import { PALETTE_INT } from '../rendering/Palette';
import { PixelTextureFactory } from '../rendering/PixelTextureFactory';

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  NAME_ENGRAVING: 'NameEngravingScene',
  GAME: 'GameScene'
} as const;

/**
 * Generates all procedural pixel-art sheets, tiles, props, light masks, and animations,
 * initializes AudioManager + SaveManager + UnifiedInputManager, then starts NameEngravingScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE_INT.ABYSS_VOID);

    PixelTextureFactory.generateAll(this);
    gameServices.initializeRuntime();
    gameServices.input.setTouchControlsVisible(false);
    gameServices.setUtilityBarVisible(false);

    this.scene.start(SCENE_KEYS.NAME_ENGRAVING);
  }
}
