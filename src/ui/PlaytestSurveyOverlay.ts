import { PLAYTEST_CONFIG } from '../config/playtestConfig';
import { PALETTE } from '../rendering/Palette';

export interface PlaytestRunSummary {
  engravedName: string;
  weaponName: string;
  deathCount: number;
  deviceType: 'Móvil' | 'PC';
}

export interface PlaytestSurveyPayload extends PlaytestRunSummary {
  game: string;
  rating: number;
  combatFeel: string;
  atmosphere: string;
  comment: string;
  submittedAt: string;
  userAgent: string;
}

const STORAGE_KEY = 'beneath_waraira_playtest_feedback';

const COMBAT_OPTIONS = [
  'Muy fluido',
  'Bien',
  'Difícil en móvil',
  'Necesita ajustes'
] as const;

const ATMOSPHERE_OPTIONS = [
  'Inconfundible',
  'Muy buena',
  'Falta detalle'
] as const;

/**
 * Solemn Dark Souls III-styled post-boss playtest survey overlay.
 * Touch-friendly, scrollable on iPhone Safari, zero backend required for GitHub Pages.
 */
export class PlaytestSurveyOverlay {
  private rootEl: HTMLDivElement | null = null;

  public open(summary: PlaytestRunSummary, onClose: () => void): void {
    this.close();
    if (typeof document === 'undefined') return;

    let rating = 5;
    let combatFeel: string = COMBAT_OPTIONS[0];
    let atmosphere: string = ATMOSPHERE_OPTIONS[0];

    const root = document.createElement('div');
    root.id = 'beneath-waraira-survey';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:60',
      'overflow-y:auto',
      '-webkit-overflow-scrolling:touch',
      'display:flex',
      'align-items:flex-start',
      'justify-content:center',
      'padding:calc(env(safe-area-inset-top, 0px) + 14px) 14px calc(env(safe-area-inset-bottom, 0px) + 20px)',
      'background:rgba(8,10,13,0.92)',
      `color:${PALETTE.BONE_PALE}`,
      'font-family:Georgia,"Times New Roman",serif',
      'pointer-events:auto',
      'touch-action:pan-y'
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'width:min(480px, 95vw)',
      'margin:auto 0',
      'background:rgba(14,18,23,0.96)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      'box-shadow:0 16px 48px rgba(0,0,0,0.9), inset 0 0 28px rgba(122,50,20,0.12)',
      'padding:16px 18px 18px',
      'border-radius:2px',
      'text-align:left'
    ].join(';');

    const header = document.createElement('div');
    header.style.cssText = 'text-align:center;margin-bottom:12px;';
    header.innerHTML = [
      `<div style="font-size:10px;letter-spacing:2.4px;color:${PALETTE.ASH_MOTE};">${PLAYTEST_CONFIG.gameTitle}</div>`,
      `<h2 style="margin:4px 0 6px;font-size:16px;letter-spacing:1.6px;color:${PALETTE.FIRE_GOLD};">GRACIAS POR JUGAR EL PLAYTEST, ${escapeHtml(summary.engravedName)}</h2>`,
      `<div style="font-size:11px;color:${PALETTE.PALE_PLASTER};">Arma: <b>${escapeHtml(summary.weaponName)}</b> · Caídas: <b>${summary.deathCount}</b> · ${summary.deviceType}</div>`
    ].join('');

    const sectionTitleStyle = `font-size:11px;letter-spacing:1.2px;color:${PALETTE.LAMP_AMBER};margin:10px 0 6px;text-transform:uppercase;`;

    // Q1: 1-5 Embers rating
    const q1Label = document.createElement('div');
    q1Label.textContent = '1. Calificación general';
    q1Label.style.cssText = sectionTitleStyle;

    const starsRow = document.createElement('div');
    starsRow.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-bottom:6px;';
    const starBtns: HTMLButtonElement[] = [];

    const syncStars = (): void => {
      starBtns.forEach((b, idx) => {
        const lit = idx + 1 <= rating;
        b.style.borderColor = lit ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME;
        b.style.background = lit ? 'rgba(189,79,28,0.35)' : 'rgba(17,22,27,0.85)';
        b.style.color = lit ? PALETTE.FIRE_GOLD : PALETTE.ASH_MOTE;
      });
    };

