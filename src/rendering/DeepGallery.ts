import type Phaser from 'phaser';
import type { LevelData } from '../core/Types';
import { RENDER_DEPTHS as D } from './Palette';

// One static graphics batch per underground sector. Coordinates are in world pixels.
export function buildGallery(scene: Phaser.Scene, level: LevelData): void {
  const t = level.tileSize;
  const label = (x: number, y: number, name: string, color = '#bbd5cd') =>
    scene.add
      .text(Math.round(x * t), y * t, name, {
        fontFamily: 'monospace',
        fontSize: '9px',
        backgroundColor: '#101820',
        color,
        padding: { x: 4, y: 3 }
      })
      .setOrigin(0.5, 1)
      .setDepth(D.PROPS_BACK);
  label(115.5, 44, '↓ MERCADO · S / ▼');
  label(105, 84, '← TALLERES     GUAIRE ↓');
  label(126, 97, '↑ G-3    /    OFRENDA ↓');
  label(159, 84, '← CANAL   /   SANTUARIO →');
  label(27, 97, '↑ RADIO 04     ↓ TALLER');
  label(43, 109, 'EL REMACHADOR', '#ffb568');
  label(172, 109, 'LA CAMPANERA', '#d4adff');
  label(218, 96, 'SIN LLAMA', '#d1ec8d');
  label(192, 97, 'III · LUZ', '#c7a7ef');
  label(46, 43, 'T-1');
  label(164, 44, 'G-3');
  const altar = scene.add.graphics().setDepth(D.PROPS_BACK);
  altar
    .fillStyle(0x58645a)
    .fillRect(3468, 1596, 56, 4)
    .fillRect(3476, 1589, 40, 7)
    .fillStyle(0xe7c884)
    .fillRect(3472, 1586, 48, 3);
  for (const x of [46, 115, 164]) {
    for (let y = 53; y < 83; y += 6) {
      altar.fillStyle(0x26414b, 0.85).fillRect(x * t - 14, y * t, 44, 4);
      altar.fillStyle(0xf2b85d, 0.85).fillRect(x * t - 12, y * t, 4, 3);
    }
  }
  for (const sec of level.secrets.filter((s) => s.type === 'lamp_cache')) {
    const px = (sec.x + 1.5) * t,
      py = (sec.y + 2) * t;
    for (const dx of [-6, 0, 6]) altar.fillStyle(0xba9acf, 0.8).fillRect(px + dx, py - 5, 2, 4);
  }
}

export function drawCane(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  dir: number,
  time: number,
  swing: boolean
): void {
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.004);
  const dx = dir * (swing ? 5 : 2),
    dy = swing ? -1 : -5;
  const tip = x + dx * 5,
    top = y + dy * 5;
  for (let k = 1; k <= 4; k++) g.fillStyle(0xbfee66, 0.03 + pulse * 0.012).fillCircle(tip, top, k * 5);
  for (let i = 0; i < 5; i++) {
    g.lineStyle(4, 0x3b631e).lineBetween(x + i * dx, y + i * dy, x + (i + 1) * dx, y + (i + 1) * dy);
    g.lineStyle(2, 0xb3df64).lineBetween(x + i * dx, y + i * dy, x + (i + 1) * dx, y + (i + 1) * dy);
    g.fillStyle(0xffdf80).fillRect(x + i * dx - 1, y + i * dy, 3, 2);
  }
  g.lineStyle(2, 0xd5f977)
    .lineBetween(tip, top, tip - dir * 3, top - 6)
    .lineBetween(tip, top, tip + dir * 6, top - 4);
  for (let i = 0; i < 4; i++)
    g.fillStyle(0xffea92, pulse).fillRect(
      tip + Math.round(Math.cos(i * 2 + time * 0.002) * 10),
      top + 7 - ((time * 0.013 + i * 5) % 20),
      1,
      2
    );
}
