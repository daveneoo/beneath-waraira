import type { WeaponId } from '../core/Types';
import { gameServices } from '../entities/GameServices';
import { PALETTE } from '../rendering/Palette';

export interface PauseOverlayContext {
  engravedName: string;
  equippedWeaponId: WeaponId;
  embers: number;
  thermosCharges: number;
  thermosMaxCharges: number;
  sectorName: string;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onResume: () => void;
  onReturnTitle: () => void;
}

/**
 * Clean Pause / Rest-inspection overlay (Phase 1 HUD Audit):
 * Holds [NOMBRE] (SIN NOMBRE .. 12 chars), equipped weapon switcher, and Termo de Brasa description
 * so active combat HUD stays uncluttered.
 */
export class PauseOverlay {
  private root: HTMLDivElement | null = null;

  public isOpen(): boolean {
    return this.root !== null;
  }

  public open(ctx: PauseOverlayContext): void {
    this.close();
    if (typeof document === 'undefined') return;

    const root = document.createElement('div');
    root.id = 'bw-pause-overlay';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:60',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'padding:max(16px, env(safe-area-inset-top, 0px)) max(16px, env(safe-area-inset-right, 0px)) max(16px, env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px))',
      'background:rgba(8,10,13,0.84)',
      'font-family:Georgia,"Times New Roman",serif',
      `color:${PALETTE.BONE_PALE}`
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'width:min(400px, 92vw)',
      'max-height:88dvh',
      'overflow-y:auto',
      'background:rgba(14,18,23,0.96)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      'padding:16px 18px',
      'border-radius:2px',
      'display:flex',
      'flex-direction:column',
      'gap:10px'
    ].join(';');

    const header = document.createElement('div');
    header.style.cssText = `display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid ${PALETTE.UI_FRAME};padding-bottom:8px;gap:8px;`;
    const nameEl = document.createElement('div');
    nameEl.textContent = ctx.engravedName || 'SIN NOMBRE';
    nameEl.style.cssText = `font-size:15px;font-weight:700;letter-spacing:2px;color:${PALETTE.FIRE_GOLD};word-break:break-word;`;
    const sectorEl = document.createElement('div');
    sectorEl.textContent = ctx.sectorName || 'ESTACIÓN 04 · SECTOR SUR';
    sectorEl.style.cssText = `font-size:10px;letter-spacing:1.2px;color:${PALETTE.ASH_MOTE};text-align:right;`;
    header.append(nameEl, sectorEl);

    const thermosItem = gameServices.items.get('item_ember_thermos');
    const thermosBox = document.createElement('div');
    thermosBox.style.cssText = `background:rgba(8,10,13,0.65);border:1px solid ${PALETTE.UI_FRAME};padding:8px 10px;font-size:11px;line-height:1.45;`;
    thermosBox.innerHTML = `<div style="color:${PALETTE.LAMP_AMBER};font-weight:700;margin-bottom:3px;">TERMO DE BRASA (${ctx.thermosCharges}/${ctx.thermosMaxCharges}) · BRASAS ${ctx.embers}</div><div style="color:${PALETTE.PALE_PLASTER};">${thermosItem?.description ?? 'Conserva rescoldos tibios que calman el frío del subsuelo.'}</div>`;

    const weaponsTitle = document.createElement('div');
    weaponsTitle.textContent = 'EQUIPO DE COMBATE';
    weaponsTitle.style.cssText = `font-size:10px;letter-spacing:1.6px;color:${PALETTE.ASH_MOTE};`;

    const weaponList = document.createElement('div');
    weaponList.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;';
    for (const w of gameServices.lore.starterWeapons) {
      const wid = w.id as WeaponId;
      const active = wid === ctx.equippedWeaponId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = [
        'padding:7px 5px',
        `border:1px solid ${active ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME}`,
        `background:${active ? 'rgba(122,50,20,0.4)' : 'rgba(17,22,27,0.85)'}`,
        `color:${active ? PALETTE.SPARK_CORE : PALETTE.BONE_PALE}`,
        'font-family:Georgia,"Times New Roman",serif',
        'cursor:pointer',
        'font-size:10px',
        'line-height:1.3'
      ].join(';');
      btn.innerHTML = `<strong>${w.name}</strong><br><span style="color:${PALETTE.ASH_MOTE};font-size:9px;">${w.tag}</span>`;
      btn.addEventListener('click', () => {
        ctx.onSelectWeapon(wid);
        this.open({ ...ctx, equippedWeaponId: wid });
      });
      weaponList.appendChild(btn);
    }

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;margin-top:4px;';
    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.textContent = 'CONTINUAR';
    resumeBtn.style.cssText = `flex:1;padding:9px;background:${PALETTE.EMBER_GLOW};border:1px solid ${PALETTE.LAMP_AMBER};color:${PALETTE.SPARK_CORE};font-family:Georgia,serif;font-size:11px;letter-spacing:1.6px;cursor:pointer;`;
    resumeBtn.addEventListener('click', () => {
      this.close();
      ctx.onResume();
    });

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.textContent = 'INICIO';
    menuBtn.style.cssText = `padding:9px 14px;background:rgba(24,30,36,0.9);border:1px solid ${PALETTE.UI_FRAME};color:${PALETTE.BONE_PALE};font-family:Georgia,serif;font-size:11px;letter-spacing:1.4px;cursor:pointer;`;
    menuBtn.addEventListener('click', () => {
      this.close();
      ctx.onReturnTitle();
    });

    actions.append(resumeBtn, menuBtn);
    card.append(header, thermosBox, weaponsTitle, weaponList, actions);
    root.appendChild(card);
    document.body.appendChild(root);
    this.root = root;
  }

  public close(): void {
    if (this.root) {
      this.root.remove();
      this.root = null;
    }
  }
}
