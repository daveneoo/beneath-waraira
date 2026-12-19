export type Fate = 'witness' | 'mountain';
const smooth = (x: number) => {
  const v = Math.max(0, Math.min(1, x));
  return v * v * (3 - 2 * v);
};
const sin = Math.sin;
const hash = (i: number) => {
  const n = sin(i * 71.29) * 43758.545;
  return n - Math.floor(n);
};
const W = 1080,
  H = 608;
function layer() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return canvas.getContext('2d')!;
}

// Art coordinates are independent of the 480px gameplay camera.
export class CaracasDusk {
  private readonly city = layer();
  private readonly ledge = layer();
  private readonly screen = layer();
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly canvas = this.screen.canvas;
  readonly image = new Image();
  ready = false;
  constructor() {
    this.canvas.id = 'caracas';
    this.image.onload = () => this.prepare();
    this.image.src = new URL('./caracas.png', import.meta.url).href;
  }

  private prepare() {
    const c = this.city,
      f = this.ledge;
    c.drawImage(this.image, 0, 0, W, H);
    // Separate the station arch and broken platform for the tracking shot.
    f.clip(
      new Path2D(
        'M0 0H322V26L314 29V7L267 17L262 76L259 75L260 46L237 40L230 73L181 81L166 115L168 91L152 104L147 127L146 106L99 121L82 182L70 185V366L157 440L159 464L150 455V486L206 501H306L350 488L364 496L376 466L375 490L391 453L382 501L402 487L423 490L400 492L393 503L453 511V578L482 565L492 548L485 570L502 577L516 539L519 545L507 581L529 599L578 597V608H0Z',
      ),
    );
    f.drawImage(c.canvas, 0, 0);
    // Extend the background under the animated scarf, head and lamp.
    c.drawImage(c.canvas, 290, 382, 58, 36, 172, 382, 58, 36);
    c.drawImage(c.canvas, 330, 350, 46, 36, 227, 350, 46, 36);
    c.drawImage(c.canvas, 308, 386, 9, 9, 227, 386, 9, 9);
    c.drawImage(c.canvas, 304, 454, 21, 32, 263, 454, 21, 32);
    this.ready = true;
  }

