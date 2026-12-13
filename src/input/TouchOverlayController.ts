import { MOBILE_ASSISTS_MS } from '../config/physicsConstants';
import type { AxisValue } from '../core/Types';
import { createEmptyRawInputState, type RawInputState } from './KeyboardGamepadAdapter';

const TOUCH_STYLE_ID = 'ceniza-touch-overlay-styles';
const DPAD_DEADZONE_PX = 14;
const DPAD_MAX_OFFSET_PX = 36;
const ATTACK_HEAVY_HOLD_VISUAL_MS = 240;
const LAMP_HEAL_HOLD_VISUAL_MS = 350;

type RightButtonKey = 'attack' | 'dodgeParry' | 'lamp' | 'jump';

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

    // Left zone: Adaptive D-Pad
    const dpadZone = document.createElement('div');
    dpadZone.className = 'ct-dpad-zone';
    dpadZone.setAttribute('aria-label', 'Control direccional');

    const dpadBase = document.createElement('div');
    dpadBase.className = 'ct-dpad-base';
    dpadBase.innerHTML =
      '<span class="ct-arrow ct-up">▲</span>' +
      '<span class="ct-arrow ct-down">▼</span>' +
      '<span class="ct-arrow ct-left">◄</span>' +
      '<span class="ct-arrow ct-right">►</span>';

    const dpadKnob = document.createElement('div');
    dpadKnob.className = 'ct-dpad-knob';
    dpadBase.appendChild(dpadKnob);
    dpadZone.appendChild(dpadBase);

    // Right zone: 3 primary combat/survival buttons + discreet Jump at inner bottom
    const rightCluster = document.createElement('div');
    rightCluster.className = 'ct-right-cluster';

    const btnAttack = this.createButton('attack', 'ct-btn ct-btn-attack', 'ATK', 'LIG / CARG');
    const btnDodge = this.createButton('dodgeParry', 'ct-btn ct-btn-dodge', 'ESQ', 'DIR / PARRY');
    const btnLamp = this.createButton('lamp', 'ct-btn ct-btn-lamp', 'LUZ', 'TAP / TERMO▲');
    const btnJump = this.createButton('jump', 'ct-btn ct-btn-jump', '▲', 'SALTO');

    rightCluster.append(btnLamp, btnDodge, btnAttack, btnJump);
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

  private createButton(
    key: RightButtonKey,
    className: string,
    title: string,
    sub: string
  ): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.innerHTML = `<span class="ct-btn-main">${title}</span><span class="ct-btn-sub">${sub}</span>`;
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

    // Horizontal-priority sectors (±50° around left/right) to prevent accidental crouch/climb
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const absDeg = Math.abs(angleDeg);

    if (absDeg <= 50) {
      this.dpadAxisX = 1;
      this.dpadAxisY = 0;
    } else if (absDeg >= 130) {
      this.dpadAxisX = -1;
      this.dpadAxisY = 0;
    } else if (angleDeg < 0 && dist >= 22) {
      this.dpadAxisX = 0;
      this.dpadAxisY = -1;
    } else if (angleDeg > 0 && dist >= 22) {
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
        position: fixed;
        inset: 0;
        pointer-events: none;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
        z-index: 40;
        font-family: monospace;
      }
      .ct-dpad-zone {
        position: absolute;
        left: max(18px, env(safe-area-inset-left, 0px));
        bottom: max(16px, env(safe-area-inset-bottom, 0px));
        width: 176px;
        height: 176px;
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
        width: 128px;
        height: 128px;
        border-radius: 50%;
        border: 2px solid rgba(190, 198, 200, 0.55);
        background: radial-gradient(circle, rgba(20, 24, 28, 0.55), rgba(8, 10, 13, 0.72));
        opacity: var(--ct-idle-opacity, 0.3);
        transition: opacity 80ms ease;
      }
      .ct-dpad-base.ct-pressed {
        opacity: var(--ct-active-opacity, 0.7);
        border-color: rgba(232, 168, 92, 0.85);
      }
      .ct-dpad-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        background: rgba(140, 151, 155, 0.45);
        border: 2px solid rgba(212, 218, 214, 0.7);
      }
      .ct-arrow {
        position: absolute;
        font-size: 12px;
        color: rgba(212, 218, 214, 0.75);
        pointer-events: none;
      }
      .ct-up { top: 8px; left: 50%; transform: translateX(-50%); }
      .ct-down { bottom: 8px; left: 50%; transform: translateX(-50%); }
      .ct-left { left: 10px; top: 50%; transform: translateY(-50%); }
      .ct-right { right: 10px; top: 50%; transform: translateY(-50%); }

      .ct-right-cluster {
        position: absolute;
        right: max(18px, env(safe-area-inset-right, 0px));
        bottom: max(16px, env(safe-area-inset-bottom, 0px));
        width: 210px;
        height: 190px;
        pointer-events: none;
        transform: scale(var(--ct-scale, 1));
        transform-origin: bottom right;
      }
      .ct-btn {
        position: absolute;
        border-radius: 50%;
        pointer-events: auto;
        touch-action: none;
        border: 2px solid rgba(190, 198, 200, 0.58);
        background: radial-gradient(circle, rgba(24, 28, 32, 0.78), rgba(8, 10, 13, 0.9));
        color: #E2E5E0;
        opacity: var(--ct-idle-opacity, 0.3);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0;
        cursor: pointer;
        transition: opacity 70ms ease, border-color 70ms ease, transform 60ms ease;
      }
      .ct-btn.ct-pressed {
        opacity: var(--ct-active-opacity, 0.7);
        transform: scale(0.95);
        border-color: #E6A14F;
      }
      .ct-btn.ct-charged {
        border-color: #FFF2C2;
        box-shadow: 0 0 12px rgba(232, 146, 58, 0.8);
      }
      .ct-btn-main {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.5px;
        line-height: 1.05;
      }
      .ct-btn-sub {
        font-size: 8px;
        opacity: 0.8;
        letter-spacing: 0.2px;
        margin-top: 2px;
      }
      .ct-btn-attack {
        width: 68px;
        height: 68px;
        right: 6px;
        bottom: 10px;
      }
      .ct-btn-dodge {
        width: 60px;
        height: 60px;
        right: 82px;
        bottom: 58px;
      }
      .ct-btn-lamp {
        width: 54px;
        height: 54px;
        right: 14px;
        bottom: 112px;
      }
      .ct-btn-jump {
        width: 52px;
        height: 52px;
        right: 146px;
        bottom: 6px;
        opacity: calc(var(--ct-idle-opacity, 0.3) * 0.85);
      }
    `;
    document.head.appendChild(style);
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
