# 04 — Especificación de Combate y Controles Móviles (*Ceniza en el Valle*)

> **Versión:** 1.1 (Hito 1 — Preproducción, alineado con Auditoría QA)  
> **Rol:** Combat & Mobile Controls Engineer  
> **Pilar central:** Combate deliberado, tenso y legible al estilo *Dark Souls III*, diseñado de forma nativa para **dos pulgares en pantalla táctil horizontal (~6 pulgadas, iOS/Android)** a **60 FPS fijos** (`480×270 px` resolución interna, tiles de `16×16 px`).

---

## Principios Inquebrantables de Combate y Ergonomía

1. **Cero concesiones arcade:** Cada ataque, esquive, parry y sorbo del Termo de Brasa tiene *startup*, compromiso y costo real. No existen combos aéreos infinitos ni cancelaciones instantáneas estilo *hack-and-slash*.
2. **Legibilidad antes que velocidad bruta:** En una pantalla de 6 pulgadas, la dificultad proviene del posicionamiento, la gestión de estamina, el uso táctico de la luz y la lectura clara de *telegraphs* visuales y sonoros — nunca de animaciones indescifrables ni controles congestionados.
3. **Diseño Two-Thumb Native (≤ 4 inputs simultáneos):** El esquema entero funciona con los dos pulgares descansando en los arcos inferiores de la pantalla, respetando *notches*, islas dinámicas y barras de gestos del sistema operativo. Ninguna acción del juego exige garra (*claw grip*) ni más de 2 dedos físicos (máximo 2–3 entradas lógicas activas a la vez, siempre por debajo del límite estricto de 4 inputs simultáneos).
4. **Justicia táctil calibrada:** Las ventanas de *coyote time*, *input buffering*, *i-frames* y *parry* incorporan un margen técnico específico (+25 a +50 ms sobre consola) para absorber la latencia de muestreo táctil y la ausencia de botones físicos, conservando intacto el castigo ante malas decisiones.

---

## 1. Diseño Ergonómico de Controles Táctiles (Landscape 6")

### 1.1 Referencia Física, Safe Areas y Dimensiones Mínimas

