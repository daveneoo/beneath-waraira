# QA_REPORT · BENEATH WARAIRA

## Fase 1 · Auditoría e interfaz (`feat/phase-1-audit-hud`)

### Verificado
- `npx.cmd tsc --noEmit`: **0 errores**.
- `npm.cmd test`: **4/4 suites, 24/24 tests pasando** (incluye `tests/phase1-hud-input.test.ts`: `SIN NOMBRE`, 12 caracteres y alternancia híbrida teclado/táctil).
- `npm.cmd run build` (`base: './'`): build web local limpio (sin publicar en GitHub Pages).
- Separación de `SALTAR` (inferior derecha) vs barra utilitaria `?`/`♪` (superior derecha).
- Cola FIFO de avisos, `Brasa Encendida` no bloqueante arriba y muerte centrada ocultando interacciones y overlay táctil.

### Pendiente (validación visual manual / multi-resolución)
- Capturas antes/después en las 6 resoluciones objetivo (`1366×768`, `1440×900`, `1920×1080`, `2560×1440`, `844×390`, `390×844`) y verificación táctil real en equipo híbrido/iPhone antes de publicar.

## Fase 2 · Movimiento y cámara
### Verificado
- `npx.cmd tsc --noEmit`, `npm.cmd test` y `npm.cmd run build` locales en verde tras centralizar `physicsConstants.ts` (`100/120/150/200/160 ms`, `45/85 ms`), asistencia de escaleras (`±10 px`) y cámara con zona muerta, anticipación `12%`, previsión de caída y *reduced-motion*.
### Pendiente
- Ajuste fino en partida real de la primera escalera en ambos sentidos y reingreso.

## Fase 3 y Fase 4 · Combate, reaparición y Estación 04
### Verificado
- `tsc = 0`, `vitest` y `vite build` locales en verde tras bonificación post-parry de *Cabilla*, santuario de barril (`44 px`), protección anti-daño fuera de cámara, explicación de *Marca de Ceniza* y 3er secreto opcional en `S03`.
### Pendiente
- Puzzle ambiental de interruptores en Sala de Control (se integra con Fase 5 · La luz tiene un precio).

## Fase 5 y Fase 6 · Luz y Cinemática Final
### Verificado
- `tsc = 0`, `vitest` (24/24) y `vite build` limpios con puzzle de 3 interruptores con pista de lámpara en S05, salida a superficie en S07 y cinemática de 35 s (`SurfaceEndingScene`, 10 planos independientes, accesible en `/?ending=1`).
- Publicado en `main` y `gh-pages` (`https://daveneoo.github.io/beneath-waraira/`) con aprobación de Dave.
### Pendiente (Fase 7 · Pulido y aceptación)
- Captura comparativa del segundo 15 vs referencia y prueba completa de 15–20 min en los 6 tamaños de pantalla.

## Fase 7 · Pulido y aceptación (Cierre)
### Verificado
- `tsc = 0`, `vitest` (`24/24`), `vite build` (`base: './'`) y despliegue live `200 OK` en `https://daveneoo.github.io/beneath-waraira/`.
- Panel `?debug=1` apagado por defecto con salto por sala/jefe/final, FPS/ms y hitboxes.
- Rutas verificadas: `/` (juego completo), `/?boss=1` (El Silbón), `/?ending=1` (cinemática 35 s), `/?debug=1` (depuración), `/?survey=1` (encuesta).
### Pendiente manual
- Playtest completo de 15–20 min y capturas en los 6 viewports desde dispositivo real.
