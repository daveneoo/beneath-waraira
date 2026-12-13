# Ceniza en el Valle — Blueprint del Nivel 0: Las Bóvedas del Río

> **Documento:** Especificación de Diseño de Nivel (Hito 1 — Preproducción)  
> **Rol:** Level Designer  
> **Alcance:** Visión vertical del mundo (Niveles 0–3), Blueprint completo del Nivel 0 (*Vertical Slice*), tabla de pacing móvil (3–5 min) y esquema de datos de colisión/entidades para el Greybox del Hito 2.  
> **Reglas de Integridad:** 100% ADN topográfico y arquitectónico caraqueño (túneles inundados, concreto brutalista, andamios de madera sobre aguas negras en corte transversal, cabillas expuestas, maquinaria hidráulica detenida, torres de concreto y silueta de la montaña norte en niebla). **Cero marcas comerciales reales, cero nombres oficiales de estaciones/instituciones y cero referencias políticas.** Toda señalética es industrial y ficcionalizada.

---

## 1. Visión Macro del Mapa Vertical (Niveles 0 → 1 → 2 → 3)

*Ceniza en el Valle* se estructura como un ascenso vertical interconectado desde las entrañas inundadas del valle hasta la cima cubierta de ceniza y niebla. Al estilo de *Dark Souls III*, el jugador **ve su destino final desde los primeros minutos**: a través del muro fracturado de **El Canal Hondo (Nivel 0)** ya se distinguen en el fondo las torres brutalistas del **Nivel 1**, el viaducto y la mole ascendente del **Nivel 2**, y la torre del teleférico detenido frente a la montaña del **Nivel 3**.

```text
================================================================================
                        MAPA VERTICAL — CENIZA EN EL VALLE
================================================================================

  [NIVEL 3: LA CUMBRE DE NIEBLA]               Altitud: +1.100 m (Norte)
  ├── Hotel cilíndrico abandonado cubierto de ceniza y escarcha
  ├── Estación superior y cabinas de teleférico colgantes sobre el abismo
  └── Torres de acero tensado entre nubes densas
          ▲
          │  (Vía de cableado técnico / Torre de Teleférico #02)
          │
  [NIVEL 2: LA ESPIRAL DE HORMIGÓN]            Altitud: +180 m (Colina Central)
  ├── Rampas vehiculares en espiral ascendentes de concreto bruto
  ├── Pozos de ventilación, pasarelas colgantes y trampas mecánicas
  └── Vaciados acorazados con chatarra industrial y concreto
          ▲
          │  (Viaducto Partido + Escalinata de Servicio Norte)
          │
  [NIVEL 1: EL VALLE DE CONCRETO Y LADRILLO]   Altitud: +0 m (Superficie)
  ├── Torres brutalistas partidas y vegetación tropical rompiendo losas
  ├── Terrazas escalonadas de ladrillo rojo en las laderas
  ├── Puentes peatonales rotos sobre avenidas cubiertas de ceniza
  └── [CONEXIÓN FUTURA DE ATAJO]: Pozo de ventilación hacia Compuerta B-2
          ▲
          │  ▲ MONTACARGAS INDUSTRIAL / ESCALINATA DE EMERGENCIA
          │  │ ("SALIDA — NIVEL 00: SUPERFICIE", tras vencer al Mini-Jefe)
          │
  [NIVEL 0: LAS BÓVEDAS DEL RÍO]               Altitud: -30 m a -5 m (Vertical Slice)
  ├── S07: Arena del Mini-Jefe (Andén Sumergido / Compuerta Maestra Norte)
  ├── S06: Vestíbulo de la Compuerta Norte (Antesala silenciosa)
  ├── S05: Sala de Compuertas y Maquinaria Hidráulica (Compuerta B-2) ──┐
  │        └── [ATAJO VERTICAL]: Pasarela Aérea + Escalera Desplegable  │
  ├── S04: Galería de Drenaje y Sifón (Colector C-1)                    │
  ├── S03: El Canal Hondo (Andamios, vagón sumergido, fauna fluvial)    │
  ├── S02: Andén Colapsado (ESTACIÓN 04 - SECTOR SUR) [Barril #1] ◄─────┘
  └── S01: Sala de Despertar (SALA DE BOMBAS 01 — NIVEL -03) [Inicio]
================================================================================
```

### Reglas de Conexión Nivel 0 → Nivel 1
1. **Anticipación visual (*Foreshadowing*):** En **S03 (El Canal Hondo)** y en el tragaluz de **S07 (Arena del Mini-Jefe)**, la luz gris exterior y el parallax muestran la base de las torres brutalistas y la silueta montañosa del Nivel 1–3.
2. **Transición física diegética:** Al derrotar a **El Maquinista del Andén Sumergido** (Guardián de la Compuerta) en **S07**, se desactiva el freno hidráulico del **Montacargas Industrial / Escalinata Norte** (`SALIDA DE EMERGENCIA — NIVEL 00`). El ascenso funciona como carga silenciosa sin corte brusco: el ruido húmedo de goteo cede paso al viento y la lluvia fina sobre concreto abierto.
3. **Retorno vertical futuro:** En la parte superior de **S05 (Compuerta B-2)** existe una escotilla sellada desde arriba (`POZO DE VENTILACIÓN 02`) que, durante el Nivel 1, servirá como atajo de descenso rápido hacia las bóvedas para jugadores que regresen a explorar secretos.

---

## 2. Blueprint Completo del Nivel 0 — Las Bóvedas del Río (*Vertical Slice*)

### 2.1 Métricas Espaciales y Reglas de Escala (Mobile-First)

Todas las dimensiones del Nivel 0 obedecen a una grilla exacta para garantizar legibilidad en pantallas de 6" (16:9 a 20:9) y saltos justos con controles táctiles de dos pulgares:

| Parámetro | Valor Estándar | Notas de Diseño / Física |
| :--- | :--- | :--- |
| **Resolución interna base** | `480 × 270 px` (hasta `600 × 270` en `20:9`) | Escalado entero; altura fija `270 px`, HUD superior izquierdo (`106×32 px`) fuera de zona de pulgares |
| **Tamaño de tile** | `16 × 16 px` | Unidad base para toda la geometría y colisiones |
| **1 Pantalla de cámara** | `30 × 17 tiles` (`480 × 272 px`) | Hasta `37.5 × 17 tiles` en ultrawide móvil; lectura clara de telegraphs, agua y plataformas |
| **Dimensión total del Nivel 0** | `244 × 68 tiles` (`3904 × 1088 px`) | Equivale a ~`8 × 4` pantallas en circuito vertical compacto |
| **Hitbox del Protagonista** | `12 × 28 px` (`0.75 × 1.75 tiles`) | Sprite en lienzo `48 × 48 px` (Vaciados `48×48`, Baba `64×32`, Mini-Jefe `96×96`) |
| **Altura de salto estándar** | `3.1 tiles` (`~50 px`; `h_max = 49.7 px`) | `jumpVelPx = -260 px/s`, `gravityUp = 680 px/s²`; escalones cómodos `2 t`, tope `≤ 3 t` |
| **Distancia de salto horizontal** | `4.25–5.0 tiles` (`68–80 px` borde a borde) | Brecha segura de enseñanza: `2–2.5 tiles`; brecha tensa: `3–3.5 tiles` |
| **Distancia de esquive (*Roll*)** | `3.38 tiles` (`54 px`) | Con *i-frames* móviles generosos (`14f`); no permite cruzar agua profunda |
| **Velocidad de carrera** | `6.0 tiles/s` (`96 px/s`) | Base física unificada (`04`) para tiempos de sesión y *runback* (`28–32 s`) |
| **Velocidad en escalera** | `3.5 t/s` subida (`56 px/s`) / `4.5 t/s` bajada (`72 px/s`) | Ancho de escalera fijo: `1 tile` (`16 px`) centrado |

