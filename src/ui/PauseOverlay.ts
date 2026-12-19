import type { WeaponId } from '../core/Types';
import { gameServices } from '../entities/GameServices';
import { PALETTE } from '../rendering/Palette';

export interface PauseOverlayContext {
  engravedName: string;
  equippedWeaponId: WeaponId;
  embers: number;
  maxHp: number;
  hpUpgrades: number;
  damageUpgrades: number;
  atBarrel?: boolean;
  collectedItemIds: Set<string>;
  thermosCharges: number;
  thermosMaxCharges: number;
  sectorName: string;
  onSelectWeapon: (weaponId: WeaponId) => void;
  onUpgradeHp: (cost: number) => void;
  onUpgradeDamage: (cost: number) => void;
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
    const headerTitle = ctx.atBarrel ? `BARRIL · ${ctx.engravedName || 'SIN NOMBRE'}` : (ctx.engravedName || 'SIN NOMBRE');
    nameEl.textContent = headerTitle;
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
    const options: {id:string; name:string; tag:string}[] = [...gameServices.lore.starterWeapons];
    if (ctx.collectedItemIds.has('weapon_cana_bendita')) {
      options.push({id:'weapon_cana_bendita',name:'Caña Bendita',tag:'Luz · regeneración'});
      weaponList.style.gridTemplateColumns='repeat(2,1fr)';
    }
    for (const w of options) {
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

    // Upgrade section (spend BRASAS at Barril de Brasa)
    const hpCost = 30 + ctx.hpUpgrades * 15;
    const dmgCost = 40 + ctx.damageUpgrades * 15;
    const upgTitle = document.createElement('div');
    upgTitle.textContent = ctx.atBarrel ? 'AVIVAR BRASA (SUBIR NIVEL)' : 'MEJORAS (DESCANSA EN UN BARRIL)';
    upgTitle.style.cssText = `font-size:10px;letter-spacing:1.4px;color:${ctx.atBarrel ? PALETTE.FIRE_GOLD : PALETTE.ASH_MOTE};`;

    const upgGrid = document.createElement('div');
    upgGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';

    const makeUpgBtn = (label: string, sub: string, cost: number, onClick: () => void): HTMLButtonElement => {
      const canBuy = Boolean(ctx.atBarrel && ctx.embers >= cost);
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = !canBuy;
      b.style.cssText = [
        'padding:7px 6px',
        `border:1px solid ${canBuy ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME}`,
        `background:${canBuy ? 'rgba(122,50,20,0.34)' : 'rgba(14,18,22,0.75)'}`,
        `color:${canBuy ? PALETTE.SPARK_CORE : PALETTE.ASH_MOTE}`,
        'font-family:Georgia,"Times New Roman",serif',
        `cursor:${canBuy ? 'pointer' : 'default'}`,
        'font-size:10px',
        'line-height:1.35',
        `opacity:${canBuy ? '1' : '0.62'}`
      ].join(';');
      b.innerHTML = `<strong>${label}</strong><br><span style="font-size:9px;color:${canBuy ? PALETTE.FIRE_GOLD : PALETTE.ASH_MOTE};">${sub} · ${cost} BRASAS</span>`;
      if (canBuy) {
        b.addEventListener('click', onClick);
      }
      return b;
    };

    const btnHp = makeUpgBtn('+15 VIDA MÁX.', `NV.${ctx.hpUpgrades} (${ctx.maxHp})`, hpCost, () => {
      ctx.onUpgradeHp(hpCost);
      this.open({
        ...ctx,
        embers: ctx.embers - hpCost,
        maxHp: ctx.maxHp + 15,
        hpUpgrades: ctx.hpUpgrades + 1
      });
    });
    const btnDmg = makeUpgBtn('+10% DAÑO', `NV.${ctx.damageUpgrades} (+${ctx.damageUpgrades * 10}%)`, dmgCost, () => {
      ctx.onUpgradeDamage(dmgCost);
      this.open({
        ...ctx,
        embers: ctx.embers - dmgCost,
        damageUpgrades: ctx.damageUpgrades + 1
      });
    });
    upgGrid.append(btnHp, btnDmg);

    // Compact Lore / Collection list (all 15 items from src/data/items.json)
    const allItems = Array.from(gameServices.items.values());
    const foundCount = allItems.filter((it) => ctx.collectedItemIds.has(it.id)).length;
    const loreTitle = document.createElement('div');
    loreTitle.textContent = `COLECCIÓN Y MEMORIA (${foundCount}/${allItems.length})`;
    loreTitle.style.cssText = `font-size:10px;letter-spacing:1.4px;color:${PALETTE.ASH_MOTE};margin-top:2px;`;

    const loreList = document.createElement('div');
    loreList.style.cssText = `max-height:132px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px;border:1px solid ${PALETTE.UI_FRAME};background:rgba(8,10,13,0.55);padding:6px;`;
    for (const item of allItems) {
      const owned = ctx.collectedItemIds.has(item.id);
      const row = document.createElement('div');
      row.style.cssText = `border-bottom:1px solid rgba(58,67,75,0.45);padding-bottom:4px;font-size:10px;line-height:1.35;color:${owned ? PALETTE.PALE_PLASTER : PALETTE.ASH_MOTE};opacity:${owned ? '1' : '0.45'};`;
      row.innerHTML = owned
        ? `<div style="color:${PALETTE.FIRE_GOLD};font-weight:700;">${item.name.replace('[NOMBRE]', ctx.engravedName || 'SIN NOMBRE')}</div><div>${item.description.replace('[NOMBRE]', ctx.engravedName || 'SIN NOMBRE')}</div>`
        : `<div style="font-style:italic;">— No descubierto —</div>`;
      loreList.appendChild(row);
    }

    // Resina / Olvido tracker (Dune-inspired tradeoff: burning more Brasas strengthens body but burdens the name)
    const totalResina = ctx.hpUpgrades + ctx.damageUpgrades;
    const resinaBox = document.createElement('div');
    resinaBox.style.cssText = `font-size:10px;line-height:1.4;color:${totalResina >= 4 ? PALETTE.FIRE_GOLD : PALETTE.ASH_MOTE};font-style:italic;border-left:2px solid ${totalResina >= 4 ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME};padding-left:8px;`;
    resinaBox.textContent =
      totalResina >= 4
        ? `Resina de Calima (${totalResina}): Tu nombre pesa en el hierro. Cuidarse de los héroes.`
        : `La lámpara descubre al cazador; la sombra guarda al que camina. Solo permanece ${ctx.engravedName || 'SIN NOMBRE'}.`;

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
    card.append(header, resinaBox, thermosBox, upgTitle, upgGrid, weaponsTitle, weaponList, loreTitle, loreList, actions);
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