El layout está calibrado para teléfonos modernos en orientación horizontal (**landscape**), cubriendo desde **16:9** (6.0") hasta **20:9 / 21:9** (6.1"–6.7"), con densidad lógica aproximada de `360–412 dp` de alto por `780–915 dp` de ancho (`1 dp ≈ 0.158 mm`).

| Parámetro Ergonómico | Especificación Mínima | Valor Objetivo Recomendado | Justificación |
| :--- | :--- | :--- | :--- |
| **Margen lateral seguro (*Safe Area X*)** | `max(24 dp, safe-area-inset-left/right)` | `28–36 dp` (~4.5–5.7 mm) | Evita *notch*, cámara frontal, bordes curvos y toques fantasmas de la palma. |
| **Margen inferior seguro (*Safe Area Y*)** | `max(18 dp, safe-area-inset-bottom)` | `22–28 dp` (~3.5–4.4 mm) | Evita activar accidentalmente la barra de inicio (iOS Home Indicator / Android Gesture Bar). |
| **Tamaño visual de botón primario** | `52 × 52 dp` (~8.2 mm) | **`60–68 dp`** (~9.5–10.7 mm) | Supera los estándares mínimos táctiles (48 dp) para uso en combate bajo estrés. |
| **Padding invisible de colisión (*Hitbox Slop*)** | `+6 dp` por lado | **`+8 dp`** por lado (sin solapar vecinos) | Absorbe imprecisiones de la yema del pulgar al presionar rápido. |
| **Separación física entre centros/bordes** | `≥ 12 dp` borde a borde | **`14–18 dp`** (~2.2–2.8 mm) | Evita pulsar Esquivar en lugar de Atacar o beber el Termo al apagar la lámpara. |
| **Opacidad en reposo / activo** | `28%` / `65%` | `30%` reposo · `70%` pulsado | Mantiene visibilidad máxima de plataformas y sombras en los bordes inferiores. |
| **Zona prohibida del HUD superior** | `Y: 0%–22%` | HUD de vida/estamina/placa `[NOMBRE]` en `X: 3%–34%, Y: 4%–18%` | Ningún botón táctil invade la zona visual de lectura superior ni el centro (`X: 30%–65%`). |

### 1.2 Mapa Espacial Exacto (Porcentajes de Pantalla — Landscape 20:9 / 16:9)

Las coordenadas se anclan a los bordes seguros (`Safe Area`), de modo que en pantallas más anchas (20:9) el HUD táctil permanece dentro del arco natural de ambos pulgares y nunca se "estira" hacia el centro.

```text
+----------------------------------------------------------------------------------+
| [SAFE] [PLACA: NOMBRE] [HP ====] [ST ===]  [ARMA][LÁMPARA]               [PAUSA] | Y: 0% - 18%
|        (HUD Diegético Superior Izquierdo)                                        |
|                                                                                  |
|                                                                                  |
|                          ÁREA DE VISIÓN LIMPIA (100% LIBRE)                      | Y: 18% - 48%
|                     (Silueta del protagonista, enemigos, agua)                   |
|                                                                                  |
|                                                                     ( 3 )        | Y: 48% - 66%
|                                                                  LÁMPARA /       |
|         [   ▲   ]                                                 TERMO          |
|                                                                                  |
|      [ ◄ ]  •  [ ► ]                                         ( 2 )               | Y: 62% - 80%
|                                                           ESQUIVAR /             |
|         [   ▼   ]                                           PARRY      ( 1 )     |
|     (D-Pad Adaptativo)                                                ATACAR     | Y: 72% - 92%
|                                                        [ ▲ SALTO ]               |
| [SAFE AREA INFERIOR - SIN CONTROLES PARA EVITAR GESTOS DEL OS]                   | Y: 92% - 100%
+----------------------------------------------------------------------------------+
  X: 0%-4%  X: 5%-27%          X: 28%-64% (LIBRE)        X: 65%-74%  X: 75%-96%
```

#### Tabla de Coordenadas y Tamaños Exactos (Preset A — Estándar Recomendado)

| Control | Pulgar | Centro Anclado (% Pantalla) | Tamaño Visual (`dp` / `mm`) | Área Táctil Efectiva (`dp`) | Función Principal / Secundaria |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **D-Pad Adaptativo** | Izquierdo | `X: 15%`, `Y: 75%` | `136 × 136 dp` (~21.5 mm) | Zona flotante `X: 3%–32%`, `Y: 48%–94%` | `◄ / ►` Mover · `▲` Escaleras / Interactuar · `▼` Agacharse / Bajar escalera |
| **1. Atacar** | Derecho | `X: 90%`, `Y: 79%` | `68 × 68 dp` (~10.7 mm) | `84 × 84 dp` | **Tap** = Golpe Ligero · **Hold** = Golpe Pesado/Cargado |
| **2. Esquivar / Parry** | Derecho | `X: 79%`, `Y: 67%` | `60 × 60 dp` (~9.5 mm) | `76 × 76 dp` | **Tap + Dir** = Esquive (i-frames) · **Tap Neutro** = Parry |
| **3. Lámpara / Curación** | Derecho | `X: 89%`, `Y: 56%` | `54 × 54 dp` (~8.5 mm) | `70 × 70 dp` | **Tap** = Lámpara ON/OFF · **Hold / Swipe ▲** = Beber Termo de Brasa |
| **Salto (Travesía)** | Derecho (base interna) | `X: 71%`, `Y: 83%` | `52 × 52 dp` (~8.2 mm) | `68 × 68 dp` | **Tap/Hold** = Salto variable · `▼ + Salto` = Atravesar plataforma *one-way* |
| **Pausa / Menú** | Índice / Pulgar | `X: 95%`, `Y: 9%` | `36 × 36 dp` (~5.7 mm) | `48 × 48 dp` | Pausa, inventario de lore y ajustes táctiles (fuera del combate) |

> **Nota de jerarquía visual:** Los **3 botones principales del pulgar derecho** (`Atacar`, `Esquivar/Parry`, `Lámpara/Curación`) forman un arco ergonómico natural desde la articulación del pulgar derecho, con `Atacar` como botón ancla más grande (`68 dp`). El botón auxiliar de `Salto` se sitúa en la base interna del arco (`71%, 83%`) con una opacidad visual más discreta (`26%` en reposo) para que el jugador perciba visualmente un esquema ultra limpio de **D-Pad + 3 botones de combate**, sin congestionar la vista.

---

### 1.3 Resolución Ergonómica: Pulgar Izquierdo, Salto e Interacción (Límite ≤ 4 Inputs Simultáneos)

Uno de los problemas clásicos de los Soulsvania en móvil es resolver **movimiento + escaleras + salto + interacción** sin crear una matriz de 7 botones ni forzar gestos imprecisos sobre abismos (como los andamios podridos de *El Canal Hondo* sobre fauna fluvial).

#### Comportamiento del Pulgar Izquierdo (D-Pad Táctil Adaptativo)
- **Anclaje suave (*Soft-Floating Pivot*):** Al apoyar el pulgar dentro de la zona izquierda (`X: 3%–32%, Y: 48%–94%`), el centro del D-Pad se recentra suavemente (hasta `±24 dp` respecto a su posición base) bajo la yema del dedo, evitando que el jugador "se salga" del pad durante un combate tenso. Al levantar el pulgar, vuelve a su ancla visual.
- **Zona muerta y sectores angulares calibrados para 2D side-scroller:**
  - **Deadzone central:** Radio `14 dp` (permite soltar a estado **neutro** con rapidez para ejecutar **Parry**).
  - **Eje Horizontal (`◄` / `►`) prioritario:** Sectores de `±50°` alrededor de izquierda y derecha (`100°` de arco total por dirección horizontal). Esto evita agacharse o aferrarse a escaleras por error al correr.
  - **Eje Vertical (`▲` / `▼`) filtrado:** Sectores de `±40°` arriba y abajo, con umbral de activación de `24 dp` de desplazamiento:
    - **`▲` (Arriba):** Agarrar/subir escaleras metálicas; si no hay escalera y existe un objeto interactuable en rango (Barril de Brasa, palanca de atajo, objeto de lore, puerta), ejecuta **Interactuar**.
    - **`▼` (Abajo):** Bajar escaleras; en suelo firme, **Agacharse** (perfil reducido + paso sigiloso silencioso con Lámpara OFF).
- **Interacción Contextual Sin Botón Permanente:** Al acercarse a un Barril de Brasa, palanca o botín, emerge un **glifo diegético minimalista sobre el objeto** (`[▲]`). El jugador puede pulsar **`▲` en el D-Pad** o **tocar directamente el glifo en pantalla** (con el pulgar libre) para interactuar. Cero botones permanentes de "Usar" ensuciando el HUD.

#### Resolución del Salto (Por qué el Preset A es Estándar y Preset B es Alternativo)
- **Preset A (Predeterminado — Botón Dedicado de Salto en Base Interna):**
  - En *El Canal Hondo*, el jugador debe correr hacia adelante y saltar en el borde exacto de un tablón fracturado. Separar `Dirección (pulgar izq.)` de `Salto (pulgar der.)` garantiza precisión de frame sin jamás perder inercia horizontal.
  - **Por qué NO rompe el límite de ≤ 4 inputs simultáneos:** En *Ceniza en el Valle* solo existen **2 dedos físicos** sobre la pantalla. Incluso considerando comandos compuestos (`Dirección + Salto` en travesía, `Dirección + Esquive` en evasión, o `Abajo + Salto` para bajar una plataforma *one-way*), el motor recibe como máximo **2 a 3 inputs lógicos simultáneos** — nunca más de 4, y **nunca** exige mantener 3 botones a la vez.
  - **Bajar plataformas *one-way*:** Mantener `▼` en D-Pad + tocar `Salto` (o doble toque rápido en `▼` dentro de `220 ms` sobre plataforma permeable).
- **Preset B (Opcional en Ajustes — "3 Botones Derechos Puros + Salto Táctil Izquierdo"):**
  - Oculta el botón dedicado de `Salto` dejando estrictamente **3 botones a la derecha** y **1 zona izquierda**.
  - En este modo, deslizar el pulgar izquierdo hacia el cuadrante superior diagonal (`35°–75°` o `105°–145°`) superando el anillo exterior (`r > 62 dp`) dispara **Salto** conservando velocidad horizontal; además, un toque rápido en la zona superior del D-Pad sin escalera activa salta en vertical.
  - *Recomendación de ingeniería:* Mantener **Preset A** por defecto en el vertical slice (Nivel 0) por su tasa de error casi nula en saltos sobre agua letal, exponiendo Preset B como toggle en el menú de controles.

---

### 1.4 Especificación Detallada de los 3 Botones del Pulgar Derecho

Cada botón del pulgar derecho encapsula dos acciones complementarias de forma inequívoca mediante diferenciación temporal (*Tap vs Hold*) o contextual (*Dirección vs Neutro*), con protección explícita contra activaciones accidentales.

#### Botón 1 — **ATACAR** (Golpe Ligero / Golpe Pesado Cargado)
| Gesto | Regla Exacta de Detección | Acción Resultante | Feedback Inmediato |
| :--- | :--- | :--- | :--- |
| **Toque rápido (*Tap*)** | Soltar antes de `220 ms` | **Golpe Ligero (`L1` / `L2`)** — se dispara al soltar **o** al detectar confirmación rápida; para minimizar latencia percibida, el *startup* del Golpe Ligero comienza en el frame de *TouchDown* (`0 ms`), y si el dedo sigue presionado al llegar a `140 ms` (6–8 frames, antes del frame activo de la mayoría de armas o transicionando a *wind-up* de carga), el estado se promueve limpiamente a **Carga de Golpe Pesado**. | Sonido seco de impulso + arco de golpe en el arma. |
| **Mantener (*Hold*)** | Mantener `≥ 220 ms` (carga completa a `480 ms`; liberación automática a `780 ms`) | **Golpe Pesado / Cargado** — al soltar entre `220–479 ms` ejecuta Pesado estándar; al soltar en `≥ 480 ms` ejecuta **Pesado Cargado Máximo** (+25% daño y +35% daño de postura). | Destello cálido sutil en la punta del arma a los `480 ms`, vibración háptica corta (`20 ms`) y sonido de tensión metálica. |
| **Contextual post-Parry** | Toque rápido estando a `≤ 36 px` frente a un enemigo en estado `Staggered/Parried` | **Riposte / Golpe Crítico** (prioridad absoluta sobre `L1`). | Hitstop de `12f`, acercamiento de cámara `1.06×` y daño `×2.5`. |

> **Truco anti-latencia clave para móvil:** Nunca esperar a *TouchUp* (`220 ms`) para iniciar un Golpe Ligero (eso se sentiría lento y roto). El personaje entra en los frames iniciales de preparación al **instante de tocar la pantalla** (`f0`); si el jugador suelta antes de `140 ms`, completa el Golpe Ligero sin un solo milisegundo de retraso; si mantiene pulsado más allá de `140 ms`, el *wind-up* continúa hacia atrás convirtiéndose sin costuras en la postura de **Golpe Pesado** (cuyo *startup* es de por sí más largo).

#### Botón 2 — **ESQUIVAR / PARRY** (Esquive Direccional / Parry Neutro)
| Gesto | Regla Exacta de Detección | Acción Resultante | Feedback Inmediato |
| :--- | :--- | :--- | :--- |
| **Toque con Dirección** | Al pulsar Botón 2, el eje horizontal del D-Pad está activo (`|axisX| > 0.25`) | **Esquive (*Dodge Roll*)** en la dirección del D-Pad con `14f` de *i-frames*. | Estela tenue de ceniza, sonido de tela/paso seco, consumo inmediato de `22 ST`. |
| **Toque Estático (Neutro)** | Al pulsar Botón 2, el D-Pad está en neutro (`|axisX| ≤ 0.25`) | **Parry** — postura defensiva corta con el arma en guardia frontal. | Si acierta: **destello blanco-ámbar**, resonancia metálica aguda, **hitstop `10f`** y enemigo desequilibrado (`Staggered`). |

**Reglas de Desambiguación Táctil (Crucial para evitar frustración en pantalla táctil):**
1. **Ventana de gracia para soltar a Neutro (*Neutral Release Grace* — `50 ms` / 3 frames):** Si el jugador estaba caminando y suelta el pulgar izquierdo `≤ 50 ms` *después* o *antes* de tocar Botón 2, pero la velocidad del D-Pad estaba cayendo a cero, se prioriza intención limpia sin "falsos rolls" no deseados.
2. **Ventana de confirmación direccional (*Roll Latch* — `33 ms` / 2 frames):** Si el jugador pulsa Botón 2 estando quieto, el juego evalúa durante los primeros `2 frames` (los mismos `2f` de startup) si se introduce una dirección fuerte (`|axisX| > 0.55`): si es así, resuelve **Esquive**; si permanece neutro, ejecuta **Parry** en `f3`. Esto hace que "tocar dirección + esquive casi a la vez" siempre ruede en lugar de lanzar un parry accidental.
3. **Prioridad de dirección en aire:** En el aire no existe Esquive ni Parry (fiel al tono *Dark Souls III* sin *air-dash* arcade). Si se pulsa Botón 2 justo antes de tocar suelo (dentro de los `167 ms` de *input buffer*), la acción se ejecuta exactamente en el primer frame de aterrizaje.

#### Botón 3 — **LÁMPARA / CURACIÓN** (Luz Táctica / Termo de Brasa)
| Gesto | Regla Exacta de Detección | Acción Resultante | Feedback Inmediato |
| :--- | :--- | :--- | :--- |
| **Toque rápido (*Tap*)** | Soltar en `< 320 ms` **y** desplazamiento vertical `< 28 dp` | **Alternar Lámpara de Aceite (`ON` ↔ `OFF`)** — acción casi instantánea (`8f` / `133 ms`), realizable caminando. | Clic mecánico/ignición o soplo de apagado; expansión/colapso del halo de luz en `180 ms`. |
| **Mantener (*Hold*)** | Mantener `≥ 320 ms` (con anillo de progreso visible desde `120 ms`) | **Beber Termo de Brasa** (si quedan cargas y el protagonista está en suelo firme). | El botón se ilumina en tono brasa; al completarse los `320 ms`, inicia la animación de curación. |
| **Deslizar hacia arriba (*Swipe Up*)** | Arrastrar `≥ 28 dp` hacia arriba en `< 250 ms` desde el botón | **Beber Termo de Brasa (atajo rápido de emergencia)** — evita esperar `320 ms` en medio de un jefe. | Flecha ascendente cálida + inicio inmediato de la animación del Termo. |

> **Regla anti-desperdicio de Termo:** Si la vida del jugador está al `100%` o quedan `0` cargas, el *Hold/Swipe* dispara un sonido metálico hueco (termo vacío / innecesario) y **no** bloquea al jugador en la animación vulnerable de curación.
>
> **Consumibles secundarios (Menú Rápido de Inventario):** Los consumibles ocasionales no recurrentes (*Frasco de Aceite Espeso*, *Pavesa Seca*, *Pétalo de Orquídea de Ceniza*) se activan desde el menú rápido de inventario/pausa (accesible desde el botón superior de Pausa o en ventanas seguras fuera de combate). De este modo no se añade ningún cuarto botón de combate ni carrusel de ítems al HUD táctil, preservando intacto el límite de **≤ 4 inputs simultáneos**.

---

### 1.5 Reglas Multi-Touch y Opciones de Accesibilidad Móvil

- **Aislamiento estricto por `pointerId`:** El sistema de input asigna un `pointerId` independiente a la zona izquierda (`X < 45%`) y otro a la zona derecha (`X ≥ 45%`). Un toque nuevo en el pulgar derecho jamás cancela ni reinicia el arrastre del D-Pad izquierdo.
- **Personalización mínima obligatoria (Ajustes):**
  - Escala de botones (`85%` / `100%` / `115%` / `125%`).
  - Opacidad en reposo (`15%` a `60%`).
  - Modo **Zurdo** (espeja horizontalmente el layout completo).
  - Selector de **Preset A (Salto dedicado)** vs **Preset B (Salto táctil izquierdo)**.
  - Toggle de **Respuesta Háptica** (activado por defecto en dispositivos compatibles).

---

### 1.6 Mapeo Equivalente de Teclado y Gamepad (Desarrollo y Pruebas en PC)

Todo el sistema de gameplay consume **acciones abstractas unificadas** (`InputAction`), nunca eventos táctiles directos. Esto garantiza paridad exacta entre móvil, teclado y gamepad durante el desarrollo en Windows (Hito 2 y Hito 3).

| Acción Abstracta | Controles Táctiles (Móvil) | Teclado — Esquema A (WASD + JKL) | Teclado — Esquema B (Flechas + ZXC) | Gamepad (Xbox / PS / Genérico) |
| :--- | :--- | :--- | :--- | :--- |
| **Mover Izq / Der** | D-Pad `◄` / `►` | `A` / `D` | `←` / `→` | Stick Izq. / D-Pad `◄` / `►` |
| **Subir Escalera / Interactuar** | D-Pad `▲` (o toque en glifo) | `W` (y `E` dedicado opcional) | `↑` (y `F` dedicado opcional) | Stick Izq. / D-Pad `▲` (o `Y` / `△`) |
| **Bajar Escalera / Agacharse** | D-Pad `▼` | `S` | `↓` | Stick Izq. / D-Pad `▼` |
| **Salto** | Botón Salto (o gesto Preset B) | `Espacio` | `Z` o `Espacio` | `A` / `✕` |
| **Bajar Plataforma One-Way** | `▼` + Salto | `S` + `Espacio` | `↓` + `Z` | `▼` + `A` / `✕` |
| **Ataque Ligero** | Tap Botón 1 | Tap `J` | Tap `X` | `RB` / `R1` (o Tap `X` / `□`) |
| **Ataque Pesado / Cargado** | Hold Botón 1 (`≥ 220 ms`) | Hold `J` (o `U` directo) | Hold `X` (o `A` directo) | `RT` / `R2` (o Hold `X` / `□`) |
| **Esquivar (*Dodge Roll*)** | Dirección + Botón 2 | `A`/`D` + `K` (o `Shift`) | `←`/`→` + `C` | Dirección + `B` / `○` |
| **Parry** | Neutro + Botón 2 | Neutro + `K` (o `I` directo) | Neutro + `C` (o `S` directo) | Neutro + `B` / `○` (o `LB` / `L1`) |
| **Lámpara ON / OFF** | Tap Botón 3 | Tap `L` (o `Q`) | Tap `V` | Tap `LT` / `L2` (o `L3`) |
| **Beber Termo de Brasa** | Hold / Swipe ▲ Botón 3 | Hold `L` (o `R` directo) | Hold `V` (o `D` directo) | Hold `LT` / `L2` (o `X` / `□` / `Y` según perfil) |
| **Pausa / Inventario** | Botón Pausa superior | `Esc` / `Tab` | `Esc` / `Tab` | `Start` / `Options` |

> **Nota para QA en PC:** Las pruebas de combate de Hito 2 deben validarse **también** usando solo los comandos unificados (`Tap/Hold J`, `Dir/Neutro K`, `Tap/Hold L`) además del emulador táctil del navegador, para verificar que las temporizaciones de *Tap vs Hold* y *Neutral Parry* se sienten impecables sin atajos de teclado separados.

---

## 2. Físicas 2D y "Game Feel" (Calibrado a 480×270 px / 60 FPS)

Todas las magnitudes están expresadas en **píxeles internos** (`1 tile = 16 px`, pantalla lógica `480×270 px`, paso fijo `dt = 1/60 s = 16.667 ms`). El protagonista ocupa una *hurtbox* aproximada de **`12 × 28 px`** (`0.75 × 1.75 tiles`) dentro de su canvas visual.

### 2.1 Parámetros de Movimiento y Físicas 2D

| Parámetro | Valor Exacto | Equivalencia en Tiles / Tiempo | Propósito de Sensación ("Peso") |
| :--- | :---: | :---: | :--- |
| **Velocidad de carrera estándar** | `96 px/s` | `6.0 tiles/s` | Paso firme y realista de sobreviviente; evita sensación "resbaladiza" de plataformas arcade. |
| **Velocidad agachado / sigilo** | `44 px/s` | `2.75 tiles/s` | Silencioso para infiltración con Lámpara OFF. |
| **Velocidad bebiendo Termo** | `28 px/s` | `1.75 tiles/s` | Permite micro-reposicionamiento lento pero mantiene vulnerabilidad real. |
| **Velocidad en escalera (subir / bajar)** | `56 px/s` / `72 px/s` | `3.5` / `4.5 tiles/s` | Subida pesada; bajada ligeramente más ágil. |
| **Aceleración en suelo (concreto)** | `960 px/s²` | `0 → máx` en `100 ms` (`6f`) | Respuesta rápida en pantalla táctil con una pizca de inercia física. |
| **Fricción / frenado en suelo** | `1150 px/s²` | `máx → 0` en `83 ms` (`5f`) | Detención seca al soltar el D-Pad para poder hacer **Parry** en el acto. |
| **Aceleración / control en aire** | `520 px/s²` | ~`54%` del control en suelo | Permite corregir el aterrizaje en un tablón sin poder invertir dirección instantáneamente en medio de un salto. |
| **Velocidad inicial de salto (`v_jump`)** | **`-260 px/s`** | Tiempo de vuelo total: `0.707 s` | Calibrada para superar desniveles verticales de hasta `3 tiles` (`48 px`). |
| **Gravedad en ascenso (`g_up`)** | `680 px/s²` | Altura máx.: **`49.7 px`** (`3.11 tiles`) | Permite subir desniveles de hasta `3 tiles` limpios (`48 px`) en S04 y S05 con holgura justa. |
| **Gravedad al soltar salto (`g_cut`)** | `1450 px/s²` | Altura mín.: **`23.3 px`** (`1.46 tiles`) | Salto variable preciso para esquivar trampas bajas o ajustar aterrizajes. |
| **Gravedad en caída (`g_fall`)** | `940 px/s²` | `1.38× g_up` | Caída con sensación de gravedad densa y peso corporal realista. |
| **Velocidad terminal de caída** | `320 px/s` | `20 tiles/s` | Previene *tunneling* en tiles de `16 px` y da control visual al caer por pozos verticales. |
| **Distancia horizontal de salto en carrera** | `~68–80 px` | **`4.25 – 5.0 tiles`** (`67.9 px` centro-centro; `~80 px` borde-borde) | Calibrado para huecos estándar de `3–4 tiles` (`48–64 px`) en *El Canal Hondo* con margen justo para móvil. |
| **Penalización en agua superficial (charcos)** | **`0.90×`** vel. carrera | `86 px/s` | Peso táctil del agua en tobillos + chapoteo audible que alerta a Vaciados cercanos. |
| **Daño por caída (*Fall Damage*)** | Desde `> 112 px` (`7 tiles`) | `25% HP` a 7–9 tiles; letal `≥ 11 tiles` | Refuerza verticalidad peligrosa estilo *Dark Souls* sin castigar caídas normales de plataforma. |

### 2.2 Asistencias de Precisión Móvil (*Coyote Time* y *Input Buffering*)

| Mecánica de Tolerancia | Ventana (ms) | Frames (60 FPS) | Reglas Técnicas de Implementación |
| :--- | :---: | :---: | :--- |
| **Coyote Time** | **`120 ms`** | `7 frames` | Activo al caminar fuera de un borde sólido o plataforma *one-way*. Se anula inmediatamente si el jugador saltó intencionalmente o si realizó un *Dodge Roll* hacia el vacío (evita "saltos fantasma" tras rodar). |
| **Jump Buffering** | **`133 ms`** | `8 frames` | Si se pulsa Salto antes de aterrizar, se ejecuta en el frame exacto de contacto con el suelo. |
| **Attack / Dodge / Parry Input Buffer** | **`167 ms`** | `10 frames` | Cola de profundidad `1` (*last-input-wins*): si pulsas Atacar y luego Esquivar durante el recovery de un golpe, **sobrescribe** y ejecuta Esquivar (evita el bloqueo frustrante de encolar un ataque viejo cuando necesitas sobrevivir). |
| **Ledge Forgiveness (*Corner Nudge*)** | `4 px` | — | Si al saltar la cabeza roza los `4 px` exteriores de una esquina del techo, desliza suavemente al jugador alrededor del borde; si los pies rozan los `3 px` superiores de una plataforma al final del arco, asiste el apoyo para evitar caídas injustas en pantalla táctil. |
| **Ladder Snap Forgiveness** | `±6 px` horizontal | — | Pulsar `▲` cerca del eje central de una escalera alinea suavemente al protagonista al centro del riel en `4 frames`. |

### 2.3 Knockback, Hitstop y Micro Camera Shake

El impacto en *Ceniza en el Valle* debe sentirse crudo, físico y seco — metal oxidado contra hueso y concreto húmedo — sin vibraciones exageradas que destruyan la nitidez del pixel art en 6 pulgadas.

#### Tabla de Hitstop, Camera Shake y Respuesta Háptica

| Evento de Combate | Hitstop (Frames / ms) | Camera Shake (Amplitud `px` / Duración) | Dirección del Shake | Háptica Móvil (ms) | Knockback Base (`px/s` horizontal, decaimiento `900 px/s²`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Golpe Ligero conectado** | `3f` (`50 ms`) | `1.5 px` / `80 ms` | Horizontal (dirección golpe) | `12 ms` (suave) | Enemigo: `75 px/s` · Jugador (recoil): `-18 px/s` |
| **Golpe Pesado / Cargado conectado** | `6f` (`100 ms`) | `3.0 px` / `140 ms` | Diagonal (dirección golpe) | `28 ms` (firme) | Enemigo: `150 px/s` · Jugador: `-26 px/s` |
| **Parry Exitoso** | **`10f` (`167 ms`)** | `2.5 px` / `160 ms` | Radial + Micro-zoom `1.04×` | Doble pulso `18-25-35 ms` | Empuja atacante `28 px` (posición ideal de Riposte) |
| **Parry Parcial (*Graze*)** | `4f` (`67 ms`) | `2.0 px` / `100 ms` | Horizontal hacia atrás | `20 ms` | Jugador retrocede `95 px/s` |
| **Riposte / Crítico conectado** | **`12f` (`200 ms`)** | `4.0 px` / `200 ms` | Impacto seco + zoom `1.06×` | Pulso pesado `45 ms` | Enemigo proyectado `190 px/s` al finalizar |
| **Jugador recibe daño normal** | `5f` (`83 ms`) | `3.0 px` / `150 ms` | Dirección del golpe enemigo | `35 ms` | Jugador: `115 px/s` (sin invulnerabilidad larga de arcade; solo `24f / 400 ms` anti-multihit del mismo swing) |
| **Golpe letal a Mini-Jefe / Jefe** | `14f` (`233 ms`) | `4.0 px` / `260 ms` | Decaimiento suave lento | `60 ms` | — |

> **Regla técnica de pixel art para Camera Shake:** El desplazamiento de cámara se aplica con decaimiento cuadrático (`(1 - t)²`) y se redondea a enteros de resolución interna (`Math.round`) o se aplica en el espacio del viewport manteniendo el *integer scaling* del sprite, evitando *shimmering* de píxeles.

---

## 3. Sistema de Estamina, Combate y Frame Data (60 FPS)

### 3.1 Estadísticas Base del Protagonista (Nivel 0)

| Atributo | Valor Inicial | Notas de Diseño |
| :--- | :---: | :--- |
| **Salud Máxima (HP)** | `100 HP` | Un Vaciado común quita `22–30 HP` (3–4 golpes letales); un Mini-Jefe quita `35–50 HP`. |
| **Estamina Máxima (ST)** | `100 ST` | Permite encadenar 2 golpes ligeros + 1 esquive y quedar al límite, obligando a dosificar ritmo. |
| **Postura / Poise del Jugador** | `25` | Baja por diseño: un sobreviviente urbano sin armadura pesada depende de esquivar y hacer parry, no de intercambiar golpes. |
| **Termo de Brasa** | `3 cargas` (`45 HP` c/u) | Recupera `45%` de la vida inicial por sorbo. Se rellena en Barriles de Brasa. |

> **Regla de Estamina de "Último Aliento" (*Negative Debt*):** Si el jugador tiene al menos `1 ST`, puede iniciar cualquier acción (ataque o esquive). Si la acción cuesta más que la estamina restante, la barra entra en deuda negativa oculta (hasta `-20 ST`) y activa inmediatamente el estado de **Fatiga**. Esto evita que el jugador muera sintiendo que "el botón no respondió" teniendo un hilo visible de barra.

---

### 3.2 Tabla de Frame Data — Armas Urbanas (60 FPS, `1f = 16.67 ms`)

Todas las armas siguen un límite máximo de **cadena de 2 golpes ligeros (`L1 → L2`)** — tras `L2` hay una pausa de recuperación obligatoria (no existen bucles infinitos). El **Ataque en Salto** es un único golpe vertical/descendente de compromiso al aterrizar (cero combos aéreos).

| Arma y Movimiento | Startup (`f` / `ms`) | Active (`f` / `ms`) | Recovery (`f` / `ms`) | Total (`f`) | Cancel Window (desde `f`) | Costo ST | Daño Base | Postura (Stagger) | Alcance (`px` / tiles) | Notas de Identidad |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Cabilla Forjada** *(Arma Inicial — Equilibrada)* | | | | | | | | | | Barra de acero corrugado con empuñadura de tela/cuerda |
| ↳ Ligero 1 (`L1` — golpe descendente) | `8f` (`133`) | `4f` (`67`) | `14f` (`233`) | `26f` | `L2`: `f18` · Esquive: `f20` | `18 ST` | `20` | `18` | `28 px` (`1.75t`) | Golpe confiable; buen compromiso entre velocidad y alcance. |
| ↳ Ligero 2 (`L2` — revés horizontal) | `9f` (`150`) | `4f` (`67`) | `18f` (`300`) | `31f` | Esquive: `f24` | `20 ST` | `24` | `22` | `30 px` (`1.88t`) | Cierra cadena; empuja ligeramente al Vaciado. |
| ↳ Pesado / Cargado (estocada/mazazo) | `18f` (`300`)* | `5f` (`83`) | `22f` (`367`) | `45f` | Esquive: `f38` | `34 ST` | `40` (`50` max) | `42` (`56` max) | `34 px` (`2.12t`) | Rompe postura de Vaciado común en 1 golpe cargado. |
| ↳ Ataque en Salto (descendente) | `10f` (`167`) | `6f` (`100`) | `16f` (`267` al caer) | `32f` | Esquive: `f26` | `24 ST` | `26` | `26` | `26 px` (`1.62t`) | Castiga enemigos bajo andamios; recovery fijo al aterrizar. |
| ↳ Riposte (tras Parry) | `6f` (`100`) | `6f` (`100`) | `20f` (`333`) | `32f` | Invulnerable `f1–f28` | `0 ST` (`+20 ST` al acertar) | `65` (`×2.5` ref.) | `100` (derribo) | `24 px` | Estocada seca al torso y retiro de la cabilla. |
| **Machete Mellado** *(Rápida / Cortante)* | | | | | | | | | | Hoja agrícola/urbana gastada; rápida, bajo stagger |
| ↳ Ligero 1 (`L1` — tajo frontal) | `6f` (`100`) | `4f` (`67`) | `11f` (`183`) | `21f` | `L2`: `f14` · Esquive: `f16` | `14 ST` | `16` | `11` | `25 px` (`1.56t`) | Ideal para castigar ventanas estrechas y retroceder. |
| ↳ Ligero 2 (`L2` — corte cruzado) | `7f` (`117`) | `4f` (`67`) | `15f` (`250`) | `26f` | Esquive: `f20` | `15 ST` | `19` | `13` | `26 px` (`1.62t`) | Mayor DPS sostenido, pero no interrumpe enemigos pesados. |
| ↳ Pesado / Cargado (tajo profundo) | `15f` (`250`)* | `5f` (`83`) | `19f` (`317`) | `39f` | Esquive: `f33` | `28 ST` | `34` (`43` max) | `28` (`38` max) | `30 px` (`1.88t`) | Avanza `12 px` durante el *startup* para cerrar distancia. |
| ↳ Ataque en Salto | `8f` (`133`) | `5f` (`83`) | `14f` (`233` al caer) | `27f` | Esquive: `f22` | `20 ST` | `22` | `16` | `24 px` (`1.50t`) | Arco frontal limpio. |
| ↳ Riposte (tras Parry) | `5f` (`83`) | `6f` (`100`) | `18f` (`300`) | `29f` | Invulnerable `f1–f25` | `0 ST` (`+20 ST`) | `58` | `100` | `22 px` | Doble corte seco rápido. |
| **Tubería Pesada** *(Pesada / Quebrantadora)* | | | | | | | | | | Tramo de tubería industrial roscada con codo metálico |
| ↳ Ligero 1 (`L1` — golpe lateral pesado) | `13f` (`217`) | `5f` (`83`) | `20f` (`333`) | `38f` | `L2`: `f28` · Esquive: `f32` | `28 ST` | `32` | `36` | `36 px` (`2.25t`) | Alto alcance y *stagger*; aturde Vaciados comunes al primer impacto. |
| ↳ Ligero 2 (`L2` — aplastamiento vertical) | `15f` (`250`) | `5f` (`83`) | `24f` (`400`) | `44f` | Esquive: `f38` | `32 ST` | `38` | `44` | `38 px` (`2.38t`) | Compromiso alto; si falla, deja al jugador muy expuesto. |
| ↳ Pesado / Cargado (golpe sísmico) | `24f` (`400`)* | `6f` (`100`) | `28f` (`467`) | `58f` | Esquive: `f50` | `46 ST` | `58` (`74` max) | `68` (`90` max) | `40 px` (`2.50t`) | Aplasta postura de enemigos blindados y mini-jefes; pequeño shockwave de polvo. |
| ↳ Ataque en Salto | `14f` (`233`) | `6f` (`100`) | `22f` (`367` al caer) | `42f` | Esquive: `f36` | `34 ST` | `40` | `48` | `34 px` (`2.12t`) | Golpe contundente al suelo. |
| ↳ Riposte (tras Parry) | `7f` (`117`) | `7f` (`117`) | `24f` (`400`) | `38f` | Invulnerable `f1–f34` | `0 ST` (`+20 ST`) | `88` | `100` | `28 px` | Golpe contundente descendente al pecho/cráneo. |

*\*Nota sobre el Startup de Pesado/Cargado:* Los frames listados corresponden a la liberación estándar (`Hold 220 ms`). Si el jugador mantiene la carga hasta el destello máximo (`480 ms`), el *startup* se extiende por el tiempo mantenido y libera el golpe con el bonificador **`max`** (+25% daño / +35% postura).

---

### 3.3 Esquive (*Dodge Roll*), Parry y Recompensa de Riposte

#### Frame Data Defensiva (Calibrada para Pantalla Táctil 60Hz)

| Acción | Startup | Ventana Activa / i-frames | Recovery Vulnerable | Total | Costo ST | Desplazamiento / Notas |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Esquive (*Dodge Roll*)** | `2f` (`33 ms`) | **`14f` i-frames (`233 ms`)** *(f3–f16)* | `10f` (`167 ms`) *(f17–f26)* | `26f` (`433 ms`) | `22 ST` | `54 px` (`3.38 tiles`). Desactiva colisión de empuje contra enemigos durante `f3–f16` (permite rodar a través de un enemigo para tomarle la espalda). Cancelable a Ataque/Esquive desde `f22`. |
| **Parry Completo (Éxito)** | `3f` (`50 ms`) | **`11f` Parry (`183 ms`)** *(f4–f14)* | `20f` castigo (`333 ms`) si falla | `34f` si falla | `12 ST` (reembolsa `+25 ST` si acierta) | Comparación de balance: en *DS3* consola la ventana activa es ~`6–8f` (`100–133 ms`); `11f` (`183 ms`) compensa la latencia táctil de `30–50 ms` manteniendo tensión real gracias a los `20f` de castigo al fallar. |
| **Parry Parcial (*Graze*)** | `f2–f3` (temprano) / `f15–f16` (tardío) | `±2f` bordes (`33 ms`) | `12f` (`200 ms`) | — | `24 ST` extra | Si el impacto cae justo en el borde del timing por jitter táctil: reduce el daño recibido en **50%**, evita derribo y empuja atrás al jugador, pero **no** aturde al enemigo. |

#### Bucle de Recompensa del Parry
1. El ataque enemigo choca contra la caja de Parry activa (`f4–f14`).
2. **Feedback instantáneo:** `10f` (`167 ms`) de **hitstop**, destello radial metálico-ámbar en el punto de choque, resonancia metálica aguda (diseñada para destacarse incluso en altavoces de teléfono) y reembolso de `+25 ST`.
3. **Estado Vulnerable del Enemigo (`Staggered/Parried`):** El atacante cae de rodillas / abre la guardia durante **`1.6 s` (`96 frames`)**, con un glifo visual sutil de brasa en el pecho.
4. **Riposte:** Al pulsar **Atacar** (toque rápido) frente al enemigo aturdido (`≤ 36 px`), el protagonista ejecuta el **Riposte** con invulnerabilidad completa durante la animación, **`12f` de hitstop**, daño crítico (~`2.5×`–`3×` golpe ligero) y `+20 ST` adicionales al terminar.
5. **Enemigos NO parreables:** Embestidas de fauna fluvial (caimán/baba) y ataques de agarre/aplastamiento masivo de jefes emiten un **aviso visual distinto** (destello ceniza-rojizo oscuro + sonido grave sordo en lugar de brillo metálico claro), señalizando claramente al jugador que debe **Esquivar**, no hacer Parry.

---

### 3.4 Regeneración de Estamina, Fatiga y Termo de Brasa

#### Reglas de Regeneración de Estamina
- **Retardo antes de regenerar (*Regen Delay*):** `450 ms` (`27 frames`) tras la última acción que consumió estamina.
- **Velocidad de regeneración:**
  - En reposo / caminando / agachado: **`38 ST/s`** (barra completa de `0 → 100` en `2.63 s`).
  - Corriendo: **`30 ST/s`** (correr normal no consume estamina, pero regenera ligeramente más lento).
  - Manteniendo carga de golpe pesado o recibiendo daño: **`0 ST/s`**.
- **Estado de Fatiga (*Exhausted* — Estamina `≤ 0 ST`):**
  - El retardo de regeneración aumenta a **`950 ms` (`57 frames`)**.
  - La velocidad de regeneración baja a **`24 ST/s`** hasta superar nuevamente **`25 ST`**.
  - Mientras la estamina esté en deuda (`≤ 0 ST`), no se puede atacar, esquivar ni hacer parry; la barra en el HUD parpadea en gris ceniza apagado y se oye una exhalación pesada del protagonista.

#### Reglas de Curación — Termo de Brasa
- **Activación:** Mantener `≥ 320 ms` o deslizar hacia arriba (`≥ 28 dp`) en el Botón 3 (solo en suelo firme).
- **Línea de tiempo de la animación (`54 frames` / `900 ms`):**
  - `f1 – f22` (`367 ms`): Desenroscar y llevar el termo a la boca (velocidad de caminata reducida a `28 px/s`, vulnerable).
  - **`f23` (`383 ms` — Punto de Curación):** Se consume **1 carga** y se restauran **`45 HP`** (llenado suave en `250 ms` sobre la barra roja del HUD con partículas cálidas de brasa).
  - `f24 – f54` (`517 ms`): Guardar el termo. **Cancelable a Esquive desde `f42` (`700 ms`)** para evitar muertes injustas en móvil sin eliminar la necesidad de buscar un hueco seguro.
- **Interrupción justa por daño:** Si el jugador recibe un golpe *antes* de `f23`, la animación se interrumpe, recibe el daño completo, pero **NO pierde la carga del Termo**. Si recibe el golpe en `f23+`, la curación ya se aplicó.

---

## 4. Mecánica Central de Luz vs. Ceniza (Lámpara ON / OFF)

### 4.1 Decisión de Diseño: ¿Combustible Agotable o Costo Puramente Táctico?

**Veredicto oficial: Costo puramente táctico (SIN combustible consumible ni farmeo de aceite), con disrupción ambiental momentánea.**

**Justificación orientada a sesiones móviles de 3–5 minutos:**
1. **El farmeo de aceite rompe el ritmo Soulsvania portátil:** Si un jugador se queda sin aceite en el minuto 3 de una bóveda inundada antes del siguiente Barril de Brasa, se ve forzado a retroceder o reiniciar a ciegas, sustituyendo tensión por tedio administrativo.
2. **La decisión ON/OFF es mucho más rica cuando es estratégica, no económica:** Encender la lámpara **siempre cuesta seguridad** (delata tu posición a los Vaciados a gran distancia y atrae la patrulla del caimán/baba bajo los andamios); apagarla **siempre cuesta información** (oculta tablones podridos, trampas y secretos). Eso genera micro-decisiones cada 15–20 segundos durante todo el recorrido.
3. **Vulnerabilidad diegética sin *grind*:** Para que la llama se sienta frágil y física (estilo *Dark Souls III*), recibir un golpe pesado o caer en agua profunda provoca un **parpadeo de `1.2 s`** (radio reducido al 50%) o apaga la llama hasta que el jugador vuelve a pulsar Botón 3 (`8f` de reencendido). Nunca te quedas sin combustible, pero la oscuridad te arrebata el control en los peores momentos.

---

### 4.2 Tabla Numérica Maestra: Lámpara ON vs. Lámpara OFF

*(Valores en píxeles internos sobre `480×270 px`, donde `1 tile = 16 px` y la pantalla completa tiene `30 tiles` de ancho × `16.875 tiles` de alto).*

| Parámetro del Sistema | Lámpara **ON** (Llama Activa) | Lámpara **OFF** (De pie / Corriendo) | Lámpara **OFF** (Agachado / Sigilo) | Notas de Implementación / Gameplay |
| :--- | :---: | :---: | :---: | :--- |
| **Radio de visión circular (Halo)** | **`96 px`** (`6.0 tiles`) | **`34 px`** (`2.1 tiles`) | **`34 px`** (`2.1 tiles`) | Con OFF solo ves tu silueta, el borde inmediato del piso y destellos de fuego lejano (Barriles/Marca de Ceniza). |
| **Cono direccional frontal (hacia donde miras)** | **`152 px`** (`9.5 tiles`), apertura `65°` | Ninguno (`0 px`) | Ninguno (`0 px`) | Ilumina medio ancho de pantalla adelante; permite leer saltos y enemigos antes de acercarse. |
| **Transición de encendido / apagado** | `8f` (`133 ms`), expansión `180 ms` | `6f` (`100 ms`), colapso `140 ms` | `6f` (`100 ms`) | Permite "destellos tácticos" rápidos (*flash-checking*) para escanear un tablón y apagar antes de despertar un Vaciado. |
| **Aggro frontal de Vaciados (con LoS)** | **`160 px`** (`10.0 tiles`) | **`64 px`** (`4.0 tiles`) | **`36 px`** (`2.25 tiles`) | La llama despierta a los Vaciados casi a media pantalla de distancia por su atracción patológica a la brasa. |
| **Aggro trasero / periférico de Vaciados** | **`88 px`** (`5.5 tiles`) | **`28 px`** (`1.75 tiles`) | **`16 px`** (`1.0 tile`) | Con OFF + agachado puedes acercarte por la espalda para cruzar sin combatir o abrir con un Golpe Cargado. |
| **Tiempo de reacción enemigo (`Trance → Chase`)** | **`0.45 s`** (`27f`) | **`0.90 s`** (`54f`) | **`1.20 s`** (`72f`) | Si enciendes la lámpara solo `0.35 s` y la apagas, el Vaciado pasa a estado `Alert/Suspicious` (investiga `3 s`), pero NO carga de inmediato. |
| **Radio de ruptura de sigilo por ruido (pasos/agua)** | `72 px` (charco `104 px`) | `48 px` (charco `80 px`) | **`18 px`** (charco `32 px`) | Correr por agua superficial alerta aunque la lámpara esté apagada. |
| **Detección de tablones podridos / fracturados** | **Visible** hasta `128 px` (`8t`) — grietas y astillas con brillo cálido | **Oculto** — indistinguible de madera firme | **Oculto** | En *El Canal Hondo*, pisar un tablón podrido inicia colapso en `450 ms` (`27f`); verlo a tiempo con luz ON evita caer al agua. |
| **Detección de trampas (cables/cabillas/pozos)** | **Visible** hasta `136 px` (`8.5t`) — reflejo metálico especular | **Oculto** (solo visible a `< 24 px`, casi encima) | **Oculto** | Recompensa el reconocimiento pausado con luz ON. |
| **Detección de Secretos Iluminables** | **Visible** tras bañar zona `≥ 0.30 s` dentro de `112 px` (`7t`) | **Completamente invisible** (ni siquiera revela contorno) | **Completamente invisible** | Grietas de pared, escaleras ocultas y marcas de tiza/ceniza brillan tenuemente bajo la llama. |

---

### 4.3 Comportamiento de la Fauna Fluvial (Babas / Caimanes Pálidos) Frente a la Luz

En el corte transversal de agua (ej. *El Canal Hondo* del Nivel 0), la relación entre la lámpara y las babas/caimanes crea una **tensión asimétrica complementaria** a la de los Vaciados:

| Aspecto | Con Lámpara **ON** | Con Lámpara **OFF** |
| :--- | :--- | :--- |
| **Visibilidad bajo el corte transversal de agua** | **Alta (`144 px`):** La luz penetra el agua turbia, revelando claramente la silueta pálida, dirección de nado y fase de preparación de embestida. | **Mínima (`< 40 px`):** El agua se ve casi opaca; solo distingues leves ondas en la superficie y un débil destello ocular justo antes de emerger. |
| **Rastreo / Patrulla dirigida** | **Atraída por el haz en la superficie:** Si el cono de luz barre el agua dentro de `128 px`, la baba abandona su patrulla aleatoria y **converge lentamente hacia tu posición vertical** bajo los andamios (`SubmergedPatrol → SurfaceAmbush`). | **Patrulla ciega/aleatoria:** No rastrea tu posición desde lejos; solo detecta vibración si pisas tablones podridos, corres en agua superficial o caes al canal. |
| **Reacción directa a corto alcance (*Fotofobia*)** | Si apuntas la luz directamente a su cabeza al asomar (`< 48 px`), sufre una breve vacilación (**`+180 ms` de telegraph extra** antes del *Lunge*), dándote ventana clara para saltar o esquivar. | Sin vacilación: emerge con su telegraph estándar (`420 ms` / `25f`, chapoteo agudo + mandíbula abierta). |
| **Resultado táctico** | **Ves el peligro y los tablones rotos, pero atraes al depredador hacia tu vertical.** | **No atraes al depredador ni a los Vaciados, pero cruzas a ciegas sobre madera podrida.** |

---

## 5. Bucle de Barril de Brasa y Muerte

El bucle de riesgo-recompensa está dimensionado para **tramos móviles de 3 a 5 minutos** entre un Barril de Brasa y el siguiente (o el desbloqueo de un atajo vertical de regreso).

### 5.1 Interacción con el Barril de Brasa

```text
[Acercarse al Barril] -> Glifo diegético [▲]
   ├─ Si está APAGADO (1ª vez):
   │     Animación solemne de ignición (1.4 s) -> Fuego permanente encendido
   │     -> Mensaje minimalista: "BRASA ENCENDIDA"
   │        Subtítulo: "La ceniza retrocede ante [NOMBRE]."
   │     -> Registra checkpoint + autoguardado local + recupera todo
   │
   └─ Si está ENCENDIDO (Descansar):
         Protagonista se agacha junto al calor (0.8 s)
         -> Mensaje minimalista: "BRASA AVIVADA"
         -> 100% HP + 100% Estamina + limpia Fatiga/parpadeo de lámpara
         -> Termo de Brasa recargado al máximo (3/3 inicial)
         -> Autoguardado local (posición, inventario, atajos, jefes vencidos)
         -> REANIMACIÓN DEL SECTOR: Todos los Vaciados estándar y patrullas
            de fauna fluvial vuelven a sus puntos iniciales de trance/patrulla.
            (Mini-Jefes/Jefes derrotados, atajos abiertos y objetos recogidos
            permanecen guardados de forma permanente).
```

### 5.2 Secuencia de Muerte y Recuperación de la Marca de Ceniza

1. **Al llegar a `0 HP` (o caer en agua profunda letal sin escapatoria):**
   - `8 frames` (`133 ms`) de hitstop dramático + silenciación suave del ambiente (filtro paso bajo progresivo).
   - Animación de colapso (`1.2 s`) mientras el haz de la lámpara se extingue.
   - Oscurecimiento lento con ceniza cayendo y tipografía pixel sobria: **`LA CENIZA RECLAMA A [NOMBRE]`** (duración total antes de carga: `2.4 s`, sin pantallas de carga largas ni menús ruidosos).
2. **Creación de la Marca de Ceniza (Regla Anti-Softlock):**
   - El juego registra continuamente la **última posición válida en suelo sólido firme** (actualizada cada `0.25 s`, excluyendo tablones en colapso, agua letal y trampas activas).
   - Al morir, el `100%` de las **Cenizas / Rescoldos** no gastados se depositan en una **Marca de Ceniza** ubicada en el lugar de muerte — o, si murió por caída/agua letal, en el **último punto firme seguro** registrado antes del abismo. *Jamás puede quedar inaccesible bajo el agua.*
   - **Visibilidad diegética:** La Marca de Ceniza luce como una pequeña columna de ceniza gris con brasas tenues y emite un halo pasivo visible hasta `96 px` incluso con la **Lámpara OFF**, sirviendo de faro emocional en la oscuridad.
   - **Qué se conserva siempre al morir:** Armas, llaves, objetos de lore, atajos desbloqueados, Barriles de Brasa encendidos y jefes ya derrotados.
3. **Reaparición y Recuperación:**
   - El protagonista despierta de pie junto al último **Barril de Brasa** descansado/encendido, con `100% HP`, `Termo lleno` y los Vaciados del sector reanimados.
   - Al acercarse a la Marca de Ceniza y pulsar **`▲` (o tocar el glifo)**, una interacción rápida (`0.35 s`, con *super-armor* y mitigación del `50%` de daño durante la recogida para evitar muertes baratas dentro de arenas de jefe) devuelve el `100%` de las Cenizas acumuladas (**`MEMORIA RECUPERADA`** · *[NOMBRE] perdura.*).
   - **Regla de Tensión Souls:** Si el protagonista muere de nuevo *antes* de tocar su Marca de Ceniza activa, la Marca anterior se desvanece para siempre (perdiendo esas Cenizas) y se genera una nueva Marca en el lugar de la muerte más reciente.

---

## 6. Resumen de Constantes Clave para Implementación (Hito 2)

Bloque de referencia rápida para el equipo de arquitectura e ingeniería al pasar al Greybox en Hito 2:

```json
{
  "timestep": { "fps": 60, "dtMs": 16.667 },
  "physics": {
    "tilePx": 16,
    "runSpeedPx": 96,
    "crouchSpeedPx": 44,
    "healWalkSpeedPx": 28,
    "jumpVelPx": -260,
    "gravityUpPx": 680,
    "gravityCutPx": 1450,
    "gravityFallPx": 940,
    "maxFallSpeedPx": 320,
    "puddleSpeedMultiplier": 0.90
  },
  "mobileAssistsMs": {
    "coyoteTime": 120,
    "jumpBuffer": 133,
    "combatInputBuffer": 167,
    "heavyHoldThreshold": 220,
    "heavyFullCharge": 480,
    "healHoldThreshold": 320,
    "healSwipeUpDp": 28,
    "parryNeutralGrace": 50,
    "dodgeRollLatch": 33
  },
  "combatFrames": {
    "dodgeStartup": 2,
    "dodgeIFrames": 14,
    "dodgeRecovery": 10,
    "dodgeCostSt": 22,
    "parryStartup": 3,
    "parryActive": 11,
    "parryGrazeMargin": 2,
    "parryFailRecovery": 20,
    "parryHitstop": 10,
    "parryStaggerDurationFrames": 96,
    "riposteMultiplier": 2.5,
    "staminaRegenDelayMs": 450,
    "staminaExhaustDelayMs": 950,
    "staminaRegenPerSec": 38
  },
  "lampPx": {
    "onHaloRadius": 96,
    "onConeRange": 152,
    "offHaloRadius": 34,
    "vaciadoAggroOnFront": 160,
    "vaciadoAggroOffStand": 64,
    "vaciadoAggroOffCrouch": 36,
    "caimanLightAttractRange": 128,
    "caimanFlashStunRange": 48
  }
}
```
