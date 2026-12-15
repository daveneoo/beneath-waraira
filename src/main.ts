import Phaser from 'phaser';
import { createPhaserGameConfig } from './config/gameConfig';
import { computeLogicalViewportSize } from './config/performanceBudget';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { NameEngravingScene } from './scenes/NameEngravingScene';
import { SurfaceEndingScene } from './scenes/SurfaceEndingScene';

function bootApplication(): Phaser.Game {
  const container = document.getElementById('game-container');
  const rect = container?.getBoundingClientRect();

  const config = createPhaserGameConfig({
    parent: container ?? 'game-container',
    scenes: [BootScene, NameEngravingScene, GameScene, SurfaceEndingScene],
    containerWidth: rect?.width || window.innerWidth,
    containerHeight: rect?.height || window.innerHeight
  });

  const game = new Phaser.Game(config);

  const handleResize = (): void => {
    const nextRect = container?.getBoundingClientRect();
    const nextSize = computeLogicalViewportSize(
      nextRect?.width || window.innerWidth,
      nextRect?.height || window.innerHeight
    );
    if (game.scale.width !== nextSize.width || game.scale.height !== nextSize.height) {
      game.scale.resize(nextSize.width, nextSize.height);
    }
  };

  window.addEventListener('resize', handleResize, { passive: true });
  window.addEventListener('orientationchange', handleResize, { passive: true });

  return game;
}

bootApplication();
