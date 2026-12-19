import type Phaser from 'phaser';
import type { LevelSectorDef } from '../core/Types';

// Each quadrant supplies a separate wide plate. The texture is shared by both
// cameras during a sector change. Only the two visible frames are submitted.
const views: Record<string, number> = {
  S01: 0,
  S02: 1,
  S03: 4,
  S04: 6,
  S05: 0,
  S06: 1,
  S07: 5,
  S08: 3,
  S09: 7,
  S10: 2,
  S11: 6,
  S12: 3,
};
const tint: Record<string, number> = {
  S05: 0x9de1ee,
  S06: 0xffccaa,
  S11: 0x92bcc7,
  S12: 0xddaafc,
};
const lamps = [
  [
    [114, 104],
    [211, 171],
    [549, 189],
    [724, 321],
  ],
  [
    [69, 190],
    [731, 190],
  ],
  [
    [171, 89],
    [253, 192],
    [380, 165],
    [565, 229],
    [694, 156],
  ],
  [
    [93, 276],
    [320, 326],
    [565, 354],
    [671, 301],
  ],
  [
    [607, 34],
    [565, 300],
  ],
  [
    [619, 147],
    [670, 236],
    [738, 240],
  ],
  [
    [211, 194],
    [440, 146],
    [674, 223],
  ],
  [
    [446, 355],
    [361, 211],
    [568, 271],
  ],
];
export class StationDetail {
  private front: Phaser.GameObjects.Image;
  private back: Phaser.GameObjects.Image;
  private lights: Phaser.GameObjects.Image[] = [];
  private zone = '';
  private age = 0;
  private elapsed = 0;
  private width = 480;
  constructor(private scene: Phaser.Scene) {
    for (const [i, key] of ['vault-art', 'valley-art'].entries()) {
      if (!scene.textures.exists(key)) continue;
      const tex = scene.textures.get(key);
      for (let j = 0; j < 4; j++) {
        const id = 'room' + (i * 4 + j);
        if (!tex.has(id))
          tex.add(
            id,
            0,
            (j % 2) * 836 + 3,
            Math.floor(j / 2) * 470 + 3,
            830,
            464,
          );
      }
    }
    const make = () =>
      scene.add
        .image(0, 0, 'vault-art', 'room0')
        .setScrollFactor(0)
        .setOrigin(0)
        .setVisible(false);
    this.front = make();
    this.back = make();
    if (!scene.textures.exists('sodium')) {
      const tex = scene.textures.createCanvas('sodium', 64, 64)!;
      const c = tex.context,
        glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      glow.addColorStop(0, '#ffdfa8');
      glow.addColorStop(0.21, '#ff942777');
      glow.addColorStop(1, '#ff6c0000');
      c.fillStyle = glow;
      c.fillRect(0, 0, 64, 64);
      tex.refresh();
    }
    for (let n = 0; n < 5; n++)
      this.lights.push(
        scene.add
          .image(0, 0, 'sodium')
          .setScrollFactor(0)
          .setDepth(9)
          .setBlendMode('ADD')
          .setVisible(false),
      );
  }
  update(
    sector: LevelSectorDef | undefined | null,
    x: number,
    y: number,
    dt: number,
  ) {
    if (!sector) return;
    const zone = sector.id.slice(0, 3),
      n = views[zone] ?? 0;
    const key = n < 4 ? 'vault-art' : 'valley-art';
    if (!this.scene.textures.exists(key)) return;
    this.width = this.scene.scale.width;
    if (zone !== this.zone) {
      [this.front, this.back] = [this.back, this.front];
      this.back.setDepth(7).setAlpha(1);
      this.front
        .setTexture(key, 'room' + n)
        .setTint(tint[zone] ?? 0xffffff)
        .setDepth(8)
        .setVisible(true);
      this.age = this.zone ? 0 : 1;
      this.zone = zone;
    }
    this.age = Math.min(1, this.age + dt * 2.6);
    this.elapsed += dt;
    if (this.age === 1) this.back.setVisible(false);
    const w = Math.max(564, this.width + 68),
      h = Math.round((w * 464) / 830);
    const b = sector.bounds;
    const clamp = (a: number) => Math.max(0, Math.min(1, a));
    const dx = -Math.round(
      (w - this.width) * clamp((x + this.width * 0.5 - b.x * 16) / (b.w * 16)),
    );
    const dy = -Math.round(
      (h - 270) * clamp((y + 135 - b.y * 16) / (b.h * 16)),
    );
    this.front.setDisplaySize(w, h).setPosition(dx, dy).setAlpha(this.age);
    this.lights.forEach((img, i) => {
      const p = lamps[n]?.[i];
      img.setVisible(!!p);
      if (p)
        img
          .setPosition(
            Math.round(dx + ((p[0]! - 3) * w) / 830),
            Math.round(dy + ((p[1]! - 3) * h) / 464),
          )
          .setScale(n === 7 ? 1.55 : n === 5 ? 0.32 : 0.75)
          .setAlpha(
            this.age *
              (0.51 +
                0.1 * Math.sin(this.elapsed * 3 + i) +
                0.06 * Math.sin(this.elapsed * 12 + i)),
          );
    });
  }
}

