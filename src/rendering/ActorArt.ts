// Pixel stamps are drawn once into the shared sheets, never in the render loop.
interface Brush {
  px(x: number, y: number, c: string): void;
  rect(x: number, y: number, w: number, h: number, c: string): void;
  line(x: number, y: number, u: number, v: number, c: string, t?: number): void;
}
const inks: Record<string, string> = {
  k: '#090e18',
  d: '#172032',
  n: '#27354a',
  s: '#455876',
  l: '#819baa',
  w: '#d4ebef',
  a: '#432729',
  b: '#794530',
  c: '#b87342',
  g: '#ffb554',
  y: '#ffefac',
  r: '#8d1e21',
  f: '#e84123',
  o: '#ff8742',
  p: '#342443',
  v: '#664683',
  i: '#b78dda',
  e: '#ffe6de',
  q: '#66d5c4',
  h: '#a4fff3',
  m: '#bda080',
  u: '#f3dec0',
};
function stamp(p: Brush, x: number, y: number, rows: string[]) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ink = inks[row[i]!];
      if (ink) p.px(x + i, y + j, ink);
    }
  });
}
export function traveller(
  p: Brush,
  x: number,
  y: number,
  head: number,
  frame: number,
  wind: number,
  lift: number,
  step: number,
) {
  // Two separately phased tails. The knot follows the shoulder, not the world origin.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < (j ? 11 : 15); i++) {
      const u = i / 15,
        dy = Math.round(
          u * (4 - lift + j * 5) + u * 2.7 * Math.sin(i * 0.46 - wind),
        );
      const a = x - 3 - i,
        b = y + dy;
      p.rect(a, b, 1, i > 10 ? 2 : 3, j ? '#7c1924' : '#b2241b');
      p.px(a, b, i < 7 ? '#ff8140' : '#ee4321');
    }
  stamp(p, x - 5, y + 1, [
    '..slllssn..',
    '..nnssnnls.',
    '.ndnnddnss.',
    'nddnnkdnnl.',
    'nddnnkkdns.',
    'ndnndkkdsb.',
    'ndnnbcccad.',
    'ndndaaaakn.',
    'ddnnkndnns.',
    'dnndksdnns.',
    'dnddksdnnc.',
    'ndd.kdddns.',
    'd...k..dd..',
  ]);
  stamp(p, x - 7, y + 2 + step, [
    '..clcc..',
    '.bggbba.',
    'acbcbcbk',
    'acbbbbak',
    'abaaaabk',
    'abcgybak',
    'dbbgbaak',
    'dabbbbak',
    '.kaaaak.',
  ]);
  stamp(p, x - 5, head - 4, [
    '...s..sn....',
    '..nsllnsl...',
    '.slssnndnns.',
    'nsndnddnkndn',
    '.ndkddkkdkdk',
    'ddndkkkkbcca',
    '.dkdbakkakgy',
    '..kdcbkkkbca',
    '...kdbakkkc.',
    '....kbbbaa..',
  ]);
  if (frame === 62) p.px(x + 5, head + 2, '#542c25');
  stamp(p, x - 5, y - 2, [
    '..arrrooffr.',
    '.rfroofffra.',
    'rfrrffrrak..',
    'arrrraa.....',
  ]);
  p.line(x - 1, y + 2, x + 3, y + 6, '#ac7046');
  stamp(p, x - 2, y + 2 + step, [
    '.lsl..',
    'ssnnl.',
    'nnnds.',
    'ddnna.',
    '.dnaac',
    '..bcbg',
    '...aab',
  ]);
}
export function revenant(
  p: Brush,
  x: number,
  y: number,
  hx: number,
  hy: number,
  frame: number,
  kind: string,
  raised: boolean,
  hit: boolean,
) {
  const swing = Math.round(Math.sin(frame * 1.4) * 2);
  if (kind === 'mini_remachador') {
    stamp(p, x - 10, y - 2, [
      '..lssss...bbbb.....',
      'slllsssnacggcb....',
      'lnsnnddkabababss..',
      'snnbccbbabccbnslss',
      'nnddabcccbaaadnnnl',
      'bdddaaaabcbadddnsb',
      '..baabggbabbbaaa..',
      '..cbaaaaaacggba...',
      '..abaaccbbaaba....',
      '..kabbabgbbbaa....',
      '..kabaabbaabbc....',
      '..daacccbabaab....',
      '..kaabaababbaa....',
      '..kaak.aa.kba.....',
    ]);
    stamp(p, hx - 6, hy - 5, [
      '...cggcbc...',
      '..cbccbcbc..',
      '.bbscnnbnbc.',
      'bggggcccbcca',
      'aasnnssnnsa.',
      '.akggyygkka.',
      '.adddaaddba.',
      '.bndbdbdbba.',
      '..anknknba..',
      '...aaaaaa...',
    ]);
    const mx = x + (raised ? 1 : hit ? 16 : 12),
      my = raised ? y - 11 : hit ? y + 17 : y + 8 + swing;
    p.line(x + 4, y + 6, mx, my, '#160e11', 3);
    p.line(x + 4, y + 6, mx, my, '#b8723e');
    stamp(p, mx - 5, my - 3, [
      '.lllwwwlls.',
      'lsnsllssnns',
      'snndbcbdknn',
      'ndddagaddds',
      'dddkbbbkddd',
      '.kkk...kkk.',
    ]);
    if (raised)
      for (let i = 0; i < 5; i++)
        p.px(mx + i * 3 - 6, my - 4 - (i % 3), '#ffd57e');
  } else if (kind === 'mini_campanera') {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const end = x + side * (7 + i) + swing;
        p.line(hx + side * 3, hy, x + side * (4 + i), y + 7, '#402b59', 2);
        p.line(
          x + side * (4 + i),
          y + 7,
          end,
          y + 19 - ((i * 3) % 7),
          i % 2 ? '#946aa4' : '#4f365f',
        );
        p.px(end, y + 20 - ((i * 3) % 7), '#ffdda7');
      }
    stamp(p, hx - 6, hy - 7, [
      '......y......',
      '...g..g..g...',
      '...mgggggm...',
      '..ivviiivvi..',
      '.ivvpppppvvi.',
      '.ivpmeuempvi.',
      'ivppueeeuppvi',
      'ivppukekuppvi',
      'ivvpmeuempvvi',
      'ivvppmmmppvvi',
      'ivpvppvppvpvi',
      'iv.ppigiipp.i',
    ]);
    for (let i = 0; i < 4; i++) {
      p.line(x - 4, y + 3 * i, x, y + 3 * i + 3, '#b59478');
      p.line(x, y + 3 * i + 3, x + 5, y + 3 * i, '#f2cd99');
    }
    const bx = x + (raised ? 10 : 12) + swing,
      by = y + (raised ? -9 : hit ? 0 : 6);
    p.line(x + 2, y + 4, bx, by, '#d8b0de', 2);
    stamp(p, bx - 4, by, [
      '...gg....',
      '..bggb...',
      '..cygc...',
      '.bcygba..',
      '.bcygca..',
      'bggggggb.',
      'ygggggggc',
      '...ab....',
      '...gg....',
    ]);
  } else {
    stamp(p, hx - 5, hy - 3, [
      '..nsslls..',
      '.ssnmmuul.',
      'snmmuuuumm',
      'ndmmumuuum',
      'ddamukkkkm',
      'ddambbkkkm',
      '.damubmuk.',
      '..dambmmu.',
      '...dakkak.',
      '....mbmm..',
    ]);
    p.px(hx + 3, hy + 1, raised ? '#fff79d' : '#ed6a34');
    for (let i = 0; i < 4; i++) {
      const ax = x - 6 + i * 3;
      p.line(
        ax,
        y + 9,
        ax + swing,
        y + 14 + ((i * 5 + frame) % 4),
        i % 2 ? '#7d4639' : '#44516a',
      );
    }
    p.line(x - 5, y + 1, x + 3, y + 6, '#b68356');
    p.line(x - 5, y + 2, x - 6, y + 7, '#a2a9a4');
  }
}
export function silbon(
  p: Brush,
  x: number,
  y: number,
  hx: number,
  hy: number,
  sx: number,
  sy: number,
  sway: number,
  flame: boolean,
) {
  // Torn ruana, weathered seams, cords and copper clasps.
  for (let i = -9; i < 7; i++) {
    const h = 12 + ((i * 7 + 67) % 9);
    p.line(
      x + i,
      y + 4,
      x + i - 2 + sway,
      y + h,
      i % 4 === 0 ? '#424154' : i % 3 ? '#211e2b' : '#181722',
    );
    if (i % 3 === 0) p.px(x + i - 2 + sway, y + h, '#aa7046');
  }
  for (let i = 0; i < 3; i++)
    p.line(
      x - 9,
      y + 4 + i * 3,
      x + 5,
      y + 9 + i * 3,
      i === 0 ? '#bd8655' : '#714033',
    );
  for (let j = 0; j < 3; j++) {
    p.line(sx - 11 + j * 4, sy - 7, sx - 9 + j * 4, sy - 12, '#605458');
    p.line(sx - 9 + j * 4, sy - 12, sx - 4 + j * 4, sy - 14, '#867463');
  }
  p.line(sx - 9, sy + 9, sx + 3, sy + 14, '#a5764d');
  for (let i = 0; i < 6; i++)
    p.px(sx - 8 + i * 2, sy + 10 + Math.floor(i * 0.75), '#ffe2a5');
  stamp(p, hx - 6, hy - 10, [
    '..slssnnnn..',
    '.snndddnndn.',
    '.snnndknndn.',
    '.snnddkdnnd.',
    '.nnddkkddnd.',
    '.nnddkkddkd.',
    '.bcbcbggcbb.',
    '.abbbbggaba.',
  ]);
  p.line(hx - 17, hy - 1, hx - 6, hy - 3, '#91816d');
  p.line(hx + 6, hy - 3, hx + 16, hy - 1, '#69584a');
  for (const side of [-1, 1]) {
    for (let i = 5; i < 23; i += 3)
      p.px(
        hx + side * i,
        Math.max(2, hy - 6 - Math.round(i * 0.57)),
        '#ad9780',
      );
    const a = hx + side * 14 + sway;
    p.line(hx + side * 14, hy, a, hy + 8, '#956445');
    p.rect(a - 1, hy + 8, 3, 2, flame ? '#ff6032' : '#dfbc89');
    p.px(a, hy + 10, '#f6ebc0');
  }
}
