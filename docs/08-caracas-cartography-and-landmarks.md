# Ceniza en el Valle — Cartografía de Caracas y Hitos Reconocibles

> **Documento:** `docs/08-caracas-cartography-and-landmarks.md`  
> **Rol:** Cartógrafo de Caracas (`caracas-cartographer`)  
> **Alcance:** Guía cartográfica y visual de la topografía, siluetas urbanas y arquitectura caraqueña a lo largo de los 4 niveles verticales (*Nivel 0 → Nivel 3*), matriz de visibilidad por sector del Nivel 0 y protocolo estricto de reconocimiento sin marcas ni política.  
> **Resolución de referencia:** `480 × 270 px` (base 16:9) hasta `600 × 270 px` (ultrawide móvil 20:9), `imageSmoothingEnabled = false`, 100% fiel a `src/rendering/Palette.ts`.

---

## 1. Regla Inquebrantable #1: Reconocimiento Puro por Geometría y Topografía

*Ceniza en el Valle* debe producir en cualquier habitante o conocedor de Caracas una reacción instantánea: **«sé exactamente dónde estoy en el valle»**, sin mostrar jamás un solo logotipo, nombre real de estación, sigla comercial, bandera o referencia política.

El reconocimiento se logra exclusivamente mediante **seis pilares topográficos y arquitectónicos reales**:

| # | Pilar Caraqueño | Rasgos Geométricos Inconfundibles en Pixel Art | Regla de Aduana (Cero Marcas / Cero Política) |
| :-: | :--- | :--- | :--- |
| **1** | **La Cordillera del Norte** *(silueta real de la Silla de Caracas / Ávila)* | Perfil montañoso asimétrico inconfundible: flanco oeste ascendente hacia el **Pico Occidental**, amplia depresión cóncava central (**La Silla**), ascenso abrupto al **Pico Oriental** más alto y laderas estriadas por quebradas profundas cargadas de niebla. En la cresta alta, la **silueta del hotel cilíndrico abandonado** con su tambor vertical acanalado y pequeña antena. | Sin nombres geográficos en pantalla ni letreros turísticos; solo la curva real de la montaña y el volumen geométrico del cilindro en la niebla. |
| **2** | **Sistema de Teleférico Detenido** | Torres metálicas reticuladas en celosía escalando la ladera norte con crucetas y poleas superiores; cables gruesos en catenaria cruzando el cielo brumoso de lado a lado; cabinas suspendidas inmóviles sobre el abismo. | Cabinas en silueta oscura y concreto/óxido sin emblemas, números reales ni colores partidistas. |
| **3** | **El Canal Fluvial Profundo** *(río canalizado del valle)* | Taludes trapezoidales de concreto armado húmedo, barandas y mallas ciclón oxidadas en el coronamiento, compuertas de drenaje, descarga de colectores y pasarelas metálicas oxidadas en celosía cruzando de orilla a orilla. | Señalética estrictamente industrial y ficcionalizada (`RIESGO DE CRECIDA`, `COMPUERTA B-2`, `COLECTOR C-1`). |
| **4** | **Viaductos y Distribuidores Brutalistas** | Autopistas elevadas en curvas amplias de hormigón armado sobre pilares altos acanalados en T; juntas de dilatación vencidas, secciones fracturadas por la Fractura Sísmica y vigas partidas con **cabillas de acero expuestas**. | Cero vallas publicitarias, cero señalización vial con nombres de parroquias o autopistas reales. |
| **5** | **Torres Brutalistas Gemelas, Superbloques y Laderas de Ladrillo Rojo** | Par de torres altas de concreto con **costillas estructurales verticales**, pisos técnicos hundidos, retícula densa de ventanas huecas y **pasarela aérea** entre ambas; flanqueadas por superbloques modernos con vegetación tropical colgando de balcones rotos y **barrios escalonados de ladrillo rojo** trepando la falda de la montaña con techos de zinc, escalinatas estrechas de concreto y tanques cilíndricos de agua en azoteas. | Cero logos en las azoteas, cero murales políticos, cero luces de neón comerciales; todas las ventanas son huecos vacíos en penumbra (`ABYSS_VOID` / `TUNNEL_SHADOW`). |
| **6** | **Subsuelo de Tránsito** | Túneles abovedados de concreto armado con pilares estructurales masivos, pisos de baldosa desgastada y agrietada, rieles inundados, vagón descarrilado sumergido y señalética metálica corroída. | Únicamente nomenclatura ficcionalizada del universo del juego (`ESTACIÓN 04 - SUR`, `NIVEL -02`, `COMPUERTA B-2`, `U-042`, `SALIDA — NIVEL 00`). |