    for (let i = 1; i <= 5; i += 1) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `★ ${i}`;
      b.style.cssText = [
        'flex:1',
        'padding:7px 4px',
        `border:1px solid ${PALETTE.UI_FRAME}`,
        'background:rgba(17,22,27,0.85)',
        'font-family:Georgia,serif',
        'font-size:12px',
        'cursor:pointer',
        'border-radius:2px'
      ].join(';');
      b.addEventListener('click', () => {
        rating = i;
        syncStars();
      });
      starBtns.push(b);
      starsRow.appendChild(b);
    }
    syncStars();

    // Helper for radio pill groups
    const buildPillGroup = (
      title: string,
      options: readonly string[],
      getVal: () => string,
      setVal: (v: string) => void
    ): HTMLElement => {
      const wrap = document.createElement('div');
      const lbl = document.createElement('div');
      lbl.textContent = title;
      lbl.style.cssText = sectionTitleStyle;

      const row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
      const btns: Array<{ val: string; el: HTMLButtonElement }> = [];

      const sync = (): void => {
        const cur = getVal();
        for (const item of btns) {
          const active = item.val === cur;
          item.el.style.borderColor = active ? PALETTE.LAMP_AMBER : PALETTE.UI_FRAME;
          item.el.style.background = active ? 'rgba(122,50,20,0.4)' : 'rgba(17,22,27,0.85)';
          item.el.style.color = active ? PALETTE.SPARK_CORE : PALETTE.BONE_PALE;
        }
      };

      for (const opt of options) {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = opt;
        el.style.cssText = [
          'padding:6px 10px',
          `border:1px solid ${PALETTE.UI_FRAME}`,
          'background:rgba(17,22,27,0.85)',
          `color:${PALETTE.BONE_PALE}`,
          'font-family:Georgia,serif',
          'font-size:11px',
          'cursor:pointer',
          'border-radius:2px'
        ].join(';');
        el.addEventListener('click', () => {
          setVal(opt);
          sync();
        });
        btns.push({ val: opt, el });
        row.appendChild(el);
      }
      sync();
      wrap.appendChild(lbl);
      wrap.appendChild(row);
      return wrap;
    };

    const q2 = buildPillGroup(
      '2. Combate y controles',
      COMBAT_OPTIONS,
      () => combatFeel,
      (v) => {
        combatFeel = v;
      }
    );

    const q3 = buildPillGroup(
      '3. Atmósfera de Caracas y El Silbón',
      ATMOSPHERE_OPTIONS,
      () => atmosphere,
      (v) => {
        atmosphere = v;
      }
    );

    // Q4: Comment
    const q4Label = document.createElement('div');
    q4Label.textContent = '4. ¿Qué mejorarías o qué fue lo que más te gustó? (Opcional)';
    q4Label.style.cssText = sectionTitleStyle;

    const textarea = document.createElement('textarea');
    textarea.rows = 3;
    textarea.maxLength = 400;
    textarea.placeholder = 'Escribe tu impresión aquí...';
    textarea.style.cssText = [
      'width:100%',
      'padding:8px 10px',
      'background:rgba(24,30,36,0.92)',
      `border:1px solid ${PALETTE.UI_FRAME}`,
      `color:${PALETTE.SPARK_CORE}`,
      'font-family:Georgia,serif',
      'font-size:12px',
      'resize:vertical',
      'outline:none',
      '-webkit-user-select:text',
      'user-select:text'
    ].join(';');

    const statusMsg = document.createElement('div');
    statusMsg.style.cssText = `font-size:11px;color:${PALETTE.FIRE_GOLD};min-height:16px;margin-top:8px;text-align:center;`;

    const buildPayload = (): PlaytestSurveyPayload => ({
      game: PLAYTEST_CONFIG.gameTitle,
      ...summary,
      rating,
      combatFeel,
      atmosphere,
      comment: textarea.value.trim(),
      submittedAt: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
    });

    const formatShareText = (p: PlaytestSurveyPayload): string => {
      const lines = [
        `🔥 ${p.game} — Feedback Playtest`,
        `Jugador: ${p.engravedName} (${p.deviceType})`,
        `Arma: ${p.weaponName} · Caídas: ${p.deathCount}`,
        `Calificación: ${'★'.repeat(p.rating)}${'☆'.repeat(5 - p.rating)} (${p.rating}/5)`,
        `Combate y controles: ${p.combatFeel}`,
        `Atmósfera Caracas / El Silbón: ${p.atmosphere}`
      ];
      if (p.comment) {
        lines.push(`Comentario: ${p.comment}`);
      }
      return lines.join('\n');
    };

    const persistLocal = (p: PlaytestSurveyPayload): void => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const list: PlaytestSurveyPayload[] = raw ? (JSON.parse(raw) as PlaytestSurveyPayload[]) : [];
        list.push(p);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch {
        // Ignore storage quota errors
      }
    };

    // Action buttons row
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;justify-content:center;';

    const makeActionBtn = (label: string, primary = false): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = [
        'padding:8px 12px',
        primary ? `background:${PALETTE.EMBER_GLOW}` : 'background:rgba(29,36,43,0.9)',
        `border:1px solid ${primary ? PALETTE.LAMP_AMBER : PALETTE.CONCRETE_EDGE}`,
        `color:${primary ? PALETTE.SPARK_CORE : PALETTE.BONE_PALE}`,
        'font-family:Georgia,serif',
        'font-size:11px',
        'letter-spacing:1.2px',
        'cursor:pointer',
        'border-radius:2px'
      ].join(';');
      return b;
    };

    if (PLAYTEST_CONFIG.formspreeEndpoint) {
      const sendBtn = makeActionBtn('ENVIAR OPINIÓN', true);
      sendBtn.addEventListener('click', () => {
        const payload = buildPayload();
        persistLocal(payload);
        sendBtn.disabled = true;
        statusMsg.textContent = 'Enviando opinión...';
        void fetch(PLAYTEST_CONFIG.formspreeEndpoint, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })
          .then((res) => {
            statusMsg.textContent = res.ok
              ? 'Opinión enviada. Gracias por descender al valle.'
              : 'No se pudo enviar automáticamente; usa WhatsApp o Copiar Resumen.';
          })
          .catch(() => {
            statusMsg.textContent = 'Sin conexión; copia el resumen o compártelo por WhatsApp.';
          })
          .finally(() => {
            sendBtn.disabled = false;
          });
      });
      actions.appendChild(sendBtn);
    }

    const waBtn = makeActionBtn('ENVIAR POR WHATSAPP', !PLAYTEST_CONFIG.formspreeEndpoint);
    waBtn.addEventListener('click', () => {
      const payload = buildPayload();
      persistLocal(payload);
      const text = encodeURIComponent(formatShareText(payload));
      const phone = PLAYTEST_CONFIG.whatsappPhone.replace(/\D/g, '');
      const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      statusMsg.textContent = 'Resumen guardado y listo en WhatsApp.';
    });
    actions.appendChild(waBtn);

    const copyBtn = makeActionBtn('COPIAR RESUMEN');
    copyBtn.addEventListener('click', () => {
      const payload = buildPayload();
      persistLocal(payload);
      const text = formatShareText(payload);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(text).then(() => {
          statusMsg.textContent = 'Resumen copiado al portapapeles.';
        });
      } else {
        textarea.value = text;
        textarea.select();
        document.execCommand('copy');
        statusMsg.textContent = 'Resumen copiado.';
      }
    });
    actions.appendChild(copyBtn);

    const closeBtn = makeActionBtn('SEGUIR EXPLORANDO');
    closeBtn.addEventListener('click', () => {
      this.close();
      onClose();
    });
    actions.appendChild(closeBtn);

    card.appendChild(header);
    card.appendChild(q1Label);
    card.appendChild(starsRow);
    card.appendChild(q2);
    card.appendChild(q3);
    card.appendChild(q4Label);
    card.appendChild(textarea);
    card.appendChild(statusMsg);
    card.appendChild(actions);

    root.appendChild(card);
    document.body.appendChild(root);
    this.rootEl = root;
  }

  public close(): void {
    if (this.rootEl) {
      this.rootEl.remove();
      this.rootEl = null;
    }
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