---

### 2.2 Mapa Completo en Grilla ASCII (Vista Macro Interconectada)

> **Sistema de coordenadas:** Origen `(0, 0)` en esquina superior izquierda; `+X` hacia la derecha (Este), `+Y` hacia abajo (Profundidad). Cada carácter del mapa macro representa aproximadamente `4 × 2 tiles` (ver las coordenadas exactas en los ejes).

```text
X:  0    16   32   48   64   80   96   112  128  144  160  176  192  208  224  240
    +----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+
Y=00|                                                                       [▲]| -> A NIVEL 1
Y=06|                                                                       |E|| (Montacargas
Y=12|                                              +----+[S2]               | ||  Nivel 00)
Y=16|                                             #| S05|####               | ||
Y=18|         ====================================#|    |###+------+--------+ ||
Y=20|         |[ATAJO: PASARELA AÉREA DE SERVICIO]L|    |   |      |  (LUZ) | ||
Y=24|         |=================[P]===============#|----+#=>| S06  |  S07   | ||
Y=28|         H#               ~~~~~               |    |   |      | ARENA  | ||
Y=32|      +--H-------+  (CIELO / TORRES / MONTAÑA)| V3 |   |  \\  |  MINI  | ||
Y=36|  [S1]|  H  S02  |  ~~~~  BRUTALISMO  ~~~~    |----+#  |   \\ |  JEFE  | ||
Y=40|  ####|  H  [B1] |========---====---==========|    |===+    \\|  [G]   | ||
Y=44|  ####|  H  [V1] |====W===   ==== [V2] ===[V4]| V2 | S04  ... |[P]..[P]|[B2]
Y=48|  +---+--H-------+--[===]-   ---------   -----+----+[==]------+--------+--+
Y=50|  | S01  |#######|~~~~~~~~[C1]~~~~~~~[C2]~~~~~|~~~~[C3]~~|#################
Y=54|  | [I]  |#######|~~~~~~~~~~~~~~~~~~~~~~~~~~~~|~~~~~~~~~~|#################
Y=58|  | [N]  H#######|############################|##########|#################
Y=62|  +======+#################################################################
Y=66|###########################################################################
    +----+----+----+----+----+----+----+----+----+----+----+----+----+----+----+
```

#### Leyenda del Mapa Macro y Planos Detallados

| Símbolo | Elemento / Capa | Función en Gameplay |
| :--- | :--- | :--- |
| `#` | Sólido (`layer_solids`) | Concreto armado, bóvedas, muros y suelo firme |
| `=` | Plataforma *One-Way* | Andamios de madera, pasarelas metálicas oxidadas |
| `-` | Tablón Fracturado | Visible solo con **Lámpara ON**; colapsa a los `0.45 s` de pisarlo |
| `H` | Escalera Metálica | Escalable verticalmente (`H` en `X=40` es **Atajo Desplegable**) |
| `~` | Agua Profunda Letal | Corte transversal; caída letal / ataque inmediato de Baba Pálida |
| `.` | Charco Superficial | Agua hasta tobillos (no letal); salpica, delata pasos y reduce velocidad 10% |
| `[I]` / `[N]` | Inicio y Placa de Nombre | Punto de despertar + interacción diegética para grabar `[NOMBRE]` |
| `[B1]` / `[B2]` | Barriles de Brasa | Puntos de guardado/descanso (reaniman Vaciados del sector) |
| `[V1]..[V4]` | Enemigos Vaciados | Trance, Vigilante, Operario o Gateador según sector |
| `[C1]..[C3]` | Fauna Fluvial (Baba/Caimán) | Patrulla visible bajo el corte transversal de agua |
| `[P]` | Palanca / Pilar Destructible | En S05: abre Compuerta B-2 y Pasarela; en S07: cobertura destructible |
| `[G]` | Mini-Jefe | **El Maquinista del Andén Sumergido** (Guardián de la Compuerta; arena sellada al entrar) |
| `[S1]` / `[S2]` | Secretos Iluminables | Grietas/plataformas revelables únicamente con **Lámpara ON** |
| `[▲]` / `E` | Ascensor / Escalinata | Transición vertical hacia **Nivel 1: El Valle de Concreto y Ladrillo** |

---

### 2.3 Planos Detallados a Escala de Tile (Sectores Clave para Hito 2)

#### A. Corte Transversal: S03 — El Canal Hondo (`X: 64..112, Y: 32..57`)
*Inspirado en el puente colapsado sobre aguas negras, vagón sumergido a la izquierda y silueta de torres brutalistas + montaña al fondo.*

```text
X:  64   69   74   79   84   89   94   99   104  109  112
Y=32  [CIELO GRIS / MONTAÑA / TORRE TELEFÉRICO / VIADUCTO]
Y=36  ####\                                        /####
Y=38  ##   \  (Malla rota y cabillas)             /   ##
Y=40  ##    \                                    /    ##
Y=42  ##  (Letrero: "RIESGO DE CRECIDA")        /  V2 ##  <- Vaciado Vigilante
Y=44  ##                                       /      ##
Y=46  =====----===###\       (cables)      /##########==  <- Suelo/Andamio (Y=46)
Y=47  |  |  |  |  ### \  <-- 3.5 tiles -->/ ##########    <- Brecha con cabillas
Y=48  |  |[VAGÓN] ###                     | ##########
Y=49  |  |[FAROS] ###                     | ##########
Y=50 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  <- Superficie Agua (Y=50)
Y=51 ~~~~[VAGÓN]~~~~~~~             ~~~~~~~~~~[C2]~~~~~~  <- Agua Profunda Letal
Y=52 ~~~~[SUMERG]~~~~~~    [C1]     ~~~~~~~~~~~~~~~~~~~~  <- C1 patrulla X:74..96
Y=53 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  <- C2 patrulla X:96..111
Y=54 ~~~~~~###~~~~~~~~~             ~~~~~~###~~~~~~~~~~~
Y=56 ###################################################  <- Lecho del Canal
```
*Detalle táctico:* Los tablones fracturados (`----` en `X: 69..72, Y: 46`) solo muestran sus grietas húmedas cuando la **Lámpara está ON**. Si el jugador mantiene la lámpara encendida al llegar a `X = 82`, el **Vaciado Vigilante (`V2` en `X = 101`)** lo detecta inmediatamente y corre hacia el borde de la brecha (`X = 95`) para castigar el salto. Apagar la lámpara tras memorizar los tablones reduce el aggro de `V2` y permite cruzar el salto en silencio.

#### B. Corte Vertical: S05 — Sala de Compuertas (`X: 136..170, Y: 14..57`)
*Inspirado en maquinaria hidráulica monumental detenida, escaleras metálicas y agua en corte transversal con reja sumergida.*