---

## 2. Cartografía Vertical del Valle (Niveles 0 → 1 → 2 → 3)

El mundo está organizado como un **corte transversal sur–norte** que asciende desde las entrañas hidráulicas bajo el lecho del río canalizado hasta la cresta helada de la cordillera norte.

```text
  ALTITUD         NIVEL CANÓNICO                         SILUETAS Y ARQUITECTURA DOMINANTE
  ─────────────────────────────────────────────────────────────────────────────────────────────
  +1.100 m   [NIVEL 3: LA CUMBRE DE NIEBLA]              Hotel cilíndrico abandonado en la cresta,
                  ▲                                      estación superior del teleférico, torres
                  │ (Torre de Teleférico #02 / Cables)   reticuladas en el abismo, niebla fría.
  +180 m     [NIVEL 2: LA ESPIRAL DE HORMIGÓN]           Rampas vehiculares helicoidales de concreto
                  ▲                                      bruto sobre la colina central, contrapesos,
                  │ (Viaducto Partido / Escalinata)      pasarelas colgantes y hormigón ciclópeo.
  +0 m       [NIVEL 1: EL VALLE DE CONCRETO Y LADRILLO]  Base de las Torres Brutalistas Gemelas,
                  ▲                                      superbloques invadidos por helechos, barrios
                  │ (Montacargas / Salida Nivel 00)      de ladrillo rojo en ladera, distribuidor curvo.
  -30 a -5 m [NIVEL 0: LAS BÓVEDAS DEL RÍO]              Subsuelo de tránsito (Estación 04 - Sur),
                                                         bóvedas inundadas, Canal Hondo a cielo abierto,
                                                         compuertas hidráulicas y Andén Sumergido.
```

### 2.1 Nivel 0 — *Las Bóvedas del Río* (`-30 m` a `-5 m`)
- **Identidad espacial:** Las entrañas húmedas bajo el valle. Combina la claustrofobia del subsuelo ferroviario y los colectores pluviales con **dos grandes aperturas monumentales a cielo abierto** (`S03 El Canal Hondo` y `S07 Andén Sumergido`) que permiten leer toda la geografía vertical de Caracas desde los primeros minutos.
- **Elementos de primer y medio plano:** Bóvedas de concreto acanalado, baldosas cuarteadas, vagón `U-042` semihundido, andamios de obra sobre taludes del canal, compuertas hidráulicas y escaleras de servicio.
- **Anticipación (*Foreshadowing*):** Al cruzar S03, el jugador ve en el fondo el destino completo de su peregrinación: el viaducto y la pasarela peatonal (Nivel 1), las torres gemelas y la colina (Nivel 1–2), y la cordillera norte con el teleférico detenido y el hotel cilíndrico (Nivel 3).

### 2.2 Nivel 1 — *El Valle de Concreto y Ladrillo* (`+0 m` superficie)
- **Identidad espacial:** La planicie urbana partida por la Fractura Sísmica. Aquí el jugador camina directamente sobre los elementos que antes solo vio como siluetas en las capas 3 y 4 del parallax.
- **Hitos transitables:**
  - **Pasarelas peatonales de celosía metálica oxidada** cruzando sobre avenidas inundadas de ceniza y el borde superior del canal fluvial.
  - **Distribuidores y viaductos curvos partidos**, cuyas rampas sirven de puentes tácticos con tramos de cabillas expuestas.
  - **Laderas de barrios escalonados de ladrillo rojo**, con callejones estrechos, escalinatas empinadas de concreto, techos de zinc que crujen bajo las pisadas y tanques de agua usados como cobertura.
  - **Plazas de los Superbloques y atrio de las Torres Gemelas**, donde raíces tropicales estranguladoras y helechos rompen el concreto armado.

### 2.3 Nivel 2 — *La Espiral de Hormigón* (`+180 m` colina central)
- **Identidad espacial:** Ascenso brutalista monumental por una colina de concreto armado envuelta en rampas vehiculares en espiral.
- **Hitos visuales en el horizonte:** Desde las terrazas abiertas de la espiral, las Torres Gemelas y los barrios de ladrillo quedan por debajo de la línea de horizonte, envueltos en un mar de **Calima Negra**, mientras la Cordillera del Norte y las torres metálicas del teleférico dominan por completo el cielo superior.

