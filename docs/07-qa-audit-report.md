# Ceniza en el Valle — Reporte de Auditoría QA y Verificación Cruzada (Hito 1)

> **Documento:** `docs/07-qa-audit-report.md`  
> **Rol:** QA Auditor & Verifier — Hito 1 (Preproducción Ejecutable)  
> **Alcance auditado:** Documentos `01-architecture-and-stack.md` a `06-audio-atmosphere-design.md`  
> **Veredicto Final:** **`APROBADO` — LISTO PARA PRESENTACIÓN AL USUARIO Y ARRANQUE DE HITO 2 (GREYBOX)**  
> **Revisión:** v2.0 (Re-verificación completa tras correcciones de los 6 autores)

---

## 1. Resumen Ejecutivo y Veredicto

Tras la auditoría inicial (v1.0) y la re-verificación íntegra de cada archivo editado por los 6 especialistas (`01` a `06`), el paquete completo de preproducción del **Hito 1 — *Ceniza en el Valle*** queda oficialmente **`APROBADO`**.

- **4 Reglas Inquebrantables (Hard Constraints):** **100% cumplidas** en los 6 documentos (0 violaciones de marcas reales/política, tono *Dark Souls III* sin clichés arcade, identidad diegética `[NOMBRE]` consistente de extremo a extremo y ergonomía mobile-first validada para pantallas de 6" horizontales).
- **Consistencia Cruzada Técnica y Mecánica:** Los **2 hallazgos críticos**, **4 desalineaciones bloqueantes** y **4 notas menores** detectados en v1.0 fueron corregidos y verificados línea por línea. Los contratos JSON, físicas 2D, iluminación de lámpara, FSM, inventario de 15 objetos, HUD pixel-perfect y audio están unificados y sin bloqueos para iniciar el **Hito 2 (Prototipo Greybox Jugable)**.

---

## 2. Matriz Final de Cumplimiento — 4 Reglas Inquebrantables

| Regla Inquebrantable | `01` Arch | `02` Lore | `03` Arte | `04` Combate | `05` Nivel 0 | `06` Audio | Veredicto |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. ADN 100% Caraqueño SIN Marcas ni Política** | PASA | PASA | PASA* | PASA | PASA | PASA | **APROBADO (0 violaciones)** |
| **2. Tono *Dark Souls III* (Cero Cliché Arcade)** | PASA | PASA | PASA | PASA | PASA | PASA | **APROBADO (0 violaciones)** |
| **3. Protagonista Sin Nombre (`[NOMBRE]` Diegético)** | PASA | PASA | PASA | PASA | PASA | PASA | **APROBADO (1–12 chars, HUD sin overlap, UI unificada)** |
| **4. Ergonomía Mobile-First Real (6" Horizontal)** | PASA | PASA | PASA | PASA | PASA | PASA | **APROBADO (≤4 inputs, 480×270..600×270, 3–5 min)** |

*\*Verificación Regla 1 (`03`): Las únicas menciones a nombres reales (`"METRO DE CARACAS"`, `"EL VALLE"`, etc.) aparecen estrictamente en la Sección 6 como lista de elementos PROHIBIDOS a eliminar/reemplazar de la imagen de Referencia 1. Toda señalética, toponimia, objeto y paisaje sonoro en producción es 100% ficcionalizado e industrial.*

---

## 3. Verificación Cruzada de Contratos Clave para Hito 2

| Contrato Técnico / de Diseño | Valor Canónico Unificado | Documentos Verificados | Estado |
| :--- | :--- | :--- | :---: |
| **Resolución y Viewport Móvil** | Base `480×270 px` (`16:9`, tiles `16×16`), altura fija `270 px`, expansión horizontal hasta `600×270` (`20:9`), *safe areas* y `roundPixels` | `01`, `03`, `04`, `05` | **VERIFICADO** |
| **Físicas de Movimiento y Salto (60 Hz)** | Carrera `96 px/s` (`6.0 t/s`), `jumpVelPx = -260`, `g_up = 680`, `g_fall = 940` → `h_max = 49.7 px` (`3.11 t`), `dx ≈ 68–80 px`, roll `54 px`, escalera `56/72 px/s`, charco `0.90×` | `01`, `04`, `05` | **VERIFICADO** |
| **HUD y Placa `[NOMBRE]`** | Bloque `106×32 px`, `[NOMBRE]` `1–12` chars (fallback `SIN NOMBRE`) en `(18, 19)` (`X: 18..82`), Lámpara `(84, 0)` y Termo `(84, 24)` sin solapamiento; opacidad táctil `30% reposo / 70% pulsado` | `01`, `02`, `03`, `04`, `05` | **VERIFICADO** |
| **Lámpara ON/OFF (Sin farmeo de aceite)** | **ON:** halo `96 px` + cono frontal cuantizado `152 px / 65°` (secretos `112 px`, tablones `128 px`, trampas `136 px`, babas `144 px`); **OFF:** halo `34 px`. *Frasco de Aceite Espeso* = buff de fuego para arma (coherente sin combustible) | `02`, `03`, `04`, `05` | **VERIFICADO** |
| **Mini-Jefe Nivel 0** | **El Maquinista del Andén Sumergido** (`96×96 px`), impermeable roto, casco sin visor, llave de compuerta encadenada + farol ferroviario roto de llama ámbar, Fase 2 al **`50% HP`** | `02`, `03`, `05`, `06` | **VERIFICADO** |
| **Catálogo de 15 Objetos (Nivel 0)** | 15/15 objetos ubicados y sincronizados 1:1 en `S01` (`Nivel -03`) a `S07` con IDs canónicos de `02` (`item_*`, `weapon_*`, `key_*`, `relic_*`, `lore_*`, `consumable_*`) y array `itemIds` en pickups dobles | `01`, `02`, `05` | **VERIFICADO** |
| **FSM del Jugador y Enemigos** | Jugador incluye `WakingUp`, `Idle`, `Run`, `Crouch`, `Jump`, `Fall`, `JumpAttack`, `Climb`, `LightAttack`, `HeavyCharge`, `HeavyAttack`, `DodgeRoll`, `Parry`, `Riposte`, `LampToggle`, `Heal` (`900 ms`, cancel `700 ms`), `Hurt`, `Death`, `RestAtBarrel`; parry stagger `96f` (`1.6 s`), parry hitstop `10f` (`167 ms`) | `01`, `03`, `04`, `05` | **VERIFICADO** |
| **Datos JSON y Presupuesto Audio/Render** | Archivo `level-00-bovedas.json` (`levelId: "level_00_bovedas"`), salas `S01..S07`, `barrel_l0_01..02`, `audioZone` (`awakening`/`platform`/`canal`/`sluice`/`boss_arena`), `ProceduralAudioSynth.ts`, `≤ 16` voces (`≤ 12` ahorro térmico), parry ducking `150–167 ms` | `01`, `05`, `06` | **VERIFICADO** |

---

## 4. Registro de Hallazgos Resueltos (v1.0 → v2.0)

| ID | Severidad | Resumen del Hallazgo Detectado en v1.0 | Resolución Aplicada y Verificada en v2.0 | Estado |
| :--- | :---: | :--- | :--- | :---: |
| **`CRIT-01`** | **CRÍTICO** | Físicas incompatibles entre `04` (`96 px/s`, salto `2.54 t`) y `05` (`120 px/s`, salto `3.2 t`, escalones `3–4 t` en S04 y S05-S2). | `04` calibró `jumpVelPx = -260` (`h_max = 49.7 px / 3.11 t`, charco `0.90×`); `05` alineó todas sus métricas a `96 px/s`, ajustó S04 (`Y=47→45→43`) y S05-S2 (`Y=26→24→22→20→19`, saltos `2 t`) y recalculó runback a `28–32 s` (loop `3:50–4:40 min`). | **RESUELTO** |
| **`CRIT-02`** | **CRÍTICO** | Overlap físico en HUD de `03` (`[NOMBRE]` `X: 18..82` invadía Lámpara/Termo en `X=74`) y límite de chars divergente (`16` / `14` / `12`). | Límite `[NOMBRE]` unificado a `1–12` chars en `01`, `02` y `03`; `03` movió Lámpara/Termo a `dx = 84` (`106×32 px`) dejando `2 px` limpios tras `X=82`. | **RESUELTO** |
| **`ALIN-01`** | **ALINEACIÓN** | Geometría de Lámpara divergente (`03`/`05`: circular `108 px` / OFF `26 px` vs. `04`: halo `96 px` + cono `152 px / 65°` / OFF `34 px`). | `03` y `05` adoptaron el estándar de `04` (ON: halo `96 px` + cono frontal cuantizado `152 px / 65°`, secretos `112 px`; OFF: halo `34 px`). | **RESUELTO** |
| **`ALIN-02`** | **ALINEACIÓN** | Objetos clave faltantes en `05` (*Termo de Brasa*, *Tubería Pesada*, *Pétalo de Orquídea*), *Ficha Metálica* mal categorizada, S01 en `Nivel -02` (`02`) vs `-03` (`05`) y ubicaciones dispares. | `05` incorporó todos los pickups faltantes y corrigió *Ficha Metálica* a Reliquia; `02` sincronizó S01 a `Nivel -03` y las ubicaciones de los 15 objetos con el plano de `05`. | **RESUELTO** |
| **`ALIN-03`** | **ALINEACIÓN** | Mini-Jefe llamado *Guardián de la Compuerta* en `03`/`06`, escudo-válvula en `03` en vez de farol roto, Fase 2 al `55%` en `02` vs `50%` en `05`/`06`. | Unificado en `02`, `03`, `05` y `06` como **El Maquinista del Andén Sumergido** (llave + farol ferroviario roto, Fase 2 al `50% HP`). | **RESUELTO** |
| **`ALIN-04`** | **ALINEACIÓN** | IDs incompatibles en JSON (`levelId`, `roomId`, `itemId`, `audioZone`), estados faltantes en FSM de `01` (`WakingUp`, `Crouch`, `JumpAttack`, `Riposte`), `touchControlOpacity: 0.65` y cap de voces `12` vs `16`. | `01` completó la FSM, ajustó opacidad `0.30`, stagger `96f`, voces `≤16` (`≤12` ahorro) y `ProceduralAudioSynth.ts`; `01` y `05` unificaron `level-00-bovedas.json`, `level_00_bovedas`, `S01..S07`, `itemIds` de `02` y `audioZone` de `06`. | **RESUELTO** |
| **`MEN-01`** | **MENOR** | Cadenas UI de muerte/barril/marca en `04` distintas a `02`. | `04` alineado 100% con los textos canónicos de `02` (`LA CENIZA RECLAMA A [NOMBRE]`, `BRASA ENCENDIDA`, `MEMORIA RECUPERADA`). | **RESUELTO** |
| **`MEN-02`** | **MENOR** | Faltaba indicar cómo activar consumibles secundarios sin sumar botones táctiles. | `04` Secc. 1.4 añade uso desde menú rápido de inventario/pausa preservando `≤ 4` inputs en combate. | **RESUELTO** |
| **`MEN-03`** | **MENOR** | Duración `Heal` (`700 ms` en `03` vs `900 ms` en `04`/`06`) y opacidad táctil (`25%/55%` vs `30%/70%`). | `03` alineado a `Heal 900 ms` (9f @ 10 FPS, cancel `700 ms`) y opacidad `30% reposo / 70% pulsado`. | **RESUELTO** |
| **`MEN-04`** | **MENOR** | Ducking de parry en `06` (`80–120 ms`) desfasado respecto al hitstop de `10f` (`167 ms`) de `04`. | `06` sincronizado a `150–167 ms` (`10 frames` de hitstop) en buses, catálogo SFX y síntesis procedural. | **RESUELTO** |

---

## 5. Conclusión de Puerta de Salida (Hito 1 → Hito 2)

**Veredicto:** **`APROBADO`**  
No quedan violaciones a las 4 Reglas Inquebrantables ni contradicciones técnicas o mecánicas bloqueantes. Los 6 documentos de preproducción (`docs/01` a `docs/06`) forman una especificación coherente y ejecutable para presentar al usuario y, tras su visto bueno, construir sin fricción el **Hito 2 (Prototipo Greybox Jugable del Nivel 0)**.

---

## Auditoría Hito 2 (Código Jugable)

> **Fase:** Fase 2D — Auditoría de Código, Reglas Inquebrantables, Runtime y Build (`TypeScript + Phaser 3 + Vite + Vitest`)  
> **Veredicto Hito 2:** **`APROBADO` — LISTO PARA VISTA PREVIA EN NAVEGADOR**  
> **Fecha de verificación:** 2026-12-13

### 1. Verificación Técnica Automatizada (Windows)

| Comando | Resultado | Detalle |
| :--- | :---: | :--- |
| `npx.cmd tsc --noEmit` | **PASA (`0`)** | 0 errores en modo estricto (`tsconfig.json`) |
| `npm.cmd test` | **PASA (`0`)** | **3/3 suites, 22/22 tests pasando** (`persistence-and-core` 7/7, `combat-and-fsm` 8/8, `audio-manager` 7/7) |
| `npm.cmd run build` | **PASA (`0`)** | Bundle Vite limpio (`dist/assets/index-*.js` 80.31 kB gzip + `phaser` 339.84 kB gzip en 4.73 s) |

### 2. Auditoría de las 4 Reglas Inquebrantables en `src/` e `index.html`

1. **ADN 100% Caraqueño SIN Marcas ni Política — `APROBADO` (0 violaciones):**
   - Barrido automatizado sobre todo `src/` (`src/data/*.json`, `src/rendering/*`, `src/scenes/*`) e `index.html`: **0** marcas comerciales reales, **0** nombres oficiales de estaciones/instituciones reales, **0** consignas o política en cualquier texto, prop o dato visible al jugador.
   - Toda la señalética renderizada por `PixelTextureFactory.ts` y `level-00-bovedas.json` usa exclusivamente códigos industriales ficcionalizados (`ESTACION 04 - SUR`, `COMPUERTA B-2`, `NIVEL -02`, `ACCESO RESTRINGIDO`, vagón `U-042`).
2. **Tono *Dark Souls III* (Cero Cliché Arcade) — `APROBADO`:**
   - Paleta estricta en `Palette.ts` (7 familias desaturadas HEX, cero neón, fuego/lámpara como único foco cálido).
   - Regla de silencio musical 85/15 verificada en `src/data/audio-zones.json` y `AudioManager.ts`: `musicAllowed: false` en exploración (`awakening`, `platform`, `canal`, `sluice`) y `musicAllowed: true` exclusivamente en `boss_arena`.
   - Textos en `src/data/lore.json` y `src/data/items.json` en español neutro solemne sin humor ni jerga caricaturesca.
3. **Protagonista Sin Nombre (`[NOMBRE]` Diegético) — `APROBADO`:**
   - Flujo íntegro verificado: `NameEngravingScene.ts` (grabado con `engraving_scratch` por carácter, `1–12` chars, fallback `SIN NOMBRE`, teclado del juego deshabilitado durante la escritura) → `SaveManager.ts` (sanitización, persistencia atómica con checksum/respaldo `.bak` y opción `Continuar — [NOMBRE]`) → `HudRenderer.ts` (`106×32 px` sin solapamiento) → banners diegéticos de Barril de Brasa, Marca de Ceniza y Muerte.
4. **Ergonomía Mobile-First Real (6" Horizontal) — `APROBADO`:**
   - `TouchOverlayController.ts` y `UnifiedInputManager.ts` imponen el tope estricto de `≤ 4` inputs simultáneos, respetan `env(safe-area-inset-*)`, aplican opacidad `30% reposo / 70% pulsado`, soportan eventos Touch y Mouse/Pointer, permanecen ocultos (`setVisible(false)`) en `NameEngravingScene` y activos en `GameScene`, junto con mapeo completo de teclado y gamepad.
   - Verificado Z-order (`RENDER_DEPTHS` en `Palette.ts`), limpieza de listeners DOM/Phaser en `SHUTDOWN`/`DESTROY`, `WaterCrossSectionRenderer` (fauna visible bajo velo translúcido y saltando a primer plano en `Lunge`) y `LightingOverlay` (lámpara ON `96 px` halo + cono `152 px / 65°`, OFF `34 px` halo seguro).

### 3. Bugs de Runtime/UI Detectados y Resueltos en Fase 2D (3/3)

| ID | Severidad | Hallazgo Detectado | Resolución Verificada | Estado |
| :--- | :---: | :--- | :--- | :---: |
| **`RT-01`** | **CRÍTICO** | Softlock al llegar a `topY`/`bottomY` de cualquier escalera: `findOverlappingLadder` seguía devolviendo `true` y `PlayerFSM` quedaba bloqueado en `Climb` sin poder caminar a los lados. | `PlayerFSM.ts` añade `exitClimb(ctx)` y salida `Climb → Run` cuando `isGrounded && moveX !== 0` (+ test unitario `8/8` en `combat-and-fsm.test.ts`); `GameScene.ts` invoca `exitClimb(stepCtx)` al alcanzar extremos de escalera. | **RESUELTO** |
| **`RT-02`** | **ALTO** | En `GameScene.respawnStandardWorldEntities()`, los actores reanimados reseteaban su `swingId` a `0` sin limpiar `CombatSystem.enemySwingHitPlayer`, ignorando el primer ataque tras descansar/morir. | `GameScene.ts` invoca `this.combat.clearSwingCache()` dentro de `respawnStandardWorldEntities()`. | **RESUELTO** |
| **`RT-03`** | **MEDIO** | `HudRenderer.ts` ubicaba `embersText` (`BRASAS 0`) arriba-derecha debajo de los botones DOM `#ceniza-utility-bar` (`?` y `♪`). | `HudRenderer.ts` reubicó `embersText` a `(originX, 44)` con `origin(0, 0)` bajo el bloque HUD `106×32 px` (tanto en creación como en `resize()`), sin solapamiento en `16:9` a `20:9`. | **RESUELTO** |

**Conclusión Hito 2:** **`APROBADO`** — Prototipo estable, fiel a las 4 Reglas Inquebrantables, compilando y pasando el 100% de pruebas, listo para vista previa en el explorador interno.
