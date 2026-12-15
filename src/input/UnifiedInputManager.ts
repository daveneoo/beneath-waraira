import { MOBILE_ASSISTS_MS } from '../config/physicsConstants';
import type { AxisValue, InputSnapshot } from '../core/Types';
import { InputBuffer } from './InputBuffer';
import {
  KeyboardGamepadAdapter,
  createEmptyRawInputState,
  type RawInputState
} from './KeyboardGamepadAdapter';
import { TouchOverlayController, type TouchOverlayOptions } from './TouchOverlayController';

const MAX_SIMULTANEOUS_INPUTS = 4;
const TOUCH_HEAVY_HOLD_MS = 240;
const TOUCH_HEAL_HOLD_MS = 350;

/**
 * Unifies Touch + Keyboard + Gamepad into one deterministic InputSnapshot per 60Hz tick,
 * enforcing the hard mobile constraint of <= 4 simultaneous active inputs.
 */
export class UnifiedInputManager {
  private readonly keyboardAdapter: KeyboardGamepadAdapter;
  private readonly touchOverlay: TouchOverlayController;
  private readonly buffer: InputBuffer;

  private prevJumpHeld = false;
  private prevAttackHeld = false;
  private prevDodgeParryHeld = false;
  private prevLampHeld = false;
  private prevHealDirectHeld = false;
  private prevInteractHeld = false;
  private prevPauseHeld = false;

  private attackHoldMs = 0;
  private lampHoldMs = 0;
  private lampHoldHealTriggered = false;

  // Neutral-release grace for fair mobile Parry vs Dodge Roll disambiguation
  private lastNonZeroMoveX: AxisValue = 0;
  private timeSinceMoveReleaseMs = 9999;

  private injectedRaw: RawInputState | null = null;
  private activeInputMode: 'keyboard' | 'touch' | 'gamepad' = 'keyboard';
  private gameplayControlsAllowed = false;
  private readonly onWindowPointerDown: (e: PointerEvent) => void;
  private readonly onWindowKeyDown: (e: KeyboardEvent) => void;

  constructor(options: TouchOverlayOptions = {}) {
    this.keyboardAdapter = new KeyboardGamepadAdapter();
    this.touchOverlay = new TouchOverlayController(options);
    this.buffer = new InputBuffer();

    // Default to visible on-screen controller layout during gameplay so both mobile
    // and desktop web testers immediately see the classic Xbox/PS buttons.
    // Players can still hide them anytime via the top-right controller toggle or keyboard input.
    this.activeInputMode = 'touch';

    this.onWindowPointerDown = (e: PointerEvent): void => {
      if (e.pointerType === 'touch') {
        this.setInputMode('touch');
      }
    };
    this.onWindowKeyDown = (e: KeyboardEvent): void => {
      if (
        e.code.startsWith('Key') ||
        e.code.startsWith('Arrow') ||
        e.code === 'Space' ||
        e.code === 'Escape'
      ) {
        this.setInputMode('keyboard');
      }
    };
  }