### 2.4 Nivel 3 — *La Cumbre de Niebla* (`+1.100 m` cresta norte)
- **Identidad espacial:** El techo frío y silencioso del valle. El jugador asciende a través de los cables y torres reticuladas del teleférico detenido, saltando sobre cabinas inmóviles suspendidas sobre el abismo de nubes, hasta alcanzar la explanada azotada por el viento del **Hotel Cilíndrico Abandonado**, cuya silueta observó desde el Nivel 0.

---

## 3. Matriz de Visibilidad por Sector del Nivel 0 (y Pantalla Intro)

Cada sector del Nivel 0 modula la exposición al cielo abierto mediante `ParallaxSystem.setOpenSkyVisibility(alpha)` para equilibrar la opresión subterránea con la revelación monumental del valle:

| Sector / Escena | Nombre Canónico | `openSkyVisibility` | Siluetas de Caracas Visibles | Propósito Narrativo y Espacial |
| :--- | :--- | :---: | :--- | :--- |
| **Intro** (`NameEngravingScene`) | *Ritual de la Placa* | `0.32` | Silueta tenue pero legible de la **Silla de Caracas**, el **hotel cilíndrico** en la bruma alta, cables del teleférico y el contorno oscuro de las **torres gemelas**. | Establece el ADN caraqueño desde el primer segundo sin distraer del grabado de `[NOMBRE]` sobre el metal. |
| **S01** | *Sala de Despertar* (`SALA DE BOMBAS 01 / NIVEL -03`) | `0.34` | Encuadre cerrado por bóveda subterránea; solo se filtran tonos fríos de calima y niebla baja en el fondo profundo. | Inmersión total en la humedad del subsuelo y la soledad del despertar. |
| **S02** | *Andén Colapsado* (`ESTACIÓN 04 - SECTOR SUR / NIVEL -02`) | `0.34` | Subsuelo de tránsito puro: túnel abovedado, pilares acanalados, baldosas rotas y rieles; en las grietas altas del techo se insinúa la penumbra de las torres y la infraestructura superior. | Ancla el Hub Central (*Barril de Brasa #1*) en la memoria urbana subterránea con señalética ficcionalizada (`ESTACIÓN 04 - SUR`). |
| **S03** | ***El Canal Hondo*** *(Cielo Abierto)* | **`1.00`** | **Panorama completo de las 6 capas de Caracas:**<br>• **C1:** Cordillera Norte (Pico Occidental, depresión de La Silla, Pico Oriental) + **hotel cilíndrico** en la cresta.<br>• **C2:** Torres reticuladas del **teleférico detenido**, cables en catenaria, cabinas colgadas y viaducto lejano partido.<br>• **C3:** **Torres brutalistas gemelas acanaladas** con pasarela aérea, superbloques con vegetación colgante y **barrios escalonados de ladrillo rojo** con techos de zinc, escalinatas y tanques de agua.<br>• **C4:** **Distribuidor curvo** sobre pilares altos, **pasarela peatonal metálica en celosía oxidada** y postes inclinados con marañas de cables.<br>• **C5–C6:** Niebla de calima deslizándose sobre el canal y siluetas sutiles de vigas/cables en el borde superior. | **Momento revelación del Vertical Slice:** al salir del andén hacia el canal colapsado (con el vagón `U-042` sumergido a la izquierda), el cielo se abre y cualquier jugador reconoce de golpe el valle de Caracas. |
| **S04** | *Galería de Drenaje y Sifón* (`COLECTOR C-1`) | `0.34` | Regreso al concreto húmedo abovedado, tuberías y canalización profunda; niebla baja rasante sobre el agua. | Contraste rítmico tras la inmensidad de S03; aumenta la tensión hacia la sala hidráulica. |
| **S05** | *Sala de Compuertas* (`COMPUERTA B-2`) | `0.34` | Espacio vertical industrial con engranajes detenidos y pasarelas oxidadas; la niebla de calima y el brillo gris lejano se perciben en los niveles superiores junto al atajo aéreo. | Conecta verticalmente el subsuelo con el eje de la pasarela de servicio sobre S02–S03. |
| **S06** | *Vestíbulo de la Compuerta Norte* | `0.34` | Antesala silenciosa y estrecha en penumbra; el sonido del viento exterior comienza a filtrarse. | Pausa dramática clásica *Dark Souls* antes de la arena del mini-jefe. |
| **S07** | ***Andén Sumergido*** *(Arena del Mini-Jefe — Tragaluz Roto)* | **`1.00`** | **Apertura vertical monumental:** a través del colapso superior de la bóveda respiran con nitidez la **Cordillera Norte**, el **teleférico inmóvil**, las **torres gemelas** y el **distribuidor curvo**, bañando la arena en luz gris cenicienta antes del ascenso por `SALIDA — NIVEL 00`. | Enmarca el combate contra *El Maquinista del Andén Sumergido* bajo el peso monumental del valle que aguarda arriba. |

---

## 4. Arquitectura de las 6 Capas de `ParallaxSystem.ts`

Para preservar tanto la **profundidad atmosférica** como la **legibilidad del combate móvil** (`Y = 48..205 px`), el parallax de Caracas separa los planos en 6 capas ordenadas por profundidad (`RENDER_DEPTHS`) y factor de desplazamiento:

| Capa | Clave de Textura | Depth | Scroll X / Y | Contenido Caraqueño | Paleta Dominante (`Palette.ts`) |
| :-: | :--- | :-: | :-: | :--- | :--- |
| **1** | `px_parallax_sky_mountain` | `0` | `0.04 / 0.015` | Cielo nocturno con dithering Bayer 2×2, perfil real de la **Silla de Caracas / Ávila** (Pico Occidental → Silla → Pico Oriental), quebradas de niebla y **hotel cilíndrico** en la cresta. | `ABYSS_VOID`, `TUNNEL_SHADOW`, `MIST_DEEP`, `CALIMA_MID`, `FOG_VEIL` |
| **2** | `px_parallax_teleferico_far` | `1` | `0.10 / 0.04` | **Torres metálicas reticuladas** del teleférico en la ladera, cables gruesos en catenaria, **2 cabinas detenidas** y perfil lejano de viaducto partido con cabillas. | `WET_CONCRETE_DARK`, `MIST_DEEP`, `CALIMA_MID`, `ASH_MOTE` |
| **3** | `px_parallax_valley_skyline` | `2` | `0.20 / 0.08` | **Torres brutalistas gemelas acanaladas** con pasarela aérea, superbloques con vegetación tropical colgante y **laderas de barrios de ladrillo rojo** con techos de zinc, escalinatas y tanques de agua. | `BRUTAL_SLATE`, `WET_CONCRETE_DARK`, `CONCRETE_MID`, `RUST_DEEP`, `BRICK_SHADOW`, `OXIDE_MID`, `LICHEN_DARK` |
| **4** | `px_parallax_midground_infra` | `4` | `0.36 / 0.15` | **Distribuidor/viaducto curvo** sobre pilares altos acanalados, **pasarela peatonal metálica en celosía oxidada**, postes inclinados con marañas de cables y borde de talud del canal. | `WET_CONCRETE_DARK`, `BRUTAL_SLATE`, `CONCRETE_MID`, `CONCRETE_EDGE`, `RUST_DEEP`, `OXIDE_MID` |
| **5** | `px_parallax_low_mist` | `6` | `0.48 + viento` | Bandas de **niebla baja de Calima** deslizándose sobre la cota del canal fluvial. | `FOG_VEIL`, `CALIMA_MID` (translúcido Bayer 2×2) |
| **6** | `px_parallax_foreground` | `55` | `1.15 / 0` | Siluetas de cables gruesos, vigas rotas y raíces colgantes en el borde superior (`Y < 28`) y remate mínimo de baranda oxidada en el borde inferior extremo (`Y > 256`), sin invadir jamás `Y = 48..205`. | `ABYSS_VOID`, `MOSS_SHADOW` |

---

## 5. Checklist de Auditoría Cartográfica (Cero Desviaciones)

Antes de aprobar cualquier nuevo fondo, sector o prop urbano del proyecto:
1. **Prueba de Silueta:** Al ver solo los contornos en gris/azul desaturado, ¿se distinguen de inmediato la depresión de La Silla, el hotel cilíndrico, el teleférico detenido, las torres gemelas acanaladas, los barrios escalonados de ladrillo y la pasarela peatonal de celosía?
2. **Prueba de Aduana Visual:** ¿Existe cero texto de marcas reales, cero nombres oficiales de estaciones/instituciones, cero colores neón y cero referencias políticas?
3. **Prueba de Legibilidad Móvil (`480×270` a `600×270`):** ¿El contraste del fondo permanece más frío y contenido que el protagonista, los Vaciados, las llamas de brasa y las plataformas caminables (`CONCRETE_EDGE`)?
4. **Prueba de Empalme Seamless:** ¿Todas las capas horizontales (`TileSprite`) cierran sin cortes visibles entre `x = 0` y `x = 600`?
