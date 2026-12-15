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
  const hues = [0xcc8050, 0xc29557, 0x4aa3ac, 0xb498c8, 0x9cbc73];
  for (const [index, sector] of level.sectors.slice(7).entries()) {
    const g = scene.add.graphics().setDepth(D.PROPS_BACK);
    const { x, w } = sector.bounds;
    const hue = hues[index]!;
    for (const floor of [87, 100, 113]) {
      const y = floor * t;
      g.fillStyle(hue, 0.1).fillRect(x * t, y - 173, w * t, 171);
      g.fillStyle(hue, 0.42)
        .fillRect(x * t, y - 153, w * t, 3)
        .fillRect(x * t, y - 146, w * t, 1);
      for (let px = x * t + 62; px < (x + w) * t - 51; px += 116) {
        g.fillStyle(0x101921, 0.95).fillRect(px - 49, y - 114, 98, 114);
        g.fillStyle(hue, 0.46).fillRect(px - 49, y - 114, 98, 4);
        if (index === 0) {
          for (const r of [25, 18, 7]) g.lineStyle(3, hue, 0.46).strokeCircle(px, y - 64, r);
          for (let j = 0; j < 8; j++)
            g.fillStyle(hue, 0.4).fillRect(
              px + Math.round(27 * Math.sin(j * 0.785)) - 3,
              y - 67 + Math.round(27 * Math.cos(j * 0.785)),
              7,
              7
            );
          g.fillStyle(hue, 0.4).fillRect(px - 34, y - 18, 68, 4);
        } else if (index === 1) {
          for (let j = 0; j < 8; j++)
            g.fillStyle(j % 2 ? hue : 0x994538, 0.65).fillRect(
              px - 48 + j * 12,
              y - 97,
              12,
              21 + (j % 2) * 4
            );
          g.fillStyle(0x664232).fillRect(px - 44, y - 28, 88, 28);
          for (let j = 0; j < 5; j++)
            g.fillStyle(hue, 0.55).fillRect(px - 40 + j * 16, y - 34 - (j % 3) * 4, 14, 6 + (j % 3) * 4);
        } else if (index === 2) {
          g.lineStyle(6, hue, 0.38).strokeCircle(px, y - 59, 40);
          for (let j = -3; j <= 3; j++) g.fillStyle(hue, 0.25).fillRect(px + 9 * j, y - 84, 3, 50);
          g.fillStyle(hue, 0.4).fillRect(px - 54, y - 7, 108, 3);
        } else {
          for (let j = 0; j < 6; j++)
            g.fillStyle(hue, 0.12).fillRect(px - 27 + j * 4, y - 94 - j * 5, 54 - j * 8, 57 + j * 5);
          g.fillStyle(0x0c1520)
            .fillRect(px - 2, y - 118, 4, 82)
            .fillRect(px - 29, y - 85, 58, 4);
          for (let j = -1; j < 2; j++)
            g.fillStyle(0xeac185)
              .fillRect(px + j * 10, y - 15, 2, 10)
              .fillStyle(0xffba59)
              .fillRect(px + j * 10, y - 19, 2, 3);
        }
        g.fillStyle(hue, 0.6).fillRect(px - 16, y - 139, 32, 2);
      }
    }
  }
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