```text
X:  136  141  146  151  156  161  166  170
Y=14 #####################################
Y=16 ##   (Engranajes gigantes parados)  # -> [S2] Secreto #2 (X:170..186, Y:11..21)
Y=18 ##                                  =    (Vigas en penumbra: solo Lámpara ON, ΔY ≤ 2t)
Y=20 ##                              =   #    (Viga 3 Y=20 -> Nicho Y=19)
Y=22 ##  <- A PASARELA ATAJO    [P]  =   # -> (Viga 2 Y=22; Viga 1 Y=24) / A S06 VESTÍBULO
Y=25  <= ======================[V5]======= =>  <- Nivel Alto: Pasarela Control (Y=26)
Y=28 ##                     H            #
Y=31 ##   (Rueda hidráulica H  detenida) #
Y=34 ##                     H            #
Y=37 ##    =========[V4]====H=========   #     <- Nivel Medio: Pasarela Oxidada (Y=38)
Y=40 ##    H                             #
Y=43 ##    H                             #
Y=46  ==   H    (Salto 2.5t)             #     <- Entrada desde S04 (Y=47)
Y=48 ##   ###       [===]        ###     #     <- Piedra/Muelle central (X:152..157)
Y=50 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~     <- Superficie Agua Profunda (Y=50)
Y=51 ~~~|[REJA]|~~~~~~~~~~[C3]~~~~~~~~~~~~     <- C3 patrulla X:144..166 bajo el salto
Y=54 ~~~|[HIER]|~~~~~~~~~~~~~~~~~~~~~~~~~~
Y=57 #####################################
```

---

### 2.4 Recorrido Detallado Sector por Sector (7 Sectores Conectados)

#### Sector 1 (S01): Sala de Despertar — `SALA DE BOMBAS 01 / NIVEL -03`
- **Coordenadas:** `X: 4..34, Y: 49..66` (`30 × 17 tiles` — 1 pantalla).
- **Atmósfera y Narrativa Ambiental:** Homenaje silencioso a *28 Days Later* / *The Walking Dead*. El protagonista despierta tendido sobre una losa de concreto ligeramente elevada en un cuarto de bombas subterráneo semi-inundado (charcos hasta los tobillos, no letales). Tuberías rotas gotean desde la bóveda. Un único haz de luz grisácea desciende por una rejilla metálica en el techo sobre un banco de mantenimiento. Sin diálogos ni ventanas tutoriales.
- **Secuencia Jugable (Enseñanza Espacial Silenciosa):**
  1. **Despertar (`X=8, Y=61`):** El jugador se incorpora; la única fuente de luz atrae la mirada hacia la derecha (`X=14`).
  2. **La Placa y el Nombre (`X=14, Y=61`):** Sobre el banco metálico reposa una placa de tránsito corroída con un clavo. Al interactuar, se activa la secuencia diegética de grabar `[NOMBRE]` en el metal (el nombre pasa a mostrarse en el HUD superior izquierdo).
  3. **Recolección de Equipo (`X=16` y `X=19`):** Junto a la placa se recoge la **Lámpara de Aceite** (al encenderla por primera vez, ilumina el cuarto y revela las tuberías cubiertas de ceniza) y la **Cabilla Forjada** (incrustada en un bloque de concreto agrietado que el protagonista extrae).
  4. **Primera Barrera (`X=25, Y=61`):** Una barricada de madera podrida bloquea el paso hacia la escalera. Dos golpes ligeros o uno cargado con la Cabilla Forjada la astillan (enseña ataque y costo de estamina sin texto).
  5. **Escalón y Salida (`X=28..30`):** Un peldaño de `2 tiles` enseña el salto antes de llegar a la escalera metálica (`X=30, Y=61 → 46`) que asciende hacia el Andén Colapsado.

#### Sector 2 (S02): Andén Colapsado — `ESTACIÓN 04 - SECTOR SUR / NIVEL -02`
- **Coordenadas:** `X: 24..64, Y: 32..49` (`40 × 17 tiles` — 1.33 pantallas).
- **Atmósfera y Señalética:** Bóveda brutalista de concreto acanalado con humedad verdosa, baldosas rotas y rieles hundidos. En la pared del fondo, placa industrial oxidada y fisurada: **`ESTACIÓN 04 - SECTOR SUR`** y cartel metálico torcido **`PROHIBIDO PASAR`**.
- **Elementos Clave:**
  - **Barril de Brasa #1 (`X=36, Y=45`) y Termo de Brasa (`X=35, Y=45`):** El barril está apagado al llegar; justo a su izquierda reposa el **Termo de Brasa** (`item_ember_thermos`, 3 cargas recargables al descansar). Encender el barril con la lámpara desata un resplandor cálido de fuego y fija el punto de retorno principal del Nivel 0 (Hub Central). En la cabina de control rota contigua (`X=48, Y=45`) yace un **Manojo de Llaves Oxidadas** opcional (`key_rusted_keyring`) para abrir la reja de servicio técnico hacia el pasadizo de mantenimiento.
  - **Foreshadowing del Atajo Vertical (`X=40, Y=33`):** Exactamente 4 tiles a la derecha del Barril #1, colgando del techo de la bóveda, cuelga una **Escalera Metálica Plegada** sujeta por un pestillo superior inalcanzable desde abajo. El jugador entiende visualmente que volverá desde arriba.
  - **Primer Vaciado — Escuela Segura de Combate (`X=54, Y=45`):** En el extremo derecho del andén, un **Vaciado en Trance (`V1`)** permanece de pie mirando hacia la vía inundada frente a un reloj de andén detenido, balanceándose en un bucle repetitivo como esperando un tren que jamás llegará.
    - *Enseñanza espacial:* El suelo es plano, ancho (`18 tiles` despejados) y sin pozos mortales. Si el jugador apaga la lámpara (halo `34 px`), puede acercarse y observar el bucle del Vaciado sin provocarlo. Al encenderla o atacar, `V1` reacciona con telegraphs amplios y legibles, permitiendo practicar **golpe ligero, esquive con *i-frames* y parry** a metros del Barril #1.
- **Secreto Iluminable #1 (`S1` — Bóveda del Túnel Oeste, `X: 8..24, Y: 36..49`):**
  - Al oeste del Barril #1 (`X=24`), el túnel está sumido en oscuridad abisal y obstruido por escombros frágiles.
  - **Condición de descubrimiento:** Solo con la **Lámpara ON** (halo `96 px` + cono direccional frontal `152 px / 65°`; rango de revelado de secretos **`112 px` / `7 tiles`**) se distinguen las grietas claras en los escombros (`X=24`) y un resplandor metálico detrás. Al romper la pared (2 golpes cargados o 3 ligeros), el jugador accede a un nicho de mantenimiento inundado donde halla un cadáver junto a un maletín abierto: **Boleto Perforado de la Estación 04** (`lore_punched_ticket`) + **Amuleto de Barro Cocido** (`relic_terracotta_charm`).