  private glow(x: number, y: number, r: number, color: string, a: number) {
    const g = this.screen;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '00');
    g.globalAlpha = a;
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  }

  private traveller(t: number, rain: number, fire: number) {
    const g = this.screen;
    const piece = (x: number, y: number, w: number, h: number, dx: number, dy: number) => {
      const sx = this.image.width / W,
        sy = this.image.height / H;
      g.drawImage(this.image, x * sx, y * sy, w * sx, h * sy, x + dx, y + dy, w, h);
    };
    const breath = this.reduced ? 0 : Math.round(sin(2 * t) * 1.3);
    piece(228, 352, 44, 37, 0, breath);
    piece(219, 389, 15, 49, 0, 0);
    g.save();
    g.translate(235, 395);
    // Wind travels from collar to both frayed tails with increasing amplitude.
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 65 - j * 8; k++) {
        const u = k / 65;
        const y = Math.round(
          u * (j ? 19 : 4) + u * (9 * sin(t * 3.8 - k * 0.088) + 4 * sin(t * 6.2 - k * 0.14)) - 7 * u * fire,
        );
        const h = Math.max(1, Math.round((j ? 8 : 11) * (1 - u * u)));
        g.fillStyle = '#23171c';
        g.fillRect(-k, y - 2, 1.3, h + 3);
        g.fillStyle = j ? '#64232a' : '#922f25';
        g.fillRect(-k, y, 1.3, h);
        g.fillStyle = j ? '#903526' : '#cb5030';
        g.fillRect(-k, y, 1.3, 1);
      }
    g.restore();
    const sway = Math.round(2 * sin(t * 2.25));
    piece(263, 453, 19, 31, sway, 0);
    if (rain) {
      g.fillStyle = 'rgba(16,23,32,' + rain + ')';
      g.fillRect(266 + sway, 464, 13, 14);
      this.glow(273, 516, 80, '#0a1724', rain * 0.92);
    }
    g.globalCompositeOperation = 'lighter';
    const light = (1 - rain) * (0.74 + 0.12 * sin(13 * t) + 0.07 * sin(6.6 * t));
    this.glow(272 + sway, 470, 48, '#ff650c', light * 0.57);
    this.glow(272 + sway, 470, 12, '#ffc465', light);
    g.save();
    g.translate(279, 515);
    g.scale(1, 0.19);
    this.glow(0, 0, 95, '#ff731b', light * 0.62);
    g.restore();
    g.globalCompositeOperation = 'source-over';
  }

  draw(t: number, fate?: Fate, age = 0) {
    if (!this.ready) return;
    const g = this.screen;
    const pull = this.reduced ? 0 : 1 - smooth((t - 1) / 12);
    const rain = fate === 'witness' ? smooth(age / 2) : 0;
    const fire = fate === 'mountain' ? smooth(age / 2) : 0;
    const zoom = 1 + 1.95 * pull;
    g.save();
    g.imageSmoothingEnabled = false;
    g.scale(zoom, zoom);
    g.translate(-139 * pull, H / zoom - H + 53 * pull);
    g.drawImage(this.city.canvas, 0, 0);
    // Amber last light, smoke columns, and the returning lights of the valley.
    g.globalCompositeOperation = 'lighter';
    this.glow(530, 131, 350, '#f76619', (0.26 + 0.04 * sin(0.46 * t)) * (1 - rain));
    this.glow(746, 115, 160, '#ff711c', 0.09 + fire * 0.57);
    for (const [x, y] of [
      [126, 289],
      [316, 371],
      [656, 322],
      [1010, 322],
    ] as const) {
      this.glow(x, y, 18, '#fc671b', 0.28 + 0.09 * sin(8 * t + x));
      for (let j = 0; j < 9; j++) {
        const p = (t * 0.115 + j / 9 + x * 0.01) % 1;
        this.glow(x + 30 * p + sin(t + p * 4) * p * 6, y - 48 * p, 4 + 12 * p, '#b0a8ac', 0.084 * (1 - p));
      }
    }
    for (let i = 1; i < 520; i++) {
      const x = Math.floor(hash(i) * W),
        y = Math.floor(322 + hash(i + 699) * 265);
      if (x < 75 || (x < 300 && y > 348) || (x > 700 && x < 856 && y < 420) || (y > 481 && x < 460)) continue;
      const a = smooth((t - 5 - hash(i + 30) * 14) / 1.7) * (0.51 + 0.19 * sin(i + t)) * (1 - 0.7 * rain);
      g.globalAlpha = a;
      g.fillStyle = i % 6 ? '#ffb55f' : '#abc9ff';
      g.fillRect(x, y, i % 3 ? 2 : 4, 1);
    }
    g.globalAlpha = 1;
    for (const [x, y] of [
      [741, 223],
      [823, 225],
      [749, 103],
    ] as const) {
      const beat = Math.pow(Math.max(0, sin(2.7 * t + x)), 5);
      this.glow(x, y, 9, '#ff340d', beat * 0.82);
      g.fillStyle = beat > 0.45 ? '#ff6d35' : '#471913';
      g.fillRect(x - 1, y, 2, 2);
    }
    for (let i = 0; i < 2; i++) {
      const x = i ? 813 : 731;
      for (let j = 0; j < 19; j++) {
        const a = smooth((t - 10 - i * 2 - j * 0.31) / 0.7);
        g.globalAlpha = a * 0.58;
        g.fillStyle = '#ff9e42';
        g.fillRect(x + Math.floor(hash(j + i * 33) * 9) * 4, (i ? 265 : 255) + j * 8, 3, 1);
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    // Flock crosses the illuminated ridge before the voice-over.
    for (let i = 0; !this.reduced && i < 8; i++) {
      const x = Math.round(1100 - (t - 6) * 76 + hash(i) * 125);
      const y = Math.round(94 + sin(t * 0.8 + i) * 7 + hash(77 + i) * 29);
      g.fillStyle = '#22222d';
      for (let k = -5; k <= 5; k++)
        g.fillRect(x + k, y - Math.round(Math.abs(k) * sin(7 * t + i) * 0.6), 1, 2);
    }
    this.traveller(this.reduced ? 0 : t, rain, fire);
    g.drawImage(this.ledge.canvas, 0, 0);
    if (rain) {
      g.fillStyle = 'rgba(13,35,60,' + rain * 0.42 + ')';
      g.fillRect(0, 0, W, H);
    }
    if (!this.reduced) {
      for (let i = 0; i < 185; i++) {
        const d = hash(i + 400),
          x = (hash(i + 600) * W + W - (((18 + 27 * d) * t) % W)) % W;
        const y = (hash(i + 310) * H + t * (7 + d * 20) + sin(t + i) * 6 + H) % H;
        g.fillStyle = i % 8 ? '#fff2d76b' : '#ff9933bd';
        g.fillRect(Math.round(x), Math.round(y), d > 0.86 ? 3 : 1, 2);
        if (rain) {
          g.fillStyle = 'rgba(197,224,255,' + rain * 0.44 + ')';
          const ry = (hash(i + 82) * H + t * (480 + d * 320)) % H;
          for (let n = 0; n < 4; n++) g.fillRect(Math.round(x) - n, Math.round(ry) + n * 3, 1, 3);
        }
        if (fire) {
          const u = (age * 0.22 + d) % 1;
          if (u > age * 0.42) continue;
          g.fillStyle = 'rgba(255,158,49,' + (1 - u) * fire + ')';
          g.fillRect(
            Math.round(272 + u * (480 + sin(i) * 95) + u * sin(4 * u + i) * 52),
            Math.round(470 - u * (355 + sin(i + 1) * 114) - sin(u * Math.PI) * 115),
            2,
            3,
          );
        }
      }
    }
    g.restore();
    const v = g.createRadialGradient(540, 304, 216, 540, 304, 626);
    v.addColorStop(0, '#070a1200');
    v.addColorStop(1, '#0408129c');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
  }
}
