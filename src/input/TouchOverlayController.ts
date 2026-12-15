import { MOBILE_ASSISTS_MS } from '../config/physicsConstants';
import type { AxisValue } from '../core/Types';
import { createEmptyRawInputState, type RawInputState } from './KeyboardGamepadAdapter';

const TOUCH_STYLE_ID = 'ceniza-touch-overlay-styles';
const DPAD_DEADZONE_PX = 14;
const DPAD_MAX_OFFSET_PX = 36;
const ATTACK_HEAVY_HOLD_VISUAL_MS = 240;
const LAMP_HEAL_HOLD_VISUAL_MS = 350;

type RightButtonKey = 'attack' | 'dodgeParry' | 'lamp' | 'jump' | 'interact';

export interface TouchOverlayOptions {
  idleOpacity?: number;
  activeOpacity?: number;
  scale?: number;
  visible?: boolean;
}

/**
 * Lightweight mobile-first two-thumb DOM overlay (landscape 6", safe-areas respected).
 * Works with both Touch and Mouse Pointer Events so desktop users can test touch directly.
 */
export class TouchOverlayController {
  private root: HTMLDivElement | null = null;
  private dpadBase: HTMLDivElement | null = null;
  private dpadKnob: HTMLDivElement | null = null;
  private readonly buttonEls = new Map<RightButtonKey, HTMLButtonElement>();
  private readonly activeButtonPointers = new Map<RightButtonKey, number>();

  private dpadPointerId: number | null = null;
  private dpadAnchorX = 0;
  private dpadAnchorY = 0;
  private dpadAxisX: AxisValue = 0;
  private dpadAxisY: AxisValue = 0;

  private lampStartY = 0;
  private lampSwipeConsumed = false;
  private pendingHealSwipe = false;

  private attackHoldMs = 0;
  private lampHoldMs = 0;

  private visible: boolean;
  private idleOpacity: number;
  private activeOpacity: number;
  private scale: number;
  private mounted = false;

  constructor(options: TouchOverlayOptions = {}) {
    this.idleOpacity = options.idleOpacity ?? 0.3;
    this.activeOpacity = options.activeOpacity ?? 0.7;
    this.scale = options.scale ?? 1;
    this.visible = options.visible ?? false;
  }