#### Sector 3 (S03): El Canal Hondo — `TRAMO FLUVIAL SUR (CORTE TRANSVERSAL)`
- **Coordenadas:** `X: 64..112, Y: 29..58` (`48 × 29 tiles` — 1.6 pantallas de ancho).
- **Atmósfera y Vista Monumental:** Al cruzar el arco derrumbado al este de S02, la pared exterior desaparece. El jugador contempla por primera vez el valle: torres brutalistas de concreto invadidas por vegetación tropical, un viaducto partido, una torre de teleférico con una cabina detenida y la silueta de la montaña norte envuelta en calima gris.
- **Arquitectura del Corte Transversal de Agua:**
  - Bajo el jugador se abre un canal fluvial profundo (`Y: 50..56`, visible en corte transversal con reflejos distorsionados).
  - **Mitad Oeste (`X: 64..84`):** Andamios de madera podrida levantados sobre un vagón de tren semi-sumergido (sus faros frontales aún parpadean débilmente bajo el agua turbia). Incluye un tramo de **4 tablones fracturados (`X: 69..72`)**.
  - **Brecha Central (`X: 84..94`):** Puente de concreto colapsado con **cabillas expuestas** y cables eléctricos colgando sobre un salto obligatorio de `3.5 tiles` (`X: 86 → 90`).
  - **Mitad Este (`X: 94..112`):** Losa firme de concreto (`Y=46`) con escombros y señalética desgastada **`RIESGO DE CRECIDA — CANAL SUR`**.
- **Fauna Fluvial Mutada (Caimán / Baba Pálida):**
  - **`C1` (`X: 74..96, Y=52`):** Baba pálida visible patrullando bajo el agua justo debajo de los tablones podridos y la brecha principal. Si un tablón cede o el jugador falla el salto, `C1` embiste hacia la superficie en `< 0.5 s` (muerte casi segura por mordida/ahogamiento; si se cae cerca del borde con mucha vida, el golpe empuja hacia arriba dejando una ventana límite).
  - **`C2` (`X: 96..111, Y=51`):** Segunda baba acechando junto al muelle este; emerge con borboteo/chapoteo de aviso (`0.45 s` antes de embestir) si el jugador permanece inmóvil en la plataforma baja auxiliar (`X=97, Y=48`) intentando recoger un objeto cebo (**Frasco de Aceite Espeso**).
- **Dilema Táctico Lámpara ON vs. OFF:**
  - **Con Lámpara ON (halo `96 px` + cono frontal `152 px / 65°`):** Revela claramente las grietas húmedas de los **tablones fracturados (`X: 69..72`, rango `128 px`)** y perfila a las babas sumergidas (`144 px`), **PERO** alerta al **Vaciado Vigilante (`V2`, `X=101`)** desde `10–11 tiles` (`160 px`) de distancia, provocando que avance hasta el borde del salto (`X=93`) y ataque justo al aterrizar.
  - **Con Lámpara OFF (halo `34 px`):** El radio de detección de `V2` baja a `4 tiles` (`64 px` de pie; `36 px` agachado), permitiendo cruzar la brecha sin presión e incluso sorprenderlo con un golpe cargado; **PERO** los tablones fracturados se confunden con madera sana en la penumbra.
  - *Solución magistral aprendida sin palabras:* Encender la lámpara para estudiar los tablones y el ritmo de `C1`, apagarla antes del salto, cruzar en sigilo y decidir si combatir o esquivar a `V2`.

#### Sector 4 (S04): Galería de Drenaje y Sifón — `COLECTOR C-1 / NIVEL -02`
- **Coordenadas:** `X: 112..136, Y: 34..51` (`24 × 17 tiles` — 0.8 pantallas).
- **Función de Ritmo:** Tramo de transición corta y tensa (35–45 segundos) que devuelve al jugador a la claustrofobia subterránea antes de la monumental Sala de Compuertas.
- **Diseño de Doble Ruta:**
  - **Ruta Superior (Pasarela Metálica Oxidada, `Y=43`):** Accesible en dos saltos cómodos de `2 tiles` sobre una tubería (`Y=47 → X=115, Y=45 → pasarela Y=43`, con `4 tiles` de altura libre debajo). Permite evitar el agua estancada del suelo y observar desde arriba al enemigo inferior, pero es estrecha y cruje.
  - **Ruta Inferior (Suelo Encharcado, `Y=47`):** Cubierta por charcos poco profundos (`0.90×` velocidad de caminata) que salpican al correr. Al fondo descansa un **Vaciado Gateador (`V3`, `X=125, Y=46`)** semi-oculto entre sombras; custodiando un cuerpo con la **Ficha Metálica de Tránsito** (`relic_transit_token`, **Reliquia** de +12% regeneración de estamina) y una **Pavesa Seca** (`consumable_dry_cinder`).
  - Un salto desde la pasarela superior permite realizar un ataque descendente sobre `V3` si el jugador leyó el espacio con calma.

#### Sector 5 (S05): Sala de Compuertas y Maquinaria Hidráulica — `COMPUERTA HIDRÁULICA B-2 / NIVEL -02 a -01`
- **Coordenadas:** `X: 136..170, Y: 14..58` (`34 × 44 tiles` — 1.15 pantallas de ancho × 2.5 pantallas de alto) + **Pasarela Aérea de Retorno (`X: 38..136, Y: 18..28`)**.
- **Atmósfera:** Cámara vertical monumental (inspirada en la referencia visual 2). Gigantescos engranajes hidráulicos detenidos, ejes metálicos, cadenas colgantes, una reja oxidada sumergida en el corte transversal del agua inferior y muros de concreto macizo con numeración industrial **`COMPUERTA HIDRÁULICA B-2`** y **`NIVEL -01`**.
- **Progresión Vertical (3 Niveles):**
  1. **Base Inundada (`Y=47..56`):** Al entrar desde S04 (`X=136, Y=46`), el jugador salta hacia una losa central parcialmente hundida (`X: 152..157, Y=48`) mientras **Baba Pálida #3 (`C3`)** patrulla debajo (`X: 144..166, Y=51`). En el lado izquierdo (`X=142`) una escalera metálica asciende hacia el nivel medio.
  2. **Nivel Medio (`Y=38`):** Pasarela metálica cruzada de oeste a este (`X: 141..166`) defendida por el **Vaciado Operario #1 (`V4`, `X=153`)** armado con llave inglesa/tubería corta. Requiere gestionar el espacio reducido para no caer al agua inferior (el *parry* aquí brilla enormemente). En el extremo este del nivel medio, junto a una válvula reventada (`X=164, Y=37`), se recoge la **Tubería Pesada** (`weapon_heavy_pipe`, arma contundente pesada). Una segunda escalera en `X=159` asciende al nivel superior.
  3. **Pasarela de Control Superior (`Y=26`):** Defendida por el **Vaciado Operario #2 (`V5`, `X=161`)**. Al derrotarlo, el jugador recoge/acopla el **Volante de Compuerta B-2** (`key_sluice_wheel_b2`, apoyado junto al eje en `X=156, Y=25`) y acciona la **Palanca / Eje de la Compuerta B-2 (`X=158, Y=25`)**, lo cual produce un estruendo metálico que resuena en todo el nivel y ejecuta **dos aperturas simultáneas**:
     - Levanta la compuerta este (`X=169, Y=22..25`) que da paso a **S06 (Vestíbulo del Mini-Jefe)**.
     - Abre la puerta de mantenimiento oeste (`X=136, Y=22..25`) hacia la **Pasarela Aérea de Servicio**.