// Use larger irregular slabs to avoid a repeated 16px grid on long walls.
export function wornStone(scene: Phaser.Scene) {
  if (scene.textures.exists('cast-stone')) return;
  const tex = scene.textures.createCanvas('cast-stone', 256, 128)!;
  const c = tex.context;
  let seed = 422;
  const rnd = (n: number) =>
    Math.floor(
      ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n,
    );
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  rect('#080e16', 0, 0, 256, 128);
  for (let y = 0; y < 128; y += 32)
    for (let x = 0; x < 256; x += 64) {
      rect(
        ['#27333e', '#1e2c38', '#263442', '#1d2632'][rnd(4)]!,
        x + 1,
        y + 1,
        63,
        31,
      );
      rect('#53606a', x + 2, y + 1, 61, 1);
      rect('#303e49', x + 1, y + 2, 1, 28);
      for (let j = 0; j < 35; j++)
        rect('#04091235', x + rnd(62), y + 2 + rnd(25), 1 + rnd(4), 2 + rnd(8));
      for (let j = 0; j < 65; j++)
        rect(
          j % 2 ? '#abbcbe30' : '#02070d55',
          x + rnd(63),
          y + rnd(31),
          1 + rnd(2),
          1,
        );
      for (const i of [6, 56]) {
        rect('#405464', x + i, y + 7, 3, 2);
        rect('#080e14', x + i, y + 6, 3, 2);
        rect('#0a12196e', x + i, y + 8, 2, rnd(19));
      }
      if (rnd(3) === 0) {
        let k = x + 16 + rnd(26);
        for (let j = 0; j < 22; j++) {
          rect('#090e17', k, y + j, 2, 1);
          k += rnd(3) - 1;
        }
      }
    }
  tex.refresh();
  const rim = scene.textures.createCanvas('platform-lip', 256, 16)!;
  const lip = rim.context;
  const mark = (color: string, x: number, y: number, w: number, h: number) => {
    lip.fillStyle = color;
    lip.fillRect(x, y, w, h);
  };
  mark('#111923', 0, 0, 256, 16);
  mark('#334450', 0, 2, 256, 8);
  mark('#586b74', 0, 1, 256, 3);
  mark('#b7c8c7', 0, 0, 256, 1);
  for (let j = 0; j < 210; j++) {
    mark(
      j % 3 ? '#09132355' : '#99afaf66',
      rnd(256),
      rnd(11),
      1 + rnd(5),
      1 + rnd(2),
    );
  }
  for (let x = 0; x < 256; x += 32) {
    mark('#101721', x, 0, 1, 10);
    mark('#25282d', x + 1, 5, 31, 2);
    for (const k of [3, 27]) {
      mark('#11161e', x + k, 7, 2, 3);
      mark('#888076', x + k, 7, 2, 1);
    }
    if (rnd(3) === 0)
      for (let j = 0; j < 5; j++) {
        mark('#b88b4f', x + 4 + j * 5, 3, 3, 1);
        mark('#916239', x + 3 + j * 5, 4, 3, 1);
      }
  }
  for (let j = 0; j < 16; j++) {
    const a = rnd(256),
      b = 3 + rnd(11);
    for (let k = 0; k < b; k++) {
      mark('#263831', a + k, 2, 1, 2 + rnd(8));
      mark(k % 3 ? '#49604c' : '#8e995e', a + k, 1 + rnd(3), 2, 1);
    }
  }
  rim.refresh();
}
