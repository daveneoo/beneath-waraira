import Phaser from 'phaser';
import { gameServices } from '../entities/GameServices';
import { PALETTE_INT } from '../rendering/Palette';
import { PixelTextureFactory } from '../rendering/PixelTextureFactory';

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  NAME_ENGRAVING: 'NameEngravingScene',
  GAME: 'GameScene',
  SURFACE_ENDING: 'SurfaceEndingScene'
} as const;

/**
 * Generates all procedural pixel-art sheets, tiles, props, light masks, and animations,
 * initializes AudioManager + SaveManager + UnifiedInputManager, then starts NameEngravingScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  public preload(): void {
    this.load.image('vault-art',new URL('../rendering/bovedas.png',import.meta.url).href);
    this.load.image('valley-art',new URL('../rendering/valle.png',import.meta.url).href);
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(PALETTE_INT.ABYSS_VOID);

    PixelTextureFactory.generateAll(this);
    gameServices.initializeRuntime();
    gameServices.input.setTouchControlsVisible(false);
    gameServices.setUtilityBarVisible(false);

    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (params?.get('ending') === '1') {
      this.scene.start(SCENE_KEYS.SURFACE_ENDING);
      return;
    }

    this.scene.start(SCENE_KEYS.NAME_ENGRAVING);
  }
}