- **Atajo Vertical Desbloqueable (Cierre del Loop de 3–5 Minutos):**
  - Desde `X=136, Y=25`, el jugador recorre hacia el oeste la **Pasarela Aérea de Servicio (`X: 38..136, Y=26`)**, una viga metálica industrial elevada (sin enemigos; vista panorámica elevada de las bóvedas y el cielo gris sobre el Canal Hondo).
  - Al llegar al extremo oeste (`X=40, Y=26`), el jugador patea/desbloquea la **Escalera Colgante de Servicio**, que cae con sonido metálico hasta `(40, 45)` **justo al lado del Barril de Brasa #1 en S02**.
  - **Impacto en el pacing:** El loop completo (Barril #1 → S03 → S04 → S05 → Atajo → Barril #1) cierra en **3 min 50 s – 4 min 40 s**. Tras abrirlo, el trayecto de retorno (*runback*) a `96 px/s` (`6.0 t/s`) y escalera a `56 px/s` (`3.5 t/s`) desde Barril #1 hasta el Mini-Jefe toma apenas **28–32 segundos** sin enemigos obligatorios.
- **Secreto Iluminable #2 (`S2` — Nicho del Eje Norte, `X: 170..186, Y: 11..21`):**
  - En la esquina noreste superior de S05 (`X: 164..170, Y: 19..26`), detrás de un engranaje gigante en sombra absoluta, las vigas de apoyo metálicas **son completamente invisibles** con la lámpara apagada (el jugador ni siquiera percibe un camino).
  - **Condición de descubrimiento:** Encender la **Lámpara ON** (halo `96 px` + cono `152 px`, revelado de secretos `112 px`) en la Pasarela de Control proyecta reflejos metálicos sobre **3 vigas escalonadas con saltos cómodos de `2 tiles` (`≤ 3 tiles`)**: Pasarela `Y=26` → Viga 1 `(164, 24)` → Viga 2 `(167, 22)` → Viga 3 `(169, 20)` → Nicho `(170..186, Y=19)` sobre el techo de S06.
  - **Recompensa de alto valor:** **Machete Mellado** (`weapon_notched_machete`, arma alternativa más rápida y cortante frente a la Cabilla Forjada) + **Casete Fundido** (`lore_melted_cassette`, objeto clave de lore sobre el último día del valle).

#### Sector 6 (S06): Vestíbulo del Andén Sumergido — `ACCESO COMPUERTA NORTE / NIVEL -01`
- **Coordenadas:** `X: 170..194, Y: 22..41` (`24 × 19 tiles` — 0.8 pantallas).
- **Función de Pacing y Atmósfera:** Sala de descompresión silenciosa sin enemigos (clásica antesala de jefe de *Dark Souls III*). El jugador desciende una escalinata monumental de concreto (`Y: 26 → 37`) flanqueada por marcas profundas de arrastre metálico y muros fisurados.
- **Narrativa Ambiental:** A mitad de la escalinata (`X=182, Y=33`) yace un antiguo operario apoyado contra la pared; al examinarlo se recoge la **Nota del Turno Final** (lore ambiental que insinúa la tragedia del Maquinista que intentó contener la inundación y fue consumido por la Calima).
- **Umbral de Jefe (`X=194, Y=37`):** Un arco monumental parcialmente cubierto por una cortina baja de ceniza gris flotante y aire frío. Un cartel metálico medio caído advierte: **`COMPUERTA MAESTRA NORTE — SALIDA DE EMERGENCIA`**.

#### Sector 7 (S07): Arena del Primer Mini-Jefe — `ANDÉN SUMERGIDO / COMPUERTA MAESTRA NORTE`
- **Coordenadas:** `X: 194..240, Y: 18..42` (`46 × 24 tiles` — 1.5 pantallas de ancho × 1.4 pantallas de alto).
- **Mini-Jefe:** **El Maquinista del Andén Sumergido** *(Guardián de la Compuerta; sprite `96×96 px`, ver `docs/02-lore-bible.md`)*. Operario colosal corrompido por la ceniza, blandiendo su llave de compuerta pesada y un farol roto que gotea fuego ceniciento.
- **Geometría de Arena:**
  - **Área combatible:** `38 tiles` planos (`X: 196..234, Y=37`), lo suficientemente amplia para leer ataques de barrido y esquivar con dos pulgares sin quedar acorralado en el borde de la pantalla.
  - **Iluminación Dramática:** Un boquete circular colapsado en la bóveda central (`X: 210..222, Y=18`) deja caer un cono de luz fría gris-azulada y lluvia fina sobre el centro de la arena, mientras los extremos izquierdo y derecho permanecen en penumbra densa (invitando a decidir si mantener la Lámpara ON para ver bordes y charcos o combatir bajo la luz del boquete).
  - **2 Charcos Poco Profundos (`X: 202..206` y `X: 226..230`, `Y=37`):** No son letales; salpican violentamente con cada paso o impacto pesado y ralentizan un 10% la caminata normal (sin afectar el *dodge roll*), sirviendo como referencia espacial táctil y auditiva.
  - **2 Pilares Estructurales Destructibles (`X=208` y `X=224`):** Actúan en plano semi-frontal/ambiental; en la Fase 1 bloquean visualmente proyectiles de escombros y marcan distancias de carga, y en la **Fase 2** (`≤ 50% HP`) los golpes sísmicos del Maquinista los resquebrajan y derrumban, ampliando la arena y cambiando la silueta de la luz.
  - **Bloqueo de Arena:** Al cruzar `X=199`, una compuerta de barrotes hidráulicos cae en `X=195` (sellando la retirada hasta la victoria o muerte; en caso de muerte, la **Marca de Ceniza** queda dentro de la arena y el jugador revive en el Barril #1 a solo `28–32 s` por el atajo).
- **Resolución y Salida hacia Nivel 1:**
  - Al derrotar al Maquinista, la luz del boquete se aclara levemente y la compuerta norte se abre.
  - **Barril de Brasa #2 (`X=232, Y=36`):** Se habilita al fondo este de la arena (patrón clásico de *Dark Souls III*: recompensa inmediata tras jefe).
  - **Pétalo de Orquídea de Ceniza (`X=234, Y=36`):** Crece en una grieta húmeda bañada por la luz exterior justo antes del montacargas (`consumable_ash_orchid_petal`).
  - **Acceso al Nivel 1 (`X: 235..239, Y=0..37`):** Montacargas industrial reactivado / escalinata de emergencia señalizada como **`SALIDA — NIVEL 00: SUPERFICIE`**, que asciende hacia **El Valle de Concreto y Ladrillo**.

---

## 3. Tabla de Pacing Móvil y Densidad de Encuentros

### 3.1 Verificación de Ritmo de Sesiones Móviles (Objetivo: 3 a 5 Minutos)

El diseño de Nivel 0 se divide en **3 bloques jugables naturales** pensados para sesiones cortas en teléfono, garantizando que **ningún tramo de riesgo entre Barril de Brasa y punto seguro/atajo supere los 5 minutos**:

| Tramo / Sesión | Recorrido | Duración Estimada | Objetivo de Tensión y Pacing | Cumple 3–5 min |
| :--- | :--- | :--- | :--- | :--- |
| **Intro (Tutorial Silencioso)** | S01 (Despertar + Nombre + Equipo) → S02 (Barril #1) | **1 min 15 s – 1 min 45 s** | Inmersión inmediata, grabar `[NOMBRE]`, romper primera barrera, encender Barril #1. | Pre-loop (Onboarding) |
| **Sesión 1 — Loop de Exploración y Atajo** | **Barril #1 (S02)** → Primer Vaciado → S03 Canal Hondo → S04 Galería → S05 Sala de Compuertas → Palanca B-2 → **Atajo Vertical de vuelta a Barril #1** *(+1 secreto opcional)* | **3 min 50 s – 4 min 40 s** | Máxima tensión exploratoria: combate seguro → plataforma sobre agua/babas + dilema Lámpara ON/OFF → ascenso vertical → catarsis al desplegar escalera al Barril #1. | **Sí (Objetivo exacto)** |
| **Sesión 2 — Asalto al Mini-Jefe y Ascenso** | **Barril #1 (S02)** → Atajo Vertical (`28–32 s`) → S06 Vestíbulo → **S07 Combate Mini-Jefe** → **Barril #2** y Montacargas a Nivel 1 | **3 min 20 s – 4 min 50 s** | *Runback* limpio y sin fricción (`28–32 s`), lectura ambiental en S06 y combate de 2 fases (2.5–4 min) con recompensa de hoguera y apertura del mundo exterior. | **Sí (Objetivo exacto)** |

> **Nota sobre reintentos del Mini-Jefe:** Si el jugador muere en S07, cada nuevo intento dura `~30 s (runback) + 2–3 min (combate)` = **2.5 a 3.5 minutos**, ideal para intentar en transporte o pausas cortas sin frustración por repetir el Canal Hondo.

---

### 3.2 Tabla Maestra de Encuentros, Peligros, Objetos y Barriles

| Sector | Coordenadas `(X, Y)` | Tipo | Entidad / Elemento | Comportamiento / Función Exacta |
| :--- | :--- | :--- | :--- | :--- |
| **S01** | `(8, 61)` | Spawn | Inicio del Protagonista | Despierta tumbado en losa seca rodeada de charco |
| **S01** | `(14, 61)` | Interacción | Banco con Placa Metálica | Secuencia diegética de grabar `[NOMBRE]` con clavo |
| **S01** | `(16, 61)` | Pickup | **Lámpara de Aceite** | Habilita mecánica ON/OFF y revela el entorno oscuro |
| **S01** | `(19, 61)` | Pickup | **Cabilla Forjada** | Arma contundente inicial (extraída de concreto) |
| **S01** | `(25, 61)` | Obstáculo | Barricada de madera podrida | Rompible (2 golpes ligeros o 1 cargado) |
| **S02** | `(35, 45)` | Pickup | **Termo de Brasa** (`item_ember_thermos`) | Consumible principal de curación (3 cargas, recarga en Barril) |
| **S02** | `(36, 45)` | **Barril #1** | **Barril de Brasa #1** | Hub central del Nivel 0 (apagado al llegar) |
| **S02** | `(40, 33..45)` | Atajo | Escalera Colgante de Servicio | Bloqueada arriba; se despliega desde S05-Atajo |
| **S02** | `(48, 45)` | Pickup (Opc.) | **Manojo de Llaves Oxidadas** (`key_rusted_keyring`) | Cabina de control rota; abre reja lateral de servicio técnico |
| **S02** | `(54, 45)` | Enemigo | **Vaciado en Trance (`V1`)** | FSM inicial: `TranceLoop` (espera tren). Enseña combate/parry |
| **S02-S1** | `(24, 42..45)` | Secreto #1 | Muro de escombros en penumbra | Grietas visibles solo con **Lámpara ON** (`112 px`); rompible |
| **S02-S1** | `(13, 45)` | Pickup (S1) | **Boleto Perforado Est. 04** + **Amuleto de Barro Cocido** | Lore (`lore_punched_ticket`) + Reliquia (`relic_terracotta_charm`) |
| **S03** | `(69..72, 46)` | Peligro | 4 Tablones Fracturados | Visibles solo con **Lámpara ON** (`128 px`); ceden tras `0.45 s` |
| **S03** | `(74..96, 52)` | Fauna | **Baba Pálida #1 (`C1`)** | FSM: `SubmergedPatrol` bajo tablones y brecha de `3.5 tiles` |
| **S03** | `(97, 48)` | Pickup Cebo | **Frasco de Aceite Espeso** (`consumable_thick_oil`) | Buff de fuego 25 s; riesgo de emboscada de `C2` (`0.45 s` aviso) |
| **S03** | `(96..111, 51)` | Fauna | **Baba Pálida #2 (`C2`)** | FSM: `SurfaceAmbush` si el jugador tarda en `(97, 48)` |
| **S03** | `(101, 45)` | Enemigo | **Vaciado Vigilante (`V2`)** | Aggro `10–11 tiles` (`160 px`) Lámpara ON vs `4 tiles` (`64 px`) OFF |
| **S04** | `(125, 46)` | Enemigo | **Vaciado Gateador (`V3`)** | Semi-oculto en charcos; vulnerable a ataque aéreo desde pasarela |
| **S04** | `(130, 46)` | Pickup | **Ficha Metálica de Tránsito** + **Pavesa Seca** | **Reliquia** (`relic_transit_token`, +12% regen estamina) + Consumible (`consumable_dry_cinder`) |
| **S05** | `(144..166, 51)` | Fauna | **Baba Pálida #3 (`C3`)** | Patrulla bajo la losa central `(152..157, 48)` |
| **S05** | `(153, 37)` | Enemigo | **Vaciado Operario #1 (`V4`)** | Patrulla pasarela media estrecha; castiga spam de ataques |
| **S05** | `(164, 37)` | Pickup | **Tubería Pesada** (`weapon_heavy_pipe`) | Arma contundente pesada junto a válvula reventada (Nivel Medio) |
| **S05** | `(161, 25)` | Enemigo | **Vaciado Operario #2 (`V5`)** | Custodia la Pasarela de Control y la Compuerta B-2 |
| **S05** | `(156, 25)` | Pickup Llave | **Volante de Compuerta B-2** (`key_sluice_wheel_b2`) | Acoplable al instante en el eje de `(158, 25)` sin desvío |
| **S05** | `(158, 25)` | Mecanismo | **Eje / Palanca Compuerta B-2** | Abre acceso este a S06 y puerta oeste a Pasarela de Atajo |
| **S05-S2** | `(164..170, 20..24)` | Secreto #2 | 3 vigas ocultas (`Y=24, 22, 20`) | Plataformas (`ΔY=2t`) revelables solo con **Lámpara ON** (`112 px`) |
| **S05-S2** | `(180, 18)` | Pickup (S2) | **Machete Mellado** + **Casete Fundido** | Arma ligera (`weapon_notched_machete`) + Lore (`lore_melted_cassette`) |
| **S06** | `(182, 33)` | Pickup Lore | **Nota del Turno Final** | Cadáver de operario; anticipa al Mini-Jefe |
| **S07** | `(208, 37)` / `(224, 37)` | Entorno | 2 Pilares Destructibles | Cobertura/referencia en Fase 1; destruibles en Fase 2 |
| **S07** | `(218, 36)` | **Mini-Jefe** | **El Maquinista del Andén Sumergido** | Combate de 2 fases (`50% HP`); arena sellada en `X=195` al cruzar `X=199` |
| **S07** | `(232, 36)` | **Barril #2** | **Barril de Brasa #2** | Se habilita al derrotar al Maquinista |
| **S07** | `(234, 36)` | Pickup | **Pétalo de Orquídea de Ceniza** (`consumable_ash_orchid_petal`) | En grieta iluminada junto al ascenso de salida |
| **S07** | `(236, 36)` | Salida | **Montacargas a Nivel 1** | Desbloqueado al vencer; asciende a *El Valle de Concreto y Ladrillo* |

**Resumen de Densidad del Nivel 0:**
- **Enemigos estándar:** 5 Vaciados (1 Trance, 1 Vigilante, 1 Gateador, 2 Operarios).
- **Fauna fluvial:** 3 Babas Pálidas sumergidas.
- **Mini-Jefe:** 1 (El Maquinista del Andén Sumergido).
- **Barriles de Brasa:** 2 (Hub en S02 + Recompensa post-jefe en S07).
- **Atajos verticales:** 1 principal (Escalera S05 → S02) + 1 pre-preparado para Nivel 1 (techo de S05).
- **Secretos iluminables:** 2 (`S1` Bóveda Oeste y `S2` Nicho del Eje Norte).

---

## 4. Especificación de Datos de Nivel (para Hito 2 — Greybox)

Para que el equipo de programación construya el Greybox del Hito 2 sin ambigüedades (tanto si se implementa en **Phaser 3 + TypeScript** leyendo JSON/Tiled `.tmj` como en **Godot 4** importando TileMaps), el Nivel 0 se estructura en **9 capas estandarizadas** y un esquema JSON determinista.

### 4.1 Contrato de Capas de Colisión y Lógica

| Orden | Nombre de Capa | Tipo | Colisión / Física | Comportamiento Técnico Requerido |
| :--- | :--- | :--- | :--- | :--- |
| `0` | `layer_bg_parallax` | Visual / Metadata | Ninguna | Define zonas de cielo abierto (`open_sky: true` en S03 y S07) para activar parallax de torres brutalistas y montaña. |
| `1` | `layer_solids` | Tilemap | AABB Sólido (`SOLID`) | Paredes, techos y suelos de concreto. Bloquea proyectiles, luz de lámpara (opcional/raycast) y movimiento. |
| `2` | `layer_oneway_platforms` | Tilemap | Top-Only (`ONE_WAY`) | Andamios de madera y pasarelas metálicas. Permite atravesar desde abajo; bajar con `Abajo + Salto`. |
| `3` | `layer_breakable_planks` | Objetos / Tiles | Top-Only Dinámico | Atributo `requires_lamp_reveal: true`. Con Lámpara ON cambia de sprite normal a grieta húmeda; al pisar inicia `collapse_delay_ms: 450`, cae al agua y se regenera al descansar en Barril. |
| `4` | `layer_ladders` | Rectángulos | Trigger Escalable (`LADDER`) | Ancho `1 tile` (`16 px`). Soporta propiedad `is_shortcut: true` y `deployed: false` (se activa mediante `shortcut_id`). |
| `5` | `layer_water` | Rectángulos | Trigger de Fluido (`WATER`) | Dos variantes obligatorias vía `water_type`: `"shallow"` (efecto visual/sonoro + `speed_mult: 0.9`, no letal) y `"deep_lethal"` (corte transversal + daño letal / dispara `SurfaceAmbush` de fauna asignada). |
| `6` | `layer_darkness_secrets` | Polígonos / Objetos | Trigger / Sólido Oculto | Tres subtipos: `dark_zone` (override de luz ambiental a `0.05`), `lamp_reveal_platform` (colisión o visibilidad revelada al tocar el cono de lámpara) y `breakable_secret_wall` (HP `2`, grieta visible solo bajo luz). |
| `7` | `layer_entities` | Puntos / Objetos | Instanciación | Spawners exactos de Jugador, Barriles, Vaciados, Babas (con `patrol_min_x`/`patrol_max_x`), Mini-Jefe, Palancas y Pickups. |
| `8` | `layer_triggers` | Rectángulos | Overlap / Evento | Límites de cámara por sala (`camera_bounds`), reverberación de audio (`reverb_zone`), cierre de arena de jefe (`boss_lock`), narrativa silenciosa y salida a Nivel 1. |

---

### 4.2 Esquema JSON de Referencia (`level-00-bovedas.json`)

Este fragmento muestra el contrato exacto que el loader del Hito 2 debe consumir (coordenadas en tiles `16×16 px`, origen superior izquierdo, IDs canónicos sincronizados con `01`, `02` y `06`):

```json
{
  "levelId": "level_00_bovedas",
  "displayName": "Las Bóvedas del Río",
  "tileSize": 16,
  "gridWidth": 244,
  "gridHeight": 68,
  "cameraViewportTiles": { "width": 30, "height": 17 },
  "ambientDefaults": {
    "darknessAlpha": 0.88,
    "ashParticleDensity": "medium",
    "audioReverbPreset": "subterranean_wet"
  },
  "rooms": [
    {
      "id": "S01_sala_despertar",
      "signage": "SALA DE BOMBAS 01 — NIVEL -03",
      "boundsTiles": { "x": 4, "y": 49, "w": 30, "h": 17 },
      "openSkyParallax": false,
      "audioZone": "awakening"
    },
    {
      "id": "S02_anden_colapsado",
      "signage": "ESTACIÓN 04 - SECTOR SUR",
      "boundsTiles": { "x": 24, "y": 32, "w": 40, "h": 17 },
      "openSkyParallax": false,
      "audioZone": "platform"
    },
    {
      "id": "S03_canal_hondo",
      "signage": "RIESGO DE CRECIDA — CANAL SUR",
      "boundsTiles": { "x": 64, "y": 29, "w": 48, "h": 29 },
      "openSkyParallax": true,
      "audioZone": "canal"
    },
    {
      "id": "S04_galeria_drenaje",
      "signage": "COLECTOR C-1 — NIVEL -02",
      "boundsTiles": { "x": 112, "y": 34, "w": 24, "h": 17 },
      "openSkyParallax": false,
      "audioZone": "sluice"
    },
    {
      "id": "S05_sala_compuertas",
      "signage": "COMPUERTA HIDRÁULICA B-2",
      "boundsTiles": { "x": 136, "y": 14, "w": 34, "h": 44 },
      "openSkyParallax": false,
      "audioZone": "sluice"
    },
    {
      "id": "S06_vestibulo_norte",
      "signage": "ACCESO COMPUERTA NORTE — NIVEL -01",
      "boundsTiles": { "x": 170, "y": 22, "w": 24, "h": 19 },
      "openSkyParallax": false,
      "audioZone": "sluice"
    },
    {
      "id": "S07_arena_minijefe",
      "signage": "COMPUERTA MAESTRA NORTE",
      "boundsTiles": { "x": 194, "y": 18, "w": 46, "h": 24 },
      "openSkyParallax": true,
      "audioZone": "boss_arena"
    }
  ],
  "waterZones": [
    {
      "id": "water_s01_shallow",
      "waterType": "shallow",
      "boundsTiles": { "x": 4, "y": 61, "w": 24, "h": 1 },
      "walkSpeedMultiplier": 0.9,
      "splashNoiseRadiusTiles": 5
    },
    {
      "id": "water_s03_canal_deep",
      "waterType": "deep_lethal",
      "boundsTiles": { "x": 64, "y": 50, "w": 48, "h": 7 },
      "crossSectionVisible": true,
      "linkedFaunaIds": ["baba_c1", "baba_c2"]
    }
  ],
  "breakablePlanks": [
    {
      "id": "plank_s03_a",
      "tilePos": { "x": 69, "y": 46 },
      "widthTiles": 4,
      "requiresLampForCrackTell": true,
      "collapseDelayMs": 450,
      "respawnOnBarrelRest": true
    }
  ],
  "ladders": [
    {
      "id": "ladder_s01_to_s02",
      "tilePos": { "x": 30, "y": 46 },
      "heightTiles": 16,
      "isShortcut": false,
      "deployedByDefault": true
    },
    {
      "id": "shortcut_ladder_s05_to_s02",
      "tilePos": { "x": 40, "y": 26 },
      "heightTiles": 20,
      "isShortcut": true,
      "deployedByDefault": false,
      "persistFlag": "l0_shortcut_s02_ladder_deployed"
    }
  ],
  "darknessAndSecrets": [
    {
      "id": "secret_s01_boveda_oeste",
      "type": "breakable_secret_wall",
      "tilePos": { "x": 24, "y": 42 },
      "sizeTiles": { "w": 1, "h": 4 },
      "hitsRequired": 2,
      "crackVisibleOnlyWithLamp": true,
      "persistFlag": "l0_secret_s1_opened"
    },
    {
      "id": "secret_s02_vigas_eje_norte",
      "type": "lamp_reveal_platform",
      "platforms": [
        { "x": 164, "y": 24, "w": 2 },
        { "x": 167, "y": 22, "w": 2 },
        { "x": 169, "y": 20, "w": 2 }
      ],
      "visibleOnlyInLampRadiusPx": 112
    }
  ],
  "entities": {
    "playerSpawn": { "x": 8, "y": 61, "initialState": "WakingUp" },
    "barrels": [
      { "id": "barrel_l0_01", "roomId": "S02_anden_colapsado", "tilePos": { "x": 36, "y": 45 }, "litByDefault": false },
      { "id": "barrel_l0_02", "roomId": "S07_arena_minijefe", "tilePos": { "x": 232, "y": 36 }, "litByDefault": false, "unlockRequiresBossDefeated": "boss_maquinista_anden" }
    ],
    "enemies": [
      {
        "id": "vaciado_v1_trance",
        "archetype": "vaciado_estandar",
        "tilePos": { "x": 54, "y": 45 },
        "initialFsmState": "TranceLoop",
        "aggroRadiusTiles": { "lampOn": 9, "lampOff": 3 }
      },
      {
        "id": "vaciado_v2_vigilante",
        "archetype": "vaciado_vigilante",
        "tilePos": { "x": 101, "y": 45 },
        "patrolRangeTiles": [96, 108],
        "aggroRadiusTiles": { "lampOn": 11, "lampOff": 4 }
      },
      {
        "id": "baba_c1",
        "archetype": "fauna_baba_palida",
        "tilePos": { "x": 84, "y": 52 },
        "patrolRangeTiles": [74, 96],
        "ambushTriggerHeightTiles": 4
      },
      {
        "id": "boss_maquinista_anden",
        "archetype": "miniboss_maquinista",
        "tilePos": { "x": 218, "y": 36 },
        "arenaBoundsTiles": { "x": 195, "y": 18, "w": 44, "h": 24 },
        "phase2HpThreshold": 0.5
      }
    ],
    "interactables": [
      { "id": "intro_name_plate", "type": "carve_name_sequence", "itemIds": ["item_engraved_tag"], "tilePos": { "x": 14, "y": 61 } },
      { "id": "pickup_lamp", "type": "item_pickup", "itemIds": ["item_oil_lamp"], "tilePos": { "x": 16, "y": 61 } },
      { "id": "pickup_cabilla", "type": "item_pickup", "itemIds": ["weapon_forged_rebar"], "tilePos": { "x": 19, "y": 61 } },
      { "id": "pickup_termo", "type": "item_pickup", "itemIds": ["item_ember_thermos"], "tilePos": { "x": 35, "y": 45 } },
      { "id": "pickup_llaves_oxidadas", "type": "item_pickup", "itemIds": ["key_rusted_keyring"], "tilePos": { "x": 48, "y": 45 } },
      { "id": "pickup_secret_1", "type": "item_pickup", "itemIds": ["lore_punched_ticket", "relic_terracotta_charm"], "tilePos": { "x": 13, "y": 45 } },
      { "id": "pickup_aceite_s03", "type": "item_pickup", "itemIds": ["consumable_thick_oil"], "tilePos": { "x": 97, "y": 48 } },
      { "id": "pickup_ficha_s04", "type": "item_pickup", "itemIds": ["relic_transit_token", "consumable_dry_cinder"], "tilePos": { "x": 130, "y": 46 } },
      { "id": "pickup_tuberia_s05", "type": "item_pickup", "itemIds": ["weapon_heavy_pipe"], "tilePos": { "x": 164, "y": 37 } },
      { "id": "pickup_volante_b2", "type": "item_pickup", "itemIds": ["key_sluice_wheel_b2"], "tilePos": { "x": 156, "y": 25 } },
      {
        "id": "lever_compuerta_b2",
        "type": "lever",
        "tilePos": { "x": 158, "y": 25 },
        "requiresItemId": "key_sluice_wheel_b2",
        "triggers": ["open_gate_s06", "open_door_service_bridge"],
        "persistFlag": "l0_compuerta_b2_open"
      },
      { "id": "pickup_secret_2", "type": "item_pickup", "itemIds": ["weapon_notched_machete", "lore_melted_cassette"], "tilePos": { "x": 180, "y": 18 } },
      { "id": "pickup_orquidea_s07", "type": "item_pickup", "itemIds": ["consumable_ash_orchid_petal"], "tilePos": { "x": 234, "y": 36 } }
    ]
  },
  "triggers": [
    {
      "id": "trig_boss_lock",
      "type": "boss_arena_lock",
      "boundsTiles": { "x": 199, "y": 30, "w": 2, "h": 8 },
      "gateTilePos": { "x": 195, "y": 31, "h": 6 },
      "bossId": "boss_maquinista_anden",
      "musicCue": "boss_maquinista_phase1"
    },
    {
      "id": "trig_exit_to_level_1",
      "type": "level_transition",
      "boundsTiles": { "x": 235, "y": 31, "w": 4, "h": 6 },
      "targetLevelId": "level_1_valle_concreto_ladrillo",
      "requiresBossDefeated": "boss_maquinista_anden"
    }
  ]
}
```

### 4.3 Checklist de Validación para el Greybox (Hito 2)
Antes de pasar al pase atmosférico (Hito 3), el Greybox del Nivel 0 debe verificar:
- [ ] Todos los saltos de S01–S05 son superables cómodamente con pulgares en pantalla de 6" (sin pixel-perfect jumps).
- [ ] El dilema Lámpara ON vs. OFF en **S03 (El Canal Hondo)** funciona: los tablones fracturados son legibles con luz y peligrosos sin ella, y el aggro de `V2` varía de `11 tiles` a `4 tiles`.
- [ ] Desplegar la **Escalera Colgante de Servicio (`X=40`)** persiste en el guardado JSON y reduce el *runback* desde el Barril #1 hasta S07 a **28–32 segundos** (`96 px/s` carrera, `56 px/s` escalera).
- [ ] El recorrido completo de Exploración (S02 → S03 → S04 → S05 → Atajo → S02) cronometrado en pruebas reales se mantiene estrictamente dentro de **3 a 5 minutos**.
- [ ] Toda la señalética temporal del Greybox respeta la regla de **cero marcas reales y cero referencias políticas**.
