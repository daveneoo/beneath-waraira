import { SCENE_KEYS } from '../scenes/BootScene';

export interface DebugTelemetry {
  fps: number;
  frameMs: number;
  sectorId: string;
  state: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  stamina: number;
  lampOn: boolean;
  bossPhase: number;
}

export interface DebugOverlayActions {
  teleportSector: (sectorId: string) => void;
  goEnding: () => void;
  toggleHitboxes: () => boolean;
  respawnBarrel: () => void;
}

/**
 * Fase 7 · Debug panel strictly OFF by default (enabled only with ?debug=1).
 */
export class DebugOverlay {
  private root: HTMLDivElement | null = null;
  private statsEl: HTMLDivElement | null = null;
  private showHitboxes = false;

  public static isEnabledFromUrl(): boolean {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }

  public isHitboxOverlayOn(): boolean {
    return this.showHitboxes;
  }

  public mount(actions: DebugOverlayActions): void {
    if (this.root || typeof document === 'undefined') return;
    const root = document.createElement('div');
    root.id = 'bw-debug-overlay';
    root.style.cssText = [
      'position:fixed',
      'top:42px',
      'right:8px',
      'z-index:55',
      'width:196px',
      'padding:8px',
      'background:rgba(8,10,13,0.88)',
      'border:1px solid #3a434b',
      'color:#c4ceca',
      'font-family:ui-monospace,Consolas,monospace',
      'font-size:10px',
      'line-height:1.35',
      'border-radius:2px'
    ].join(';');

    const stats = document.createElement('div');
    stats.style.cssText = 'white-space:pre;margin-bottom:6px;color:#f7c65e;';

    const btnGrid = document.createElement('div');
    btnGrid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin-bottom:4px;';
    const sectors = [
      ['S01', 'S01_sala_despertar'],
      ['S02', 'S02_anden_colapsado'],
      ['S03', 'S03_canal_hondo'],
      ['S04', 'S04_galeria_drenaje'],
      ['S05', 'S05_sala_compuertas'],
      ['S06', 'S06_vestibulo_norte'],
      ['S07', 'S07_arena_minijefe'],
      ['FIN', SCENE_KEYS.SURFACE_ENDING]
    ];
    for (const [label, target] of sectors) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label!;
      b.style.cssText =
        'padding:3px 2px;background:#161c22;border:1px solid #3a434b;color:#d6dcd8;font-size:9px;cursor:pointer;';
      b.addEventListener('click', () => {
        if (target === SCENE_KEYS.SURFACE_ENDING) actions.goEnding();
        else actions.teleportSector(target!);
      });
      btnGrid.appendChild(b);
    }

    const row2 = document.createElement('div');
    row2.style.cssText = 'display:flex;gap:4px;';
    const hbBtn = document.createElement('button');
    hbBtn.type = 'button';
    hbBtn.textContent = 'HITBOX: OFF';
    hbBtn.style.cssText =
      'flex:1;padding:3px;background:#161c22;border:1px solid #3a434b;color:#d6dcd8;font-size:9px;cursor:pointer;';
    hbBtn.addEventListener('click', () => {
      this.showHitboxes = actions.toggleHitboxes();
      hbBtn.textContent = `HITBOX: ${this.showHitboxes ? 'ON' : 'OFF'}`;
    });

    const restBtn = document.createElement('button');
    restBtn.type = 'button';
    restBtn.textContent = 'BARRIL';
    restBtn.style.cssText =
      'padding:3px 6px;background:#161c22;border:1px solid #3a434b;color:#e8a25e;font-size:9px;cursor:pointer;';
    restBtn.addEventListener('click', () => actions.respawnBarrel());

    row2.append(hbBtn, restBtn);
    root.append(stats, btnGrid, row2);
    document.body.appendChild(root);
    this.root = root;
    this.statsEl = stats;
  }

  public update(t: DebugTelemetry): void {
    if (!this.statsEl) return;
    this.statsEl.textContent =
      `FPS:${t.fps} (${t.frameMs.toFixed(1)}ms)\n` +
      `SEC:${t.sectorId.slice(0, 14)}\n` +
      `ST:${t.state} HP:${Math.round(t.hp)} SP:${Math.round(t.stamina)}\n` +
      `XY:${Math.round(t.x)},${Math.round(t.y)} V:${Math.round(t.vx)},${Math.round(t.vy)}\n` +
      `LUZ:${t.lampOn ? 'ON' : 'OFF'} BOSS:P${t.bossPhase}`;
  }

  public destroy(): void {
    this.root?.remove();
    this.root = null;
    this.statsEl = null;
  }
}
