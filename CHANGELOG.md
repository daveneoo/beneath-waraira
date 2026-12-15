# CHANGELOG · BENEATH WARAIRA

## Fase 1 · Auditoría e interfaz (en rama `feat/phase-1-audit-hud`)
- **HUD priorizado (`src/rendering/HudRenderer.ts`):** Separados `[NOMBRE]` y equipo del HUD activo de combate (ahora prioriza Vida, Resistencia, Lámpara separada, cargas del Termo y `BRASAS`).
- **Pausa e inspección (`src/ui/PauseOverlay.ts` + `src/scenes/GameScene.ts`):** `[NOMBRE]` (`SIN NOMBRE`..12 caracteres), arma equipada y descripción del *Termo de Brasa* movidos a pausa (`Esc`), inicio y descanso.
- **Cola de avisos y muerte (`src/rendering/HudRenderer.ts`, `src/scenes/GameScene.ts`):** Cola FIFO con deduplicación; `Brasa Encendida` y `sector` en franja superior sin tapar combate; muerte centrada que limpia avisos/interacciones y oculta overlay táctil; `wordWrap` en títulos y subtítulos.
- **Separación de `SALTAR` (`src/scenes/NameEngravingScene.ts`):** Movido a esquina inferior derecha (cero solapamiento con `?` y `♪`).
- **Alternancia híbrida de entrada (`src/input/UnifiedInputManager.ts`):** Cambia automáticamente entre teclado y táctil según la última entrada (`pointerType === 'touch'` vs `keydown`) sin mostrar botones táctiles fuera de juego.
- **Tests (`tests/phase1-hud-input.test.ts`):** Validación automatizada de `SIN NOMBRE`/12 chars y alternancia híbrida.

## Fase 2 · Movimiento y cámara
- **Constantes centralizadas (`src/config/physicsConstants.ts`, `BALANCE.md`):** Coyote `100 ms`, buffer salto/ataque `120 ms`, esquive `150 ms`, i-frames `200 ms` (`12f`), parry `160 ms` (`10f`), hitstop ligero/pesado `45/85 ms` (`3f/5f`), centrado asistido en escalera `±10 px` (sin atraer al pasar).
- **Cámara suave y aterrizaje (`src/scenes/GameScene.ts`):** Zona muerta `14×10 px`, anticipación horizontal suavizada al `12%`, previsión de caídas (`+28 px`), encuadre de arena de jefe, soporte `prefers-reduced-motion` (`0.25×`) y polvo sutil al aterrizar.

## Fase 3 · Combate y reaparición + Fase 4 · Estación 04 interconectada
- **Combate (`src/systems/CombatSystem.ts`, `src/entities/EnemyActors.ts`, `src/scenes/GameScene.ts`, `GAME_DESIGN.md`):** Bonificación `+20%` tras *parry* en *Cabilla Forjada*, siluetas diferenciadas (*Olvidado*, *Arrastrado* `0.72×`, *Vigía* `1.08×`), protección de santuario (`44 px`) en barriles encendidos, bloqueo de daño fuera de cámara (`+24 px`) y explicación diegética de *Marca de Ceniza* en primera reaparición (`2.4 s`).
- **Nivel interconectado (`src/data/levels/level-00-bovedas.json`, `LEVEL_DESIGN.md`):** Añadido **Secreto #3** opcional en pasarelas superiores (`secret_s03_upper_catwalk`) completando 3 secretos opcionales y atajo permanente `shortcut_sluice_b2`.

## Fase 5 · La luz tiene un precio + Fase 6 · Cinemática final (35 s)
- **Puzzle ambiental con lámpara (`src/scenes/GameScene.ts`):** 3 interruptores en Sala de Control S05 (`I`, `II`, `III`) cuya secuencia (`II → I → III`) solo se revela con la lámpara encendida; al resolverlo restaura energía y desbloquea el atajo permanente.
- **Cinemática de 35 s (`src/scenes/SurfaceEndingScene.ts`, `BootScene.ts`, `main.ts`):** 10 planos pixel-art independientes (`480×270`, nearest-neighbor, 16:9) fieles a «Lantern Above Ashen Caracas» (cielo naranja, nubes, Waraira + Hotel Humboldt, Torres Parque Central, humo, escaleras rotas, protagonista con bufanda roja y lámpara, ceniza/brasas), guion cronometrado exacto (0–35 s), botón `SALTAR`, acceso tras vencer al jefe en S07 y atajo directo `/?ending=1`.

## Fase 7 · Pulido y aceptación
- **Atmósfera (`src/scenes/GameScene.ts`):** Fluorescentes apagados/tenues en bóvedas subterráneas manteniendo alta legibilidad móvil.
- **Depuración apagada por defecto (`src/ui/DebugOverlay.ts`):** Panel `?debug=1` con salto directo a salas `S01–S07` y `FIN`, telemetría FPS/ms/estado/velocidad/lámpara/jefe y *wireframe* de hitboxes.
- **Cierre y publicación:** Compilación limpia (`base: './'`), 24/24 tests en verde, merge en `main` y despliegue final en GitHub Pages (`https://daveneoo.github.io/beneath-waraira/`).