  public mount(parent?: HTMLElement): void {
    if (this.mounted || typeof document === 'undefined') {
      return;
    }
    this.injectStyles();

    const host = parent ?? document.body;
    const root = document.createElement('div');
    root.id = 'ceniza-touch-overlay';
    root.className = 'ct-overlay';
    root.style.setProperty('--ct-idle-opacity', String(this.idleOpacity));
    root.style.setProperty('--ct-active-opacity', String(this.activeOpacity));
    root.style.setProperty('--ct-scale', String(this.scale));
    root.style.display = this.visible ? 'block' : 'none';

    // Left zone: Classic Console Cross D-Pad (with adaptive floating touch)
    const dpadZone = document.createElement('div');
    dpadZone.className = 'ct-dpad-zone';
    dpadZone.setAttribute('aria-label', 'Control direccional');

    const dpadBase = document.createElement('div');
    dpadBase.className = 'ct-dpad-base';
    dpadBase.innerHTML =
      '<div class="ct-dpad-cross-v"></div>' +
      '<div class="ct-dpad-cross-h"></div>' +
      '<div class="ct-dpad-center"></div>' +
      '<span class="ct-arrow ct-up">▲</span>' +
      '<span class="ct-arrow ct-down">▼</span>' +
      '<span class="ct-arrow ct-left">◄</span>' +
      '<span class="ct-arrow ct-right">►</span>';

    const dpadKnob = document.createElement('div');
    dpadKnob.className = 'ct-dpad-knob';
    dpadBase.appendChild(dpadKnob);
    dpadZone.appendChild(dpadBase);

    // Right zone: Classic Xbox / PlayStation 4-Button Diamond + Shoulder LT/L2 pill
    // 1:1 with KeyboardGamepadAdapter.ts:
    //   A / Cross  (bottom) = Jump
    //   B / Circle (right)  = Dodge / Parry
    //   X / Square (left)   = Attack (tap light / hold heavy)
    //   Y / Tri    (top)    = Interact / Pickup (!)
    //   LT / L2    (top)    = Lamp ON/OFF (tap) / Termo (hold or swipe up)
    const rightCluster = document.createElement('div');
    rightCluster.className = 'ct-right-cluster';

    const svgSword =
      '<svg viewBox="0 0 24 24" class="ct-ico"><path d="M18.5 3.5L20.5 5.5L10 16L11.5 17.5L10 19L7.5 16.5L5 19L3.5 17.5L6 15L3.5 12.5L5 11L6.5 12.5L17 2L18.5 3.5Z" fill="currentColor"/></svg>';
    const svgDodge =
      '<svg viewBox="0 0 24 24" class="ct-ico"><path d="M12 4A8 8 0 1 1 5.6 16.8L7.4 15.4A5.8 5.8 0 1 0 12 6.2V9L7.5 5.2L12 1.5V4Z" fill="currentColor"/></svg>';
    const svgLamp =
      '<svg viewBox="0 0 24 24" class="ct-ico ct-ico-sm"><path d="M12 2.5C14.8 6.4 17 9.6 17 13A5 5 0 1 1 7 13C7 9.6 9.2 6.4 12 2.5ZM12 9.2C10.5 11.1 9.8 12.4 9.8 13.8A2.2 2.2 0 1 0 14.2 13.8C14.2 12.4 13.5 11.1 12 9.2Z" fill="currentColor"/></svg>';
    const svgJump =
      '<svg viewBox="0 0 24 24" class="ct-ico"><path d="M12 4L19 12H14.5V20H9.5V12H5L12 4Z" fill="currentColor"/></svg>';
    const svgPickup =
      '<svg viewBox="0 0 24 24" class="ct-ico"><path d="M11 4H13V14H11V4ZM11 16.5H13V19.5H11V16.5Z" fill="currentColor"/></svg>';

    const diamond = document.createElement('div');
    diamond.className = 'ct-diamond';

    const btnAttack = this.createIconButton('attack', 'ct-btn ct-btn-attack', svgSword, 'Atacar (X)', 'X');
    const btnDodge = this.createIconButton('dodgeParry', 'ct-btn ct-btn-dodge', svgDodge, 'Esquivar o Parry (B)', 'B');
    const btnJump = this.createIconButton('jump', 'ct-btn ct-btn-jump', svgJump, 'Saltar (A)', 'A');
    const btnPickup = this.createIconButton('interact', 'ct-btn ct-btn-pickup', svgPickup, 'Recoger o Interactuar (Y)', 'Y');
    diamond.append(btnPickup, btnAttack, btnDodge, btnJump);

    const btnLamp = this.createIconButton('lamp', 'ct-btn ct-btn-lamp', svgLamp, 'Lámpara o Termo (LT)', 'LT');
    rightCluster.append(btnLamp, diamond);
    root.append(dpadZone, rightCluster);
    host.appendChild(root);

    this.root = root;
    this.dpadBase = dpadBase;
    this.dpadKnob = dpadKnob;

    this.bindDpadEvents(dpadZone);
    this.mounted = true;
  }

