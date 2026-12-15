import { describe, expect, it } from 'vitest';
import { UnifiedInputManager } from '../src/input/UnifiedInputManager';
import { sanitizeEngravedName } from '../src/persistence/SaveManager';

describe('Fase 1 · Auditoría de interfaz, nombre e input híbrido', () => {
  it('valida SIN NOMBRE y límite exacto de 12 caracteres', () => {
    expect(sanitizeEngravedName('')).toBe('SIN NOMBRE');
    expect(sanitizeEngravedName('   ')).toBe('SIN NOMBRE');
    expect(sanitizeEngravedName('CARACAS-123456789')).toHaveLength(12);
    expect(sanitizeEngravedName('ABCDEFGHIJKL')).toBe('ABCDEFGHIJKL');
  });

  it('alterna controles táctiles según última entrada (teclado <-> táctil) y respeta estado no jugable', () => {
    const input = new UnifiedInputManager();
    input.setTouchControlsVisible(false);
    input.setInputMode('touch');
    expect(input.getInputMode()).toBe('touch');
    expect(input.getTouchOverlay().isVisible()).toBe(false);

    input.setTouchControlsVisible(true);
    expect(input.getTouchOverlay().isVisible()).toBe(true);

    input.setInputMode('keyboard');
    expect(input.getInputMode()).toBe('keyboard');
    expect(input.getTouchOverlay().isVisible()).toBe(false);

    input.setInputMode('touch');
    expect(input.getTouchOverlay().isVisible()).toBe(true);

    input.setTouchControlsVisible(false);
    expect(input.getTouchOverlay().isVisible()).toBe(false);
    input.destroy();
  });
});