  public attach(touchHost?: HTMLElement): void {
    this.keyboardAdapter.attach();
    this.touchOverlay.mount(touchHost);
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.onWindowPointerDown, { passive: true });
      window.addEventListener('keydown', this.onWindowKeyDown, { passive: true });
    }
  }

  public destroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.onWindowPointerDown);
      window.removeEventListener('keydown', this.onWindowKeyDown);
    }
    this.keyboardAdapter.detach();
    this.touchOverlay.unmount();
    this.buffer.clear();
  }

  public getInputMode(): 'keyboard' | 'touch' | 'gamepad' {
    return this.activeInputMode;
  }

  private lockedTouchVisible = false;

  public setLockedTouchVisible(locked: boolean): void {
    this.lockedTouchVisible = locked;
    if (locked) {
      this.activeInputMode = 'touch';
    }
    this.syncTouchVisibility();
  }

  public isLockedTouchVisible(): boolean {
    return this.lockedTouchVisible;
  }

  public toggleTouchOverlayManual(): boolean {
    const nextVisible = !(this.gameplayControlsAllowed && this.activeInputMode === 'touch');
    this.lockedTouchVisible = nextVisible;
    this.activeInputMode = nextVisible ? 'touch' : 'keyboard';
    this.syncTouchVisibility();
    return nextVisible;
  }

  public setInputMode(mode: 'keyboard' | 'touch' | 'gamepad'): void {
    if (this.lockedTouchVisible && mode === 'keyboard') return;
    if (this.activeInputMode === mode) return;
    this.activeInputMode = mode;
    this.syncTouchVisibility();
  }

  public setTouchControlsVisible(visible: boolean): void {
    this.gameplayControlsAllowed = visible;
    this.syncTouchVisibility();
  }

  private syncTouchVisibility(): void {
    this.touchOverlay.setVisible(this.gameplayControlsAllowed && this.activeInputMode === 'touch');
  }

  public setKeyboardEnabled(enabled: boolean): void {
    this.keyboardAdapter.setEnabled(enabled);
  }

  public getTouchOverlay(): TouchOverlayController {
    return this.touchOverlay;
  }

  public getKeyboardAdapter(): KeyboardGamepadAdapter {
    return this.keyboardAdapter;
  }

  public getBuffer(): InputBuffer {
    return this.buffer;
  }

  /**
   * Test hook for deterministic headless simulation in Vitest.
   */
  public setTestRawState(raw: Partial<RawInputState> | null): void {
    this.injectedRaw = raw ? { ...createEmptyRawInputState(), ...raw } : null;
  }

  public sample(
    dtMs: number,
    isGrounded = true,
    jumpedIntentionally = false,
    rolledOffLedge = false
  ): InputSnapshot {
    const raw = this.injectedRaw ?? this.mergeAdapters(dtMs);

    // Enforce strict <= 4 simultaneous inputs limit (mobile-first hard constraint)
    const capped = this.enforceMaxFourInputs(raw);

    // Track neutral release grace
    if (capped.moveX !== 0) {
      this.lastNonZeroMoveX = capped.moveX;
      this.timeSinceMoveReleaseMs = 0;
    } else {
      this.timeSinceMoveReleaseMs = Math.min(9999, this.timeSinceMoveReleaseMs + dtMs);
    }

    const jumpPressed = capped.jumpHeld && !this.prevJumpHeld;
    const jumpJustReleased = !capped.jumpHeld && this.prevJumpHeld;

    const attackPressed = capped.attackHeld && !this.prevAttackHeld;
    const attackJustReleased = !capped.attackHeld && this.prevAttackHeld;
    if (capped.attackHeld) {
      this.attackHoldMs = attackPressed ? 0 : this.attackHoldMs + dtMs;
    } else if (!attackJustReleased) {
      this.attackHoldMs = 0;
    }
    const reportedAttackHoldMs = this.attackHoldMs;
    if (attackJustReleased) {
      this.attackHoldMs = 0;
    }

    const dodgeParryPressed = capped.dodgeParryHeld && !this.prevDodgeParryHeld;

    const lampPressedRaw = capped.lampHeld && !this.prevLampHeld;
    const lampJustReleased = !capped.lampHeld && this.prevLampHeld;
    if (capped.lampHeld) {
      if (lampPressedRaw) {
        this.lampHoldMs = 0;
        this.lampHoldHealTriggered = false;
      } else {
        this.lampHoldMs += dtMs;
      }
    }

    const healDirectPressed = capped.healDirectHeld && !this.prevHealDirectHeld;
    let healTriggered = healDirectPressed || capped.healSwipeTriggered;

    if (capped.lampHeld && !this.lampHoldHealTriggered && this.lampHoldMs >= TOUCH_HEAL_HOLD_MS) {
      this.lampHoldHealTriggered = true;
      healTriggered = true;
    }

    // Lamp toggle triggers on release if short tap (< 350 ms) and no heal swipe occurred
    const lampTapToggle =
      lampJustReleased && !this.lampHoldHealTriggered && !capped.healSwipeTriggered;

    if (lampJustReleased) {
      this.lampHoldMs = 0;
      this.lampHoldHealTriggered = false;
    }

    const interactPressed = capped.interactHeld && !this.prevInteractHeld;
    const pausePressed = capped.pauseHeld && !this.prevPauseHeld;

    // Update assist buffers (coyote, jump buffer, last-input-wins combat buffer)
    this.buffer.update(dtMs, isGrounded, jumpedIntentionally, rolledOffLedge);

    if (jumpPressed) {
      this.buffer.bufferJump();
    }
    if (healTriggered) {
      this.buffer.bufferCombat('heal', capped.moveX);
    } else if (dodgeParryPressed) {
      const action = capped.moveX !== 0 ? 'dodge' : 'parry';
      this.buffer.bufferCombat(action, capped.moveX);
    } else if (attackJustReleased && reportedAttackHoldMs >= TOUCH_HEAVY_HOLD_MS) {
      this.buffer.bufferCombat('heavyAttack', capped.moveX);
    } else if (attackPressed) {
      this.buffer.bufferCombat('lightAttack', capped.moveX);
    } else if (lampTapToggle) {
      this.buffer.bufferCombat('lampToggle', capped.moveX);
    } else if (interactPressed) {
      this.buffer.bufferCombat('interact', capped.moveX);
    }

    this.prevJumpHeld = capped.jumpHeld;
    this.prevAttackHeld = capped.attackHeld;
    this.prevDodgeParryHeld = capped.dodgeParryHeld;
    this.prevLampHeld = capped.lampHeld;
    this.prevHealDirectHeld = capped.healDirectHeld;
    this.prevInteractHeld = capped.interactHeld;
    this.prevPauseHeld = capped.pauseHeld;

    return {
      moveX: capped.moveX,
      moveY: capped.moveY,
      jumpPressed,
      jumpHeld: capped.jumpHeld,
      jumpJustReleased,
      attackPressed,
      attackHeld: capped.attackHeld,
      attackJustReleased,
      attackHoldMs: reportedAttackHoldMs,
      dodgeParryPressed,
      lampPressed: lampTapToggle,
      lampHeld: capped.lampHeld,
      lampHoldMs: this.lampHoldMs,
      healTriggered,
      interactPressed,
      pausePressed,
      activeInputCount: capped.activeInputCount
    };
  }

  public isWithinNeutralReleaseGrace(): boolean {
    return this.timeSinceMoveReleaseMs <= MOBILE_ASSISTS_MS.PARRY_NEUTRAL_GRACE;
  }

  public getLastNonZeroMoveX(): AxisValue {
    return this.lastNonZeroMoveX;
  }

  private mergeAdapters(dtMs: number): RawInputState {
    const kb = this.keyboardAdapter.poll();
    const touch = this.touchOverlay.poll(dtMs);

    return {
      moveX: touch.moveX !== 0 ? touch.moveX : kb.moveX,
      moveY: touch.moveY !== 0 ? touch.moveY : kb.moveY,
      jumpHeld: kb.jumpHeld || touch.jumpHeld,
      attackHeld: kb.attackHeld || touch.attackHeld,
      dodgeParryHeld: kb.dodgeParryHeld || touch.dodgeParryHeld,
      lampHeld: kb.lampHeld || touch.lampHeld,
      healDirectHeld: kb.healDirectHeld || touch.healDirectHeld,
      interactHeld: kb.interactHeld || touch.interactHeld,
      pauseHeld: kb.pauseHeld || touch.pauseHeld,
      healSwipeTriggered: kb.healSwipeTriggered || touch.healSwipeTriggered
    };
  }

  /**
   * Guarantees activeInputCount never exceeds 4 simultaneous inputs.
   * Priority order: movement -> dodge/parry -> attack -> jump -> lamp -> heal -> interact -> pause.
   */
  private enforceMaxFourInputs(raw: RawInputState): RawInputState & { activeInputCount: number } {
    const out: RawInputState & { activeInputCount: number } = {
      ...createEmptyRawInputState(),
      healSwipeTriggered: raw.healSwipeTriggered,
      activeInputCount: 0
    };

    let used = 0;
    const take = (): boolean => {
      if (used >= MAX_SIMULTANEOUS_INPUTS) {
        return false;
      }
      used += 1;
      return true;
    };

    // Directional input counts as 1 logical thumb input (or 2 if diagonal)
    if (raw.moveX !== 0 && take()) {
      out.moveX = raw.moveX;
    }
    if (raw.moveY !== 0 && take()) {
      out.moveY = raw.moveY;
    }
    if (raw.dodgeParryHeld && take()) {
      out.dodgeParryHeld = true;
    }
    if (raw.attackHeld && take()) {
      out.attackHeld = true;
    }
    if (raw.jumpHeld && take()) {
      out.jumpHeld = true;
    }
    if (raw.lampHeld && take()) {
      out.lampHeld = true;
    }
    if (raw.healDirectHeld && take()) {
      out.healDirectHeld = true;
    }
    if (raw.interactHeld && take()) {
      out.interactHeld = true;
    }
    if (raw.pauseHeld && take()) {
      out.pauseHeld = true;
    }

    out.activeInputCount = used;
    return out;
  }
}