  public unmount(): void {
    if (!this.mounted) {
      return;
    }
    this.resetAllInputs();
    this.root?.remove();
    this.root = null;
    this.dpadBase = null;
    this.dpadKnob = null;
    this.buttonEls.clear();
    this.mounted = false;
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    if (this.root) {
      this.root.style.display = visible ? 'block' : 'none';
    }
    if (!visible) {
      this.resetAllInputs();
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public setOpacity(idleOpacity: number, activeOpacity = 0.7): void {
    this.idleOpacity = Math.max(0.15, Math.min(0.6, idleOpacity));
    this.activeOpacity = Math.max(0.45, Math.min(0.95, activeOpacity));
    if (this.root) {
      this.root.style.setProperty('--ct-idle-opacity', String(this.idleOpacity));
      this.root.style.setProperty('--ct-active-opacity', String(this.activeOpacity));
    }
  }

  public setScale(scale: number): void {
    this.scale = Math.max(0.85, Math.min(1.25, scale));
    if (this.root) {
      this.root.style.setProperty('--ct-scale', String(this.scale));
    }
  }

  public setInteractHighlight(active: boolean): void {
    const btn = this.buttonEls.get('interact');
    if (btn) {
      btn.classList.toggle('ct-pickup-ready', active);
    }
  }

  private lastLampOnVisual: boolean | null = null;
  private lastThermosVisual = -1;

  public setLampHudState(lampOn: boolean, thermosCharges: number): void {
    if (this.lastLampOnVisual === lampOn && this.lastThermosVisual === thermosCharges) return;
    this.lastLampOnVisual = lampOn;
    this.lastThermosVisual = thermosCharges;
    const btn = this.buttonEls.get('lamp');
    if (!btn) return;
    btn.classList.toggle('ct-lamp-on', lampOn);
    btn.classList.toggle('ct-lamp-off', !lampOn);
    const badge = btn.querySelector('.ct-badge');
    if (badge) {
      badge.textContent = `LT · ${thermosCharges}`;
    }
  }

  public poll(dtMs: number): RawInputState {
    const state = createEmptyRawInputState();
    if (!this.visible) {
      return state;
    }

    state.moveX = this.dpadAxisX;
    state.moveY = this.dpadAxisY;
    state.attackHeld = this.activeButtonPointers.has('attack');
    state.dodgeParryHeld = this.activeButtonPointers.has('dodgeParry');
    state.lampHeld = this.activeButtonPointers.has('lamp');
    state.jumpHeld = this.activeButtonPointers.has('jump');
    state.interactHeld = this.activeButtonPointers.has('interact');
    state.healSwipeTriggered = this.pendingHealSwipe;
    this.pendingHealSwipe = false;

    // Update subtle charge/heal visual rings
    if (state.attackHeld) {
      this.attackHoldMs += dtMs;
      this.buttonEls
        .get('attack')
        ?.classList.toggle('ct-charged', this.attackHoldMs >= ATTACK_HEAVY_HOLD_VISUAL_MS);
    } else {
      this.attackHoldMs = 0;
      this.buttonEls.get('attack')?.classList.remove('ct-charged');
    }

    if (state.lampHeld) {
      this.lampHoldMs += dtMs;
      this.buttonEls
        .get('lamp')
        ?.classList.toggle('ct-charged', this.lampHoldMs >= LAMP_HEAL_HOLD_VISUAL_MS);
    } else {
      this.lampHoldMs = 0;
      this.buttonEls.get('lamp')?.classList.remove('ct-charged');
    }

    return state;
  }

  private createIconButton(
    key: RightButtonKey,
    className: string,
    svgMarkup: string,
    ariaLabel: string,
    badgeLabel?: string
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-label', ariaLabel);
    const badge = badgeLabel ? `<span class="ct-badge">${badgeLabel}</span>` : '';
    btn.innerHTML = `${svgMarkup}${badge}`;
    this.buttonEls.set(key, btn);

    btn.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.visible) {
        return;
      }
      // Enforce max 4 simultaneous touch/pointer inputs
      const activeCount = (this.dpadPointerId !== null ? 1 : 0) + this.activeButtonPointers.size;
      if (!this.activeButtonPointers.has(key) && activeCount >= 4) {
        return;
      }

      this.activeButtonPointers.set(key, e.pointerId);
      btn.classList.add('ct-pressed');
      if (typeof btn.setPointerCapture === 'function') {
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic events may not support capture
        }
      }

      if (key === 'lamp') {
        this.lampStartY = e.clientY;
        this.lampSwipeConsumed = false;
      }
    });

    btn.addEventListener('pointermove', (e: PointerEvent) => {
      if (key !== 'lamp') {
        return;
      }
      if (this.activeButtonPointers.get('lamp') !== e.pointerId || this.lampSwipeConsumed) {
        return;
      }
      const deltaUp = this.lampStartY - e.clientY;
      if (deltaUp >= MOBILE_ASSISTS_MS.HEAL_SWIPE_UP_DP) {
        this.lampSwipeConsumed = true;
        this.pendingHealSwipe = true;
        btn.classList.add('ct-charged');
      }
    });

    const release = (e: PointerEvent): void => {
      if (this.activeButtonPointers.get(key) !== e.pointerId) {
        return;
      }
      this.activeButtonPointers.delete(key);
      btn.classList.remove('ct-pressed', 'ct-charged');
    };

    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);

    return btn;
  }

  private bindDpadEvents(zone: HTMLDivElement): void {
    zone.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.visible || this.dpadPointerId !== null) {
        return;
      }
      if (this.activeButtonPointers.size >= 4) {
        return;
      }

      this.dpadPointerId = e.pointerId;
      const rect = this.dpadBase?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        const baseCenterX = rect.left + rect.width * 0.5;
        const baseCenterY = rect.top + rect.height * 0.5;
        // Soft-floating pivot clamped within ±24px of base anchor
        this.dpadAnchorX = baseCenterX + clamp(e.clientX - baseCenterX, -24, 24);
        this.dpadAnchorY = baseCenterY + clamp(e.clientY - baseCenterY, -24, 24);
      } else {
        this.dpadAnchorX = e.clientX;
        this.dpadAnchorY = e.clientY;
      }

      this.dpadBase?.classList.add('ct-pressed');
      if (typeof zone.setPointerCapture === 'function') {
        try {
          zone.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic events may not support capture
        }
      }
      this.updateDpadVector(e.clientX, e.clientY);
    });

    zone.addEventListener('pointermove', (e: PointerEvent) => {
      if (this.dpadPointerId !== e.pointerId) {
        return;
      }
      e.preventDefault();
      this.updateDpadVector(e.clientX, e.clientY);
    });

    const releaseDpad = (e: PointerEvent): void => {
      if (this.dpadPointerId !== e.pointerId) {
        return;
      }
      this.dpadPointerId = null;
      this.dpadAxisX = 0;
      this.dpadAxisY = 0;
      this.dpadBase?.classList.remove('ct-pressed');
      if (this.dpadKnob) {
        this.dpadKnob.style.transform = 'translate(-50%, -50%)';
      }
    };

    zone.addEventListener('pointerup', releaseDpad);
    zone.addEventListener('pointercancel', releaseDpad);
    zone.addEventListener('lostpointercapture', releaseDpad);
  }

  private updateDpadVector(clientX: number, clientY: number): void {
    const dx = clientX - this.dpadAnchorX;
    const dy = clientY - this.dpadAnchorY;
    const dist = Math.hypot(dx, dy);

    if (this.dpadKnob) {
      const clampedDist = Math.min(dist, DPAD_MAX_OFFSET_PX);
      const angle = Math.atan2(dy, dx);
      const ox = dist > 0 ? Math.cos(angle) * clampedDist : 0;
      const oy = dist > 0 ? Math.sin(angle) * clampedDist : 0;
      this.dpadKnob.style.transform = `translate(calc(-50% + ${ox.toFixed(1)}px), calc(-50% + ${oy.toFixed(1)}px))`;
    }

    if (dist < DPAD_DEADZONE_PX) {
      this.dpadAxisX = 0;
      this.dpadAxisY = 0;
      return;
    }

    // Strict horizontal-priority sectors (±62° around left/right) to avoid accidental diagonals on mobile
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const absDeg = Math.abs(angleDeg);

    if (absDeg <= 62) {
      this.dpadAxisX = 1;
      this.dpadAxisY = 0;
    } else if (absDeg >= 118) {
      this.dpadAxisX = -1;
      this.dpadAxisY = 0;
    } else if (angleDeg < 0 && dist >= 24) {
      this.dpadAxisX = 0;
      this.dpadAxisY = -1;
    } else if (angleDeg > 0 && dist >= 24) {
      this.dpadAxisX = 0;
      this.dpadAxisY = 1;
    } else {
      this.dpadAxisX = dx >= 0 ? 1 : -1;
      this.dpadAxisY = 0;
    }
  }

  private resetAllInputs(): void {
    this.dpadPointerId = null;
    this.dpadAxisX = 0;
    this.dpadAxisY = 0;
    this.activeButtonPointers.clear();
    this.pendingHealSwipe = false;
    this.attackHoldMs = 0;
    this.lampHoldMs = 0;
    this.dpadBase?.classList.remove('ct-pressed');
    if (this.dpadKnob) {
      this.dpadKnob.style.transform = 'translate(-50%, -50%)';
    }
    for (const btn of this.buttonEls.values()) {
      btn.classList.remove('ct-pressed', 'ct-charged');
    }
  }

  private injectStyles(): void {
    if (document.getElementById(TOUCH_STYLE_ID)) {
      return;
    }
    const style = document.createElement('style');
    style.id = TOUCH_STYLE_ID;
    style.textContent = `
      .ct-overlay {
        --ct-pad: clamp(104px, 28vmin, 150px);
        --ct-btn-size: clamp(40px, 11.2vmin, 58px);
        --ct-diamond-step: calc(var(--ct-btn-size) * 0.94);
        --ct-diamond-size: calc(var(--ct-diamond-step) * 2 + var(--ct-btn-size));
        position: fixed;
        inset: 0;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
        z-index: 40;
        font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
      }
      .ct-dpad-zone {
        position: absolute;
        left: max(14px, env(safe-area-inset-left, 0px));
        bottom: max(14px, env(safe-area-inset-bottom, 0px));
        width: calc(var(--ct-pad) + 28px);
        height: calc(var(--ct-pad) + 28px);
        pointer-events: auto;
        touch-action: none;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: scale(var(--ct-scale, 1));
        transform-origin: bottom left;
      }
      .ct-dpad-base {
        position: relative;
        width: var(--ct-pad);
        height: var(--ct-pad);
        border-radius: 50%;
        border: 2px solid rgba(154, 164, 170, 0.58);
        background: radial-gradient(circle, rgba(16, 20, 26, 0.62), rgba(8, 10, 13, 0.78));
        box-shadow: inset 0 0 12px rgba(0, 0, 0, 0.65), 0 4px 12px rgba(0, 0, 0, 0.55);
        opacity: calc(var(--ct-idle-opacity, 0.3) + 0.24);
        transition: opacity 80ms ease, border-color 80ms ease;
      }
      .ct-dpad-base.ct-pressed {
        opacity: var(--ct-active-opacity, 0.85);
        border-color: rgba(232, 168, 92, 0.88);
      }
      .ct-dpad-cross-v,
      .ct-dpad-cross-h {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(145deg, rgba(44, 52, 60, 0.92), rgba(18, 22, 27, 0.95));
        border: 1px solid rgba(154, 164, 170, 0.45);
        border-radius: 6px;
        pointer-events: none;
      }
      .ct-dpad-cross-v {
        width: 34%;
        height: 84%;
      }
      .ct-dpad-cross-h {
        width: 84%;
        height: 34%;
      }
      .ct-dpad-center {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 24%;
        height: 24%;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: radial-gradient(circle, rgba(12, 15, 20, 0.9), rgba(32, 38, 46, 0.7));
        pointer-events: none;
      }
      .ct-dpad-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 28%;
        height: 28%;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: radial-gradient(circle at 35% 35%, rgba(200, 208, 212, 0.42), rgba(100, 110, 118, 0.3));
        border: 1.5px solid rgba(212, 218, 214, 0.55);
        pointer-events: none;
      }
      .ct-arrow {
        position: absolute;
        font-size: clamp(9px, 2.3vmin, 12px);
        color: rgba(212, 218, 214, 0.8);
        pointer-events: none;
        line-height: 1;
      }
      .ct-up { top: 12%; left: 50%; transform: translateX(-50%); }
      .ct-down { bottom: 12%; left: 50%; transform: translateX(-50%); }
      .ct-left { left: 12%; top: 50%; transform: translateY(-50%); }
      .ct-right { right: 12%; top: 50%; transform: translateY(-50%); }

      .ct-right-cluster {
        position: absolute;
        right: max(16px, env(safe-area-inset-right, 0px));
        bottom: max(14px, env(safe-area-inset-bottom, 0px));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: clamp(8px, 2vmin, 12px);
        pointer-events: none;
        transform: scale(var(--ct-scale, 1));
        transform-origin: bottom right;
      }
      .ct-diamond {
        position: relative;
        width: var(--ct-diamond-size);
        height: var(--ct-diamond-size);
        pointer-events: none;
      }
      .ct-btn {
        position: absolute;
        width: var(--ct-btn-size);
        height: var(--ct-btn-size);
        border-radius: 50%;
        pointer-events: auto;
        touch-action: none;
        border: 2px solid rgba(154, 164, 170, 0.78);
        box-shadow: inset 0 0 0 2px rgba(8, 10, 13, 0.85), 0 3px 10px rgba(0, 0, 0, 0.65);
        background: radial-gradient(circle at 38% 32%, rgba(36, 42, 49, 0.9), rgba(10, 12, 16, 0.96));
        color: #E2E5E0;
        opacity: calc(var(--ct-idle-opacity, 0.3) + 0.28);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
        transition: opacity 70ms ease, border-color 70ms ease, box-shadow 70ms ease, transform 60ms ease;
      }
      .ct-btn::before {
        content: '';
        position: absolute;
        inset: -12px;
      }
      .ct-ico {
        width: 46%;
        height: 46%;
        pointer-events: none;
        filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.9));
      }
      .ct-ico-sm {
        width: 18px;
        height: 18px;
      }
      .ct-badge {
        position: absolute;
        right: 4px;
        bottom: 3px;
        font-size: clamp(7px, 1.9vmin, 9px);
        font-weight: 700;
        line-height: 1;
        padding: 1px 3px;
        border-radius: 3px;
        background: rgba(8, 10, 13, 0.82);
        color: #D4DAD6;
        letter-spacing: 0.2px;
        pointer-events: none;
      }
      .ct-btn.ct-pressed {
        opacity: var(--ct-active-opacity, 0.9);
        transform: scale(0.92);
        border-color: #E8A85C;
        box-shadow: 0 0 14px rgba(232, 168, 92, 0.72), inset 0 0 8px rgba(232, 168, 92, 0.28);
      }
      .ct-btn.ct-charged {
        border-color: #FFF2C2;
        box-shadow: 0 0 14px rgba(232, 146, 58, 0.88), inset 0 0 8px rgba(255, 179, 71, 0.35);
      }
      /* Classic Xbox / PlayStation diamond positions */
      .ct-btn-pickup {
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        border-color: rgba(217, 164, 72, 0.72);
        color: #F4DEAE;
      }
      .ct-btn-pickup.ct-pressed {
        transform: translateX(-50%) scale(0.92);
      }
      .ct-btn-pickup.ct-pickup-ready {
        opacity: 0.96;
        border-color: #FFB347;
        color: #FFF2C2;
        animation: ctPickupPulse 1.15s ease-in-out infinite;
      }
      .ct-btn-attack {
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        border-color: rgba(110, 152, 198, 0.82);
        color: #DCEAF7;
      }
      .ct-btn-attack.ct-pressed {
        transform: translateY(-50%) scale(0.92);
        border-color: #82B7EE;
      }
      .ct-btn-dodge {
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        border-color: rgba(196, 77, 70, 0.86);
        color: #F5D5D3;
      }
      .ct-btn-dodge.ct-pressed {
        transform: translateY(-50%) scale(0.92);
        border-color: #E85C54;
      }
      .ct-btn-jump {
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        border-color: rgba(98, 168, 118, 0.82);
        color: #D8F0DF;
      }
      .ct-btn-jump.ct-pressed {
        transform: translateX(-50%) scale(0.92);
        border-color: #7ED496;
      }
      /* Shoulder pill button (LT / L2) above the diamond for Lamp / Termo */
      .ct-btn-lamp {
        position: relative;
        width: clamp(86px, 22vmin, 118px);
        height: clamp(30px, 7.6vmin, 38px);
        border-radius: 999px;
        gap: 6px;
        border-color: rgba(209, 138, 62, 0.78);
        color: #FFE4B5;
      }
      .ct-btn-lamp.ct-lamp-on {
        border-color: #FFB347;
        color: #FFF2C2;
        box-shadow: inset 0 0 10px rgba(232, 146, 58, 0.28), 0 0 10px rgba(232, 146, 58, 0.4);
      }
      .ct-btn-lamp.ct-lamp-off {
        border-color: rgba(110, 120, 128, 0.6);
        color: #9AA4AA;
        box-shadow: inset 0 0 0 2px rgba(8, 10, 13, 0.85);
      }
      .ct-btn-lamp .ct-badge {
        position: static;
        background: transparent;
        font-size: clamp(9px, 2.2vmin, 11px);
        color: #F7C65E;
      }
      @keyframes ctPickupPulse {
        0%, 100% { box-shadow: 0 0 10px rgba(255, 179, 71, 0.55); }
        50% { box-shadow: 0 0 18px rgba(255, 210, 120, 0.95); }
      }
      @media (orientation: portrait) and (max-width: 600px) {
        .ct-overlay {
          --ct-pad: clamp(98px, 29vw, 132px);
          --ct-btn-size: clamp(38px, 11.2vw, 48px);
          --ct-diamond-step: calc(var(--ct-btn-size) * 0.9);
        }
        .ct-dpad-zone {
          left: max(8px, env(safe-area-inset-left, 0px));
          bottom: max(18px, env(safe-area-inset-bottom, 0px));
        }
        .ct-right-cluster {
          right: max(10px, env(safe-area-inset-right, 0px));
          bottom: max(18px, env(safe-area-inset-bottom, 0px));
        }
      }
    `;
    document.head.appendChild(style);
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
