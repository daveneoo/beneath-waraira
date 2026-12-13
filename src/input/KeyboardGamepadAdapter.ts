import type { AxisValue } from '../core/Types';

export interface RawInputState {
  moveX: AxisValue;
  moveY: AxisValue;
  jumpHeld: boolean;
  attackHeld: boolean;
  dodgeParryHeld: boolean;
  lampHeld: boolean;
  healDirectHeld: boolean;
  interactHeld: boolean;
  pauseHeld: boolean;
  /** Optional swipe-up gesture on touch Lamp/Termo button */
  healSwipeTriggered: boolean;
}

export function createEmptyRawInputState(): RawInputState {
  return {
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    attackHeld: false,
    dodgeParryHeld: false,
    lampHeld: false,
    healDirectHeld: false,
    interactHeld: false,
    pauseHeld: false,
    healSwipeTriggered: false
  };
}

const PREVENT_DEFAULT_KEYS = new Set<string>([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'Tab'
]);

/**
 * Keyboard + Standard Gamepad adapter for desktop preview/development and QA.
 * Safe no-op in headless Node/Vitest environments.
 */
export class KeyboardGamepadAdapter {
  private readonly pressedKeys = new Set<string>();
  private attached = false;
  private enabled = true;

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled || this.isTypingInTextField(event.target)) {
      return;
    }
    if (PREVENT_DEFAULT_KEYS.has(event.code)) {
      event.preventDefault();
    }
    this.pressedKeys.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private readonly handleBlur = (): void => {
    this.pressedKeys.clear();
  };

  public attach(): void {
    if (this.attached || typeof window === 'undefined') {
      return;
    }
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.attached = true;
  }

  public detach(): void {
    if (!this.attached || typeof window === 'undefined') {
      return;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.pressedKeys.clear();
    this.attached = false;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.pressedKeys.clear();
    }
  }

  public setKeyStateForTest(code: string, pressed: boolean): void {
    if (pressed) {
      this.pressedKeys.add(code);
    } else {
      this.pressedKeys.delete(code);
    }
  }

  public clearKeys(): void {
    this.pressedKeys.clear();
  }

  public poll(): RawInputState {
    const state = createEmptyRawInputState();
    if (!this.enabled) {
      return state;
    }

    const left = this.isAnyDown('KeyA', 'ArrowLeft');
    const right = this.isAnyDown('KeyD', 'ArrowRight');
    const up = this.isAnyDown('KeyW', 'ArrowUp');
    const down = this.isAnyDown('KeyS', 'ArrowDown');

    state.moveX = left === right ? 0 : right ? 1 : -1;
    state.moveY = up === down ? 0 : down ? 1 : -1;
    state.jumpHeld = this.isAnyDown('Space');
    state.attackHeld = this.isAnyDown('KeyJ', 'KeyZ');
    state.dodgeParryHeld = this.isAnyDown('KeyK', 'KeyX');
    state.lampHeld = this.isAnyDown('KeyL', 'KeyC');
    state.healDirectHeld = this.isAnyDown('KeyH', 'KeyV');
    state.interactHeld = this.isAnyDown('KeyE');
    state.pauseHeld = this.isAnyDown('Escape', 'Tab');

    this.mergeGamepad(state);
    return state;
  }

  private isAnyDown(...codes: string[]): boolean {
    for (const code of codes) {
      if (this.pressedKeys.has(code)) {
        return true;
      }
    }
    return false;
  }

  private isTypingInTextField(target: EventTarget | null): boolean {
    if (!target || typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  private mergeGamepad(state: RawInputState): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }
    const pads = navigator.getGamepads();
    if (!pads) {
      return;
    }

    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i += 1) {
      const candidate = pads[i];
      if (candidate && candidate.connected) {
        pad = candidate;
        break;
      }
    }
    if (!pad) {
      return;
    }

    const axisX = pad.axes[0] ?? 0;
    const axisY = pad.axes[1] ?? 0;
    const dpadLeft = pad.buttons[14]?.pressed ?? false;
    const dpadRight = pad.buttons[15]?.pressed ?? false;
    const dpadUp = pad.buttons[12]?.pressed ?? false;
    const dpadDown = pad.buttons[13]?.pressed ?? false;

    if (state.moveX === 0) {
      if (axisX < -0.35 || dpadLeft) {
        state.moveX = -1;
      } else if (axisX > 0.35 || dpadRight) {
        state.moveX = 1;
      }
    }

    if (state.moveY === 0) {
      if (axisY < -0.45 || dpadUp) {
        state.moveY = -1;
      } else if (axisY > 0.45 || dpadDown) {
        state.moveY = 1;
      }
    }

    if (pad.buttons[0]?.pressed) state.jumpHeld = true; // A / Cross
    if (pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) state.attackHeld = true; // X / RB
    if (pad.buttons[1]?.pressed || pad.buttons[4]?.pressed) state.dodgeParryHeld = true; // B / LB
    if (pad.buttons[6]?.pressed || pad.buttons[10]?.pressed) state.lampHeld = true; // LT / L3
    if (pad.buttons[3]?.pressed) state.interactHeld = true; // Y / Triangle
    if (pad.buttons[9]?.pressed) state.pauseHeld = true; // Start
  }
}
