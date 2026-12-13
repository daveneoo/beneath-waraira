# Ceniza en el Valle — Guía de Dirección de Arte y Paleta Oficial

**Proyecto:** Ceniza en el Valle (Soulsvania 2D side-scroller *mobile-first*)  
**Fase:** Hito 1 — Preproducción Ejecutable  
**Rol:** Art Director  
**Referentes de tono y lectura:** *Dark Souls III* (decadencia monumental, ceniza, silencio opresivo), *Blasphemous* / *Castlevania* oscuro (pixel art gótico-industrial de alto contraste), *The Last of Us* (vegetación tropical reclamando hormigón armado).

> [!CAUTION]
> **ADUANA VISUAL INQUEBRANTABLE (CORRECCIÓN CRÍTICA DE REFERENCIA 1):**  
> La imagen conceptual de referencia 1 contiene los textos `"METRO DE CARACAS"` y `"EL VALLE"` únicamente como boceto de composición atmosférica. Bajo la **Regla Inquebrantable #1**, **todo nombre real de ciudad, estación, institución, empresa, marca comercial o referencia política está ESTRICTAMENTE PROHIBIDO** en el juego final y en cualquier asset de producción. Todo letrero debe reemplazarse por señalética ficcionalizada, industrial y corroída (ver Sección 6).

---

## 1. Especificación Técnica Pixel Art

### 1.1 Resolución Base y Justificación Mobile-First

| Parámetro | Estándar Oficial | Justificación Técnica y de Legibilidad (Pantallas 6" Horizontal) |
| :--- | :--- | :--- |
| **Resolución base (16:9)** | **`480 × 270` px** | Divisor entero exacto de 1080p (`×4`) y casi exacto en pantallas móviles FHD+. Permite mostrar **30 tiles horizontales × 16,875 tiles verticales** (16x16), espacio óptimo para combinar arquitectura monumental caraqueña, un corte transversal de agua legible (~3,5 tiles de profundidad) y siluetas de combate claras sin encoger al protagonista. |
| **Por qué NO `320 × 180`** | Descartada | Demasiado estrecha verticalmente: comprime el corte transversal del canal fluvial y reduce el tiempo de reacción ante enemigos y plataformas en un Soulsvania con cámara táctica. |
| **Por qué NO `640 × 360`** | Descartada | En una pantalla de 6 pulgadas, los sprites de 32–48 px se ven demasiado pequeños bajo los pulgares y se duplica el costo de producción de animaciones pixel art. |
| **Tamaño de tile base** | **`16 × 16` px** | Unidad atómica de colisión, autotiling y ritmo de salto. Los props arquitectónicos grandes (arcos de viaducto, columnas, vagones, compuertas) se ensamblan en módulos múltiplos de `16` (`32×32`, `48×32`, `64×48`). |
| **Tasa de fotogramas** | **60 FPS** (juego/cámara) / **8–12 FPS** (animaciones pixel art) | Movimiento de cámara, partículas y físicas suaves a 60 FPS; animaciones de personajes artesanales a 8–12 FPS con *hitstop* marcado para transmitir peso tipo *Dark Souls III*. |

### 1.2 Reglas de Escalado Entero y Coherencia de Píxel

1. **Sin píxeles mixtos (*Zero Mixels*):** Todo sprite, tile, partícula, tipografía de HUD y efecto visual debe compartir estrictamente la densidad de `1 px virtual = 1 unidad` en el framebuffer de `480×270` (o ancho expandido en ultrawide). Queda prohibido escalar sprites al `0.75×` o `1.3×`, así como rotar sprites en ángulo libre fuera de píxeles limpios (salvo rotaciones predibujadas por frame).
2. **Filtrado estricto:** `NEAREST` / `pixelArt: true` / `antialias: false` en todas las texturas y en el canvas final. Prohibido el filtrado bilineal borroso.
3. **Renderizado en framebuffer nativo:** Tanto la iluminación 2D como el shader de reflejo del agua y las partículas de ceniza se renderizan en el framebuffer de baja resolución (`height = 270 px`) **antes** del escalado final a la pantalla física, evitando halos suaves artificiales que rompan el estilo 16-bit.
4. **Escalado a pantalla física:**
   - Se prioriza **escalado entero** (`×3`, `×4`, `×5`) con ajuste de viewport vertical fijo en `270 px`.
   - En pantallas móviles con resoluciones no divisibles exactamente por `270` (p. ej. `2340×1080` = `×4` exacto en altura; `2532×1170` = `×4.33`), se aplica **escalado entero a textura intermedia + upscaling *sharp-bilinear* (pixel-art crisp)** únicamente en el pase final al viewport físico para eliminar *shimmering* y mantener aristas nítidas sin barras negras molestas.

### 1.3 Adaptación Segura de Aspect Ratio Móvil (`16:9` a `20:9`)

Para evitar distorsión de píxeles, barras negras laterales agresivas o recortes verticales que arruinen el plataformeo y el corte transversal del agua, se adopta la estrategia **Altura Virtual Fija (`270 px`) + Expansión Horizontal Dinámica**:

| Relación de Aspecto | Dispositivos Típicos | Resolución Virtual Interna | Tiles Visibles (16×16) | Comportamiento |
| :--- | :--- | :--- | :--- | :--- |
| **16:9** (Base) | Estándar / PC / Tablets 16:9 | `480 × 270` px | `30.0 × 16.87` | Encuadre de diseño base. |
| **19.5:9** | iPhone modernos (con *Dynamic Island*) | `585 × 270` px (redondeado a `584 × 270`) | `36.5 × 16.87` | Se revelan `+52 px` de mundo a cada lado; HUD respeta *safe area* del notch. |
| **20:9** (Máx.) | Android 6"+ modernos (gama media/alta) | `600 × 270` px | `37.5 × 16.87` | Se revelan `+60 px` de mundo a cada lado; la cámara nunca muestra bordes sin decorar. |

> [!IMPORTANT]
> **Regla de Márgenes de Seguridad (*Safe Areas* y Zona de Pulgares):**
> - **Márgenes laterales de notch/cámara:** Todo elemento de HUD y control táctil respeta `safeAreaInsetLeft` / `safeAreaInsetRight` del SO, con un mínimo de `12 px` virtuales desde el borde físico en 16:9 y hasta `32 px` virtuales en dispositivos con *Dynamic Island* / cámara perforada.
> - **Zona libre de acción central:** La franja vertical crítica de combate se mantiene entre `Y = 48 px` y `Y = 205 px` (dejando `Y = 0..44` para HUD superior-izquierdo + atmósfera aérea y `Y = 206..270` para el corte transversal de agua y la zona inferior de pulgares semitransparentes).
> - **Decoración extra en niveles:** El Level Designer debe extender los límites visuales de cada sala al menos `4 tiles` (`64 px`) fuera del límite jugable en 16:9 para que las pantallas 20:9 nunca vean vacío negro.

```text
+----------------------------------------------------------------------+  Y = 0
| [SAFE] [HUD: HP / STAMINA / ARMA / [NOMBRE] / LÁMPARA]               |  Y = 0..42 (HUD izq.)
|                                                                      |
|        <============ ZONA CRÍTICA DE COMBATE Y LECTURA ============> |  Y = 48..205
|   [S]                                                          [S]   |
|   [A]  (Protagonista, Vaciados, telegraphs, plataformas)       [A]   |
|   [F]                                                          [F]   |
|   [E]  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~  [E]   |  Y = ~205 (Línea agua)
|        [   D-PAD   ]     CORTE TRANSVERSAL DE AGUA    [ATK][EV][LMP] |  Y = 206..270
+----------------------------------------------------------------------+  Y = 270
         |<-- 22% -->|<-------- 56% despejado --------->|<--- 22% --->|
```

### 1.4 Estándar de Tamaños de Sprites y Hitboxes

| Entidad | Canvas del Sprite | Altura Visual Real | Hitbox Física (Colisión) | Pivote (Ancla) | Notas de Lectura Móvil |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Protagonista** | `48 × 48` px | `30–32` px (~2 tiles) | `12 × 28` px | `(24, 46)` *bottom-center* | Canvas holgado para arco de cabilla/machete, bufanda y esquive sin recortes. |
| **Vaciado errante** | `48 × 48` px | `32–34` px (encorvado) | `14 × 28` px | `(24, 46)` *bottom-center* | Brazos largos y cabeza pálida inclinada para distinguir su silueta de la del jugador. |
| **Vaciado blindado (Niv. 2)** | `64 × 64` px | `42–46` px | `18 × 40` px | `(32, 62)` *bottom-center* | Chatarra industrial/cabillas atadas como coraza; hombros anchos y silueta pesada. |
| **Caimán / Baba pálida** | `64 × 32` px | `52 × 14` px (cuerpo) | `42 × 12` px | `(32, 22)` *center-belly* | Perfil horizontal largo y cresta dorsal clara para lectura inmediata bajo el agua. |
| **Mini-Jefe Nivel 0** *(El Maquinista del Andén Sumergido)* | `96 × 96` px | `64–72` px (~4.5 tiles) | `26 × 60` px | `(48, 94)` *bottom-center* | Escala monumental (~2.2× el protagonista); llave de compuerta encadenada y farol ferroviario roto de llama ámbar con gran arco de telegraph. |
| **Jefes Mayores (Niv. 1–3)** | `128 × 112` px | `76–96` px | Variable | *bottom-center* | Reserva de presupuesto de atlas para hitos narrativos. |
| **Barril de Brasa** | `32 × 48` px | `16 × 22` px (barril) + `18` px (llama) | `14 × 20` px | `(16, 46)` *bottom-center* | Columna de fuego visible incluso a distancia; silueta icónica de punto seguro. |
| **Objetos / Pickups** | `16 × 16` px | `10–12` px + destello ceniza | `14 × 14` px | `(8, 15)` | Pequeño brillo ceniza-pálido oscilante (`#D8DFDC`) para lectura sin parecer moneda arcade. |

---

## 2. Paleta Oficial de Color (Códigos HEX Exactos)

La paleta maestra de *Ceniza en el Valle* es **desaturada, húmeda y fría en el 88% de la pantalla**, reservando la calidez saturada **exclusivamente** al fuego (Lámpara de Aceite, Barriles de Brasa, destello de Parry) y un rojo oxidado/sangre seca muy contenido a la barra de vida y telas rasgadas.

> [!IMPORTANT]
> **Regla de Saturación y Prohibiciones Cromáticas:**
> - **Prohibido** el color neón, cian eléctrico, fucsia, verde radioactivo o amarillo chillón.
> - **Prohibido** el blanco puro `#FFFFFF` (usar `#E6ECE8` o `#FFF1B8` solo en el núcleo de fuego/parry de 1–2 px) y el negro absoluto `#000000` en superficies iluminadas (reservar `#080A0D` para vacío abisal o siluetas de primerísimo plano).

### 2.1 Familias Cromáticas Oficiales

#### A. Concreto Húmedo y Sombras Abisales *(Arquitectura brutalista, túneles, asfalto, cielo nocturno)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `ABYSS_VOID` | Vacío Abisal | `#080A0D` | 4% | Contornos internos profundos, interiores sin luz, zócalo de vacío. |
| `TUNNEL_SHADOW` | Sombra de Túnel | `#11161B` | 9% | Sombra proyectada en hormigón, fondos de túneles, relleno de cielo nocturno. |
| `WET_CONCRETE_DARK` | Hormigón Húmedo Oscuro | `#1D242B` | 14% | Bloques principales de concreto mojado, columnas en penumbra, siluetas cercanas. |
| `BRUTAL_SLATE` | Pizarra Brutalista | `#2E373F` | 21% | Cara principal de muros de concreto armado, torres de fondo medio. |
| `CONCRETE_MID` | Concreto Desgastado | `#465159` | 31% | Superficies caminables, losas fracturadas, bordes de andén. |
| `CONCRETE_EDGE` | Filo de Concreto | `#6A757C` | 45% | **Highlight obligatorio de 1–2 px** en el borde superior de plataformas caminables (lectura móvil). |
| `PALE_PLASTER` | Reborde Calcáreo | `#8C979B` | 58% | Grietas secas iluminadas, señalética metálica gastada, caligrafía en tiza. |

#### B. Agua Fluvial / Corte Transversal *(Canal hondo, inundaciones, reflejos, fauna acuática)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `WATER_ABYSS` | Fondo Fluvial | `#0C1718` | 7% | Lecho profundo del corte transversal, escombros sumergidos lejanos. |
| `WATER_DEPTH` | Agua Estancada Profunda | `#162728` | 12% | Tinte base del volumen de agua en corte transversal (capa translúcida). |
| `WATER_MURK` | Turbio Fluvial | `#243B3A` | 19% | Zonas medias sumergidas, columnas hundidas, cuerpo base de babas/caimanes. |
| `WATER_REFLECT` | Reflejo Verdoso | `#395450` | 28% | Ondas subsuperficiales, reflejo distorsionado de estructuras y niebla. |
| `WATER_SURFACE` | Cresta de Superficie | `#5D7A74` | 42% | Banda principal animada de la línea de agua (2 px). |
| `WATER_FOAM` | Espuma Pálida | `#8DA6A0` | 60% | Highlight de 1 px en cresta de olas, burbujas y dorso del **Caimán/Baba pálida** para alto contraste. |

#### C. Vegetación / Musgo Apagado *(Raíces tropicales reventando hormigón, helechos húmedos, moho)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `MOSS_SHADOW` | Musgo en Sombra | `#17211B` | 11% | Base de enredaderas en zonas oscuras, manchas de humedad en muros. |
| `LICHEN_DARK` | Helecho Sombrío | `#26362A` | 18% | Follaje colgante en techos colapsados, raíces gruesas. |
| `TROPIC_DAMP` | Verde Tropical Apagado | `#3C4F3D` | 27% | Hojas de plantas invasoras capturando luz ambiental o lámpara. |
| `MOSS_HIGHLIGHT` | Brote Húmedo | `#586E56` | 38% | Borde iluminado de hojas y musgo bajo la lámpara de aceite (nunca verde saturado). |

#### D. Ladrillo y Óxido *(Barrios en laderas, vigas metálicas, andamios, vagones deteriorados, cabillas)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `RUST_DEEP` | Óxido Profundo | `#2B1815` | 13% | Madera podrida en sombra, interior de barriles, vigas herrumbrosas. |
| `BRICK_SHADOW` | Ladrillo Húmedo | `#47241D` | 20% | Muros de ladrillo rojo en terrazas/barrios, chapas corroídas. |
| `OXIDE_MID` | Hierro Corroído | `#6B3626` | 29% | Cabillas expuestas, barandas, andamios de madera y franjas envejecidas de vagones. |
| `TERRACOTTA_DULL` | Arcilla Deslavada | `#8C4E38` | 38% | Highlights de ladrillo rojo, señalética metálica oxidada, bordes de madera iluminados. |
| `WOOD_DRY` | Tablón Astillado | `#6E5846` | 35% | Superficie de pasarelas de madera y escaleras (contraste sutil frente al hormigón gris). |

#### E. Acentos de Fuego / Brasa / Lámpara *(ÚNICA fuente cálida brillante del juego)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `EMBER_GLOW` | Halo de Brasa | `#7A3214` | 28% | Borde exterior de la luz de lámpara y barriles sobre concreto húmedo. |
| `FIRE_DEEP` | Llama Naranja Quemado | `#BD4F1C` | 42% | Base de las llamas del Barril de Brasa, bordes del cono cálido, brasas flotantes. |
| `LAMP_AMBER` | Ámbar de Aceite | `#E88B2E` | 55% | Luz principal de la Lámpara de Aceite, cuerpo medio del fuego, reflejo cálido en agua. |
| `FIRE_GOLD` | Oro Incandescente | `#F7C65E` | 67% | Centro de la llama, destello del ícono de lámpara en HUD, chispas activas. |
| `SPARK_CORE` | Núcleo de Ignición | `#FFF2C2` | 88% | Centro exacto de la mecha (1–2 px) y **destello de Parry exitoso** (máxima luminosidad del juego). |

#### F. Sangre Seca / UI *(HUD minimalista, bufanda/acento sutil del protagonista, peligro/daño)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `BLOOD_CLOT` | Coágulo Oscuro | `#3D1215` | 15% | Fondo vacío de la barra de HP, manchas viejas en muros/suelo. |
| `BLOOD_DRY` | Sangre Seca | `#7D2124` | 31% | **Relleno principal de la barra de HP**, tela desgastada/bufanda del protagonista. |
| `BLOOD_FRESH` | Carmesí Contenido | `#A63336` | 43% | Highlight superior de 1 px en barra de HP, chispas de impacto/daño recibido. |
| `STAMINA_ASH` | Estamina Ceniza | `#5F706A` | 41% | **Relleno principal de la barra de estamina** (gris-verde ceniza apagado). |
| `STAMINA_DRAIN` | Estamina Agotada | `#8C7250` | 43% | Barra de daño/consumo retardado (*ghost bar*) en HP y estamina. |
| `UI_FRAME` | Acero de Marco | `#3A434B` | 26% | Marcos metálicos finos de 1 px en HUD, separadores diegéticos. |

#### G. Ceniza / Niebla *(Atmósfera de La Calima Negra, montaña lejana, piel de Vaciados, tipografía)*
| Token | Nombre | HEX | Luminosidad (L) | Uso Principal |
| :--- | :--- | :--- | :---: | :--- |
| `MIST_DEEP` | Niebla Nocturna | `#1E2933` | 16% | Silueta de la montaña lejana al norte y cielo bajo con calima. |
| `CALIMA_MID` | Calima de Valle | `#32414D` | 25% | Niebla volumétrica media entre viaductos, torres lejanas y teleférico. |
| `FOG_VEIL` | Velo de Humedad | `#4E606B` | 36% | Niebla baja flotando sobre el agua, contorno atmosférico de edificios medios. |
| `ASH_MOTE` | Partícula de Ceniza | `#7B898E` | 52% | Partículas de ceniza en el aire, piel pálida en sombra de Vaciados. |
| `BONE_PALE` | Ceniza Clara / Texto | `#C4CECA` | 79% | **Texto `[NOMBRE]` en HUD**, piel pálida iluminada de Vaciados, ojos/telegraphs pálidos, Marca de Ceniza. |

### 2.2 Jerarquía de Valor Tonal para Lectura en Pantallas de 6"

Para garantizar lectura instantánea en celulares incluso con brillo de pantalla al 50%:

| Capa / Elemento | Rango de Luminosidad (L) | Regla de Separación |
| :--- | :---: | :--- |
| **Fondo lejano y niebla** (Capas 0–2) | `9% – 36%` | Bajo contraste interno; los detalles se funden en `MIST_DEEP` y `CALIMA_MID`. |
| **Muros de fondo del plano jugable** | `10% – 25%` | Más oscuros que los personajes para que el protagonista y los Vaciados "salten" al frente. |
| **Bordes de plataformas y suelo** | `42% – 58%` (`CONCRETE_EDGE`) | Todo borde pisable lleva una línea superior de 1–2 px clara y discontinua (piedra/madera/óxido). |
| **Entidades activas (Jugador / Enemigos)** | Silueta oscura con rim-light `55% – 79%` | El protagonista lleva bufanda `BLOOD_DRY` + luz cálida `LAMP_AMBER`; los Vaciados destacan por su piel/cráneo `BONE_PALE`; la baba sumergida por su cresta `WATER_FOAM`. |
| **Telegraphs, Fuego y Parry** | `67% – 88%` (`FIRE_GOLD` / `SPARK_CORE`) | Máxima jerarquía de atención visual en toda la pantalla. |

---

## 3. Sistema de Capas de Parallax de Caracas y Corte Transversal de Agua

### 3.1 Arquitectura de 6 Capas de Profundidad

El mundo vertical de *Ceniza en el Valle* utiliza **6 capas estructuradas** (`scrollFactorX`, `scrollFactorY`) para comunicar la escala abrumadora del valle encerrado por la montaña al norte, sin recargar la lectura del plano jugable.

| Capa | Nombre | Velocidad Parallax (`X`, `Y`) | Rango Tonal / Tinte | Rol Visual |
| :---: | :--- | :---: | :--- | :--- |
| **L0** | **Cielo Nocturno y Silueta de la Montaña** | `(0.05, 0.02)` | `#11161B` a `#273540` | Horizonte monumental permanente al norte (cordillera en niebla, nubes bajas densas, ceniza alta). |
| **L1** | **Horizonte Urbano Lejano** | `(0.15, 0.08)` | `#1E2933` a `#32414D` | Grandes hitos en silueta envueltos en calima: torres brutalistas remotas, pilona de teleférico, viaducto elevado. |
| **L2** | **Arquitectura Media y Niebla de Valle** | `(0.35, 0.20)` | `#26323B` a `#4E606B` | Fachadas huecas con vegetación colgante, cableado aéreo caído, arcos de concreto, banda de niebla baja. |
| **L3** | **Fondo Inmediato de Sala (Decorado)** | `(0.85–1.0, 1.0)` | `#141B20` a `#2E373F` | Muros traseros de concreto, rejillas, tuberías, señalética ficcionalizada corroída, ventanas sin vidrio, arcos de puente. |
| **L4** | **Plano Jugable (Gameplay + Entidades)** | `(1.00, 1.00)` | Alto contraste (`#080A0D` a `#FFF2C2`) | Tiles sólidos (`16×16`), andamios, escaleras, protagonista, enemigos, Barriles de Brasa, iluminación dinámica 2D. |
| **L5** | **Corte Transversal de Agua y Primer Plano** | `(1.00–1.15, 1.00)` | Agua `#0C1718..#8DA6A0` / Vigas `#080A0D` | Volumen subacuático, fauna fluvial sumergida, reflejos, y siluetas ocasionales de vigas/cables en primer plano (`1.15×`, nunca tapando hitboxes). |

### 3.2 Elementos Arquitectónicos de Caracas por Nivel Vertical (0 a 3)

| Nivel Vertical | Capa L0 (Montaña / Cielo) | Capa L1 (Hitos Lejanos) | Capa L2 (Arquitectura Media) | Capa L3–L4 (Plano Jugable) |
| :--- | :--- | :--- | :--- | :--- |
| **Nivel 0: Las Bóvedas del Río y el Subsuelo** | Brechas en el techo dejan ver solo franjas de cielo oscuro y la silueta lejana de la montaña sobre el canal abierto. | Pilona de teleférico con cabina inmóvil, viaducto elevado roto y siluetas de torres brutalistas en niebla densa. | Arcos de drenaje colapsados, grandes engranajes/compuertas hidráulicas sumergidas (inspirado en Ref. 2), torres de vivienda de concreto con ventanas oscuras. | Túneles de tránsito inundados, vagones metálicos herrumbrosos semihundidos, andamios de madera podrida sobre el canal, muros con cabillas expuestas, pasarelas fracturadas y **corte transversal de agua**. |
| **Nivel 1: El Valle de Concreto y Ladrillo** | Silueta completa de la montaña al norte dominando el tercio superior, envuelta en bandas de calima gris. | Torres gemelas brutalistas estriadas en ruina, grúas de construcción detenidas, silueta escalonada de laderas. | Pasarelas peatonales de acero colgadas sobre autopistas quebradas, bloques de ladrillo rojo apilados en la ladera, postes inclinados con marañas de cables. | Plazas de hormigón agrietado, terrazas escalonadas de ladrillo rojo (`BRICK_SHADOW`/`TERRACOTTA_DULL`), pasarelas metálicas oxidadas, vegetación tropical reventando aceras, aves carroñeras posadas en barandas. |
| **Nivel 2: La Espiral de Hormigón** | Cielo cerrado por nubes bajas grises; la montaña aparece mucho más cerca y vertical detrás de la estructura. | Vistas vertiginosas del valle cubierto de ceniza abajo y el borde del parque-montaña arriba. | Contrabóvedas monumentales de hormigón armado, rampas curvas superpuestas en perspectiva, columnas ciclópeas y celosías brutalistas. | Rampas ascendentes en espiral, vigas de carga suspendidas, trampas mecánicas oxidadas, andamios de acero, pasillos estrechos con grandes ventanales rotos hacia el abismo. |
| **Nivel 3: La Cumbre de Niebla** | La cima cubierta de niebla espesa casi blanca-grisácea (`FOG_VEIL`/`ASH_MOTE`) y escarcha de ceniza. | Silueta del **hotel cilíndrico abandonado** envuelto en tormenta de ceniza fría; cables de teleférico perdiéndose en el vacío. | Torres metálicas de celosía sacudidas por el viento, estaciones de cable abandonadas, bosque nublado retorcido y seco. | Cabinas colgantes balanceándose sobre el abismo, pasarelas de rejilla metálica, terrazas heladas con ceniza acumulada y el vestíbulo monumental del cilindro. |

### 3.3 Técnica Visual del Corte Transversal de Agua (*Water Cross-Section Pipeline*)

Inspirada directamente en la atmósfera inundada de la **Referencia 1** y la legibilidad subacuática 16-bit de la **Referencia 2**, el corte transversal del agua no es solo decoración: es una **mecánica de lectura espacial** que advierte al jugador móvil sobre caídas letales y ataques de caimanes/babas pálidas.

Se renderiza en **5 sub-capas ordenadas (de atrás hacia adelante)** dentro de la región `Y >= waterLineY`:

```text
  Y = waterLineY - 2  ~~~  [Sub-capa 5] Cresta de superficie (2-3 px, espuma #8DA6A0 + onda animada)
  Y = waterLineY      ----------------------------------------------------------------------------
                      |    [Sub-capa 4] Velo translúcido del agua (#162728 al 62% alpha + dithering)
                      |    [Sub-capa 3] Reflejo vertical invertido (pilares/fuego, distorsión 1px/fila)
                      |    [Sub-capa 2] Fauna sumergida (Caimán/Baba pálida #8DA6A0 + burbujas 1-2px)
                      |    [Sub-capa 1] Lecho fluvial, rejillas oxidadas, pilares hundidos, vagón sumergido
  Y = 270             ----------------------------------------------------------------------------
```

1. **Sub-capa 1 — Arquitectura y Escombros Sumergidos:** Pilares de concreto continuados bajo el agua, rejillas de drenaje oxidadas, vigas, cabillas dobladas y el tercio inferior del vagón semihundido. Se pintan con la rampa oscura `WATER_ABYSS` (`#0C1718`) a `WATER_MURK` (`#243B3A`) para no competir con la fauna.
2. **Sub-capa 2 — Entidades Sumergidas (Prioridad de Lectura):** El Caimán/Baba pálida se renderiza **por debajo** de la superficie pero con un **realce dorsal de alto contraste** (`WATER_FOAM` `#8DA6A0` en lomo, escamas y hocico) y un emisor de 2–4 burbujas ascendentes (`1×1` y `2×2` px). Así, incluso bajo el velo de agua en un celular de 6", la amenaza se lee en menos de 150 ms.
3. **Sub-capa 3 — Reflejos Distorsionados:** Copia verticalmente invertida de los pilares adyacentes y de las fuentes de fuego (Barriles de Brasa y Lámpara de Aceite) recortada a la zona subacuática, multiplicada por `0.45` de opacidad y desplazada horizontalmente mediante una onda discreta en píxeles enteros (`offsetX = round(sin(y * 0.35 + time * 2.5) * 1.5)`). El reflejo naranja de un Barril de Brasa sobre el agua oscura sirve de guía visual instantánea.
4. **Sub-capa 4 — Tinte Volumétrico y Profundidad:** Capa semitransparente (`#162728`, alpha `58%` cerca de la superficie, degradado en **bandas con dithering Bayer 4×4** hasta `82%` en el fondo del canal). Nunca usar un gradiente alfa liso sin cuantizar.
5. **Sub-capa 5 — Cinta de Superficie Animada:** Línea ondulada de `2–3` px de grosor en `WATER_SURFACE` (`#5D7A74`) con píxeles intermitentes de espuma `WATER_FOAM` (`#8DA6A0`) en las crestas. Cuando el caimán está por embestir o algo cae al agua, se disparan sprites de salpicadura pixel art (`16×12` px, 5 frames).

---

## 4. Especificaciones de Spritesheets y Animaciones

### 4.1 Convenciones de Producción y Atlas

- **Formato:** PNG-32 sin pérdida, fondo transparente (`alpha = 0`), agrupado en **Texture Atlases de máximo `1024 × 1024` px** por categoría (Protagonista, Enemigos Nivel 0, Tileset/Props Nivel 0, VFX/HUD) con `2 px` de extrusión (*extrude/padding*) para evitar costuras de píxel en WebGL/OpenGL ES móvil.
- **Dirección base:** Todos los sprites se dibujan mirando hacia la **derecha (`+X`)** y se voltean horizontalmente (`flipX`) en motor, excepto props asimétricos de escenario.
- **Prueba de Silueta:** Toda pose clave de ataque, esquive o parry debe ser reconocible al 100% rellena en negro plano a escala `1×` (`480×270`) vista a 40 cm de distancia.
- **Smear Frames:** Los golpes de arma usan `1` frame de estela (*smear*) dibujada a mano en tono `PALE_PLASTER` (`#8C979B`) con borde `ASH_MOTE` para leer el arco completo del golpe sin saturar la pantalla.

### 4.2 Protagonista (Sobreviviente Sin Nombre — Canvas `48 × 48` px)

**Diseño de silueta:** Chaqueta urbana gastada gris-pizarra (`#2E373F`), bufanda corta rojo sangre seca (`#7D2124`) que aporta movimiento secundario y punto focal, mochila pequeña compacta, pantalón oscuro, mano delantera sosteniendo la herramienta contundente (Cabilla Forjada inicial) y mano trasera/media portando la Lámpara de Aceite (o enfundada al apagarla).

| Animación | Frames | FPS | Duración | Bucle | Silueta Clave y Principios de Lectura |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`Idle`** | 6 | 6 | 1000 ms | Loop | Respiración lenta y tensa (hombros suben `1 px`), bufanda oscila `1–2 px` con la brisa, brazo de la lámpara con micro-balanceo orgánico. |
| **`Walk`** | 8 | 10 | 800 ms | Loop | Paso firme y cauteloso (no carrera caricaturesca); tronco ligeramente inclinado al frente, arma baja lista para alzar, bufanda flotando atrás. |
| **`Jump`** *(Rise + Apex)* | 4 | 10 | 400 ms | Once (hold last) | 1 frame de impulso (`squash` sutil de rodillas), 2 frames de ascenso vertical con rodilla adelantada, 1 frame de ápice suspendido. |
| **`Fall`** *(Descenso + Land)* | 4 | 10 | 400 ms | Loop (f1–2) + Once (f3–4) | 2 frames de caída con bufanda hacia arriba y pies preparados + 2 frames breves de aterrizaje pesado absorbiendo impacto (`120 ms`). |
| **`Climb`** | 6 | 8 | 750 ms | Loop (sync a input) | De espaldas/tres cuartos sobre escalera metálica; alternancia clara de manos y pies, lámpara colgada al cinturón iluminando peldaños cercanos. |
| **`LightAttack`** *(Cabilla)* | 6 | 14 | 430 ms | Once | **f1–2:** anticipación recogiendo hombro; **f3:** *smear* horizontal amplio hacia adelante (frame activo); **f4:** extensión final con inercia; **f5–6:** recuperación a guardia. |
| **`HeavyAttack`** *(Cargado)* | 9 | 12 | 750 ms | Once | **f1–3:** preparación a dos manos alzando la cabilla sobre la cabeza (loop de carga en f3 con destello metálico de `1 px` al completar carga); **f4–5:** golpe descendente pesado con *smear* vertical; **f6–9:** impacto en el suelo con chispas/polvo y recuperación lenta. |
| **`Roll`** *(Esquive i-frames)* | 7 | 14 | 500 ms | Once | **f1:** agachado inicial; **f2–5:** giro compacto hacia adelante cerca del suelo con silueta ligeramente aclarada por polvo de ceniza (indica visualmente la ventana de *i-frames*); **f6–7:** reincorporación ágil en cuclillas. |
| **`Parry`** *(+ `ParryFlash`)* | 5 + 4 VFX | 15 | 330 ms | Once | **f1:** alzado rápido de la cabilla en diagonal defensiva; **f2–3:** postura firme de desvío (ventana activa); **f4–5:** retorno. **Si acierta:** se congela en f2 durante el *hitstop* y dispara sprite VFX **`ParryFlash`** (`32×32` px, 4 frames a 18 FPS): cruz/estrella pixelada en `SPARK_CORE` (`#FFF2C2`) + anillo expansivo fino en `FIRE_GOLD` (`#F7C65E`) + 4 chispas metálicas. |
| **`LampOn` / `LampOff`** | 4 / 3 | 12 | 330 / 250 ms | Once | **`LampOn`:** brazo alza la lámpara, pulgar acciona mecha/yesquero (`f3` genera micro-chispa `SPARK_CORE` y enciende el radio de luz). **`LampOff`:** mano baja y sofoca la tapa de metal con un rizo de humo gris (`2 frames` VFX). |
| **`Heal`** *(Termo de Brasa)* | 9 | 10 | 900 ms | Once | **f1–2:** guarda arma en mano contraria y lleva el termo metálico a la boca; **f3–6:** trago sostenido con 2–3 píxeles de vapor cálido ascendente (`LAMP_AMBER`) y breve pulso cálido en la silueta; **f7–9:** guarda el termo (ventana de cancelación a esquive activa desde `f7` / `700 ms`). |
| **`Hurt`** | 3 | 12 | 250 ms | Once | Retroceso brusco del torso, destello de `1 frame` en rojo seco/blanco ceniza (sin parpadeo arcade invasivo), partículas mínimas de polvo/sangre `BLOOD_FRESH`. |
| **`Death`** | 8 | 8 | 1000 ms | Once (hold) | Rodilla al suelo (`f1–3`), mano suelta la lámpara que se apaga en `f4`, caída boca abajo sobre el concreto (`f5–6`), disolución sutil de un hilo de ceniza ascendente (`f7–8`) donde quedará la **Marca de Ceniza**. |

### 4.3 Vaciado Errante (Enemigo Base — Canvas `48 × 48` px)

**Diseño de silueta:** Figura humana demacrada y reseca por La Calima Negra; ropa civil harapienta en tonos `TUNNEL_SHADOW` / `BRUTAL_SLATE`, cabeza ligeramente caída y cráneo/rostro de tono `BONE_PALE` (`#C4CECA`) sin rasgos caricaturescos, brazos alargados que cuelgan por debajo de las rodillas.

| Animación | Frames | FPS | Duración | Bucle | Silueta Clave y Lectura de Combate |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`TranceLoop`** *(Rutina)* | 6 | 5 | 1200 ms | Loop | Bucle melancólico repetitivo (mirar reloj roto inexistente, esperar al borde del andén, rascar pared). Postura hundida e inmóvil en desplazamiento. |
| **`Alert`** *(Reacción a Luz)* | 4 | 10 | 400 ms | Once | Giro seco de cabeza hacia la fuente de luz, espalda se tensa y se alza un pequeño brillo ceniza pálido (`BONE_PALE`) en las cuencas durante `2 frames`. |
| **`Walk / Chase`** | 8 | 9 | 890 ms | Loop | Paso arrastrado pero erráticamente insistente; brazos levantados a media altura avanzando hacia el jugador. |
| **`Telegraph`** *(Aviso)* | 5 | 10 | 500 ms | Once | **Crítico para móvil:** alza ambos brazos o un brazo largo muy por encima de la cabeza abriendo totalmente la silueta del torso (`f1–3`), sosteniendo `2 frames` de tensión máxima antes de descargar. |
| **`Attack`** *(Zarpazo/Golpe)* | 5 | 14 | 360 ms | Once | **f1–2:** barrido descendente/frontal con *smear* gris ceniza sucio; **f3–5:** desequilibrio hacia adelante dejando ventana clara de contraataque. |
| **`Staggered / Parried`** | 4 | 8 | 500 ms | Loop (duración stagger) | Torso echado hacia atrás con brazos abiertos y cabeza caída tras recibir un Parry; postura completamente expuesta para golpe crítico/riposte. |
| **`Hurt`** | 3 | 12 | 250 ms | Once | Sacudida seca hacia atrás con nube pequeña de ceniza (`ASH_MOTE`). |
| **`Death`** | 7 | 9 | 780 ms | Once | Desplome pesado sin teatralidad, el cuerpo queda tendido y se deshace parcialmente en un montículo bajo de ceniza húmeda. |

### 4.4 Caimán / Baba Pálida (Fauna Fluvial Sumergida — Canvas `64 × 32` px)

**Diseño de silueta:** Reptil fluvial alargado y descolorido por años sin sol en túneles inundados; lomo blindado en `WATER_FOAM` (`#8DA6A0`) y cuerpo en `WATER_MURK` (`#243B3A`), cola larga y fauces dentadas.

| Animación | Frames | FPS | Duración | Bucle | Silueta Clave y Lectura Subacuática |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`SubmergedPatrol`** | 6 | 7 | 860 ms | Loop | Nado sinuoso horizontal bajo el agua (ondulación en S de cuerpo y cola, patas pegadas al tronco), emitiendo burbujas periódicas hacia la superficie. |
| **`SurfaceWarning`** | 4 | 10 | 400 ms | Once | **Telegraph esencial:** asciende justo hasta la línea de agua; los ojos pálidos y la cresta dorsal rompen la superficie generando ondas concéntricas claras en `WATER_FOAM` antes de saltar. |
| **`Lunge / Bite`** | 6 | 14 | 430 ms | Once | Embestida rápida en arco rompiendo el agua (`f1–2`), fauces abiertas al máximo (`f3` con *smear* de agua/dientes), cierre violento de mandíbula (`f4`), caída de vuelta (`f5–6`). |
| **`Submerge`** | 4 | 10 | 400 ms | Once | Inmersión de cabeza hacia el fondo fluvial dejando salpicadura en la línea de agua y volviendo a `SubmergedPatrol`. |
| **`Hurt / Death`** | 5 | 10 | 500 ms | Once | Contorsión lateral brusca, gira mostrando el vientre pálido y se hunde lentamente en la oscuridad de `WATER_ABYSS`. |

### 4.5 Barril de Brasa (Checkpoint / Hoguera Urbana — Canvas `32 × 48` px)

**Diseño de silueta:** Bidón industrial metálico abollado y oxidado (`OXIDE_MID` / `RUST_DEEP`) con perforaciones irregulares en el costado que dejan escapar rendijas de luz naranja al encenderse, rodeado de escombros y ceniza en la base.

| Estado / Animación | Frames | FPS | Duración | Bucle | Detalle Visual |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`Unlit`** *(Apagado)* | 2 | 2 | 1000 ms | Loop | Bidón frío con ceniza gris (`ASH_MOTE`) en la boca; un hilo casi imperceptible de humo pálido (`1 px`) sugiere carbón latente. |
| **`Ignite`** *(Encendido)* | 6 | 12 | 500 ms | Once | Chispa inicial en la boca (`f1`), columna de fuego contenida que se expande bruscamente (`f2–4`, núcleo `SPARK_CORE`), ráfaga de 8–10 brasas ascendentes (`f5–6`) mientras se enciende el lightmap radial. |
| **`LitLoop`** *(Encendido)* | 8 | 10 | 800 ms | Loop | Llama orgánica asimétrica pixel art en 3 tonos (`FIRE_DEEP` → `LAMP_AMBER` → `FIRE_GOLD` + centro `SPARK_CORE`), rendijas laterales del barril parpadeando suavemente, y emisión continua de `2–3` chispas ascendentes. |

### 4.6 Ficha de Escala del Mini-Jefe Nivel 0 — *El Maquinista del Andén Sumergido* (Canvas `96 × 96` px)

- **Identidad visual:** Coloso brutalista corrompido (antiguo maquinista y operario subterráneo atrapado en el colapso del andén inundado): viste un impermeable industrial rasgado y empapado (`WET_CONCRETE_DARK` / `MOSS_SHADOW`), casco metálico abollado sin visor dejando ver solo oscuridad y ceniza, **llave de compuerta hidráulica masiva encadenada** como arma principal y un **farol ferroviario roto** de llama ámbar (`LAMP_AMBER` / `FIRE_GOLD`) que ilumina parcialmente su torso y enciende el metal de la llave al llegar al `50% HP` (Fase 2). *(Sin escudo ni rueda de válvula para mantener su silueta 100% distinta del Jefe 2).*
- **Silueta y legibilidad:** `64–72 px` de altura real (más del doble del protagonista), espalda encorvada monumental, llave oxidada (`OXIDE_MID`) contrastando con su piel gris-ceniza (`ASH_MOTE`), humedad brillante en las cadenas y foco cálido en el farol roto.
- **Animaciones requeridas (Hito 3):** `Idle` (6f), `Walk` (8f), `OverheadSlam` (10f, telegraph de `600 ms` alzando la llave encadenada), `ChainSweep` (9f, barrido bajo saltable), `Phase2Ignite` (8f al `50% HP`, aplasta el farol ferroviario contra la llave encendiendo fuego ámbar y generando vapor/ceniza), `Staggered` (4f), `Death` (10f).

---

## 5. Iluminación 2D, Shaders y HUD Mobile-First

### 5.1 Sistema de Iluminación Dinámica 2D (Cuantizado a Píxel)

La luz es a la vez **atmósfera y mecánica central**. Para mantener 60 FPS en celulares de gama media y coherencia pixel art estricta:

1. **Buffer de Lightmap Nativo:** Se renderiza un lightmap aditivo/multiplicativo del tamaño del framebuffer virtual (`480×270` a `600×270`) con un máximo presupuestado de **6 luces puntuales activas simultáneas** (1 Lámpara del jugador + 1–2 Barriles de Brasa + hasta 3 luces ambientales tenues como grietas del techo o reflejos).
2. **Bandas Cuantizadas (*Stepped Pixel Falloff*):** El shader de luz **cuantiza la atenuación radial en 4 bandas discretas** con transición de *ordered dithering* Bayer `2×2` / `4×4` en el borde de cada banda. Esto evita degradados suaves tipo "photoshop" y produce una iluminación dramática 16-bit fiel a la Referencia 1.
3. **Comportamiento de la Lámpara de Aceite:**

| Estado | Geometría Efectiva | Distribución de Bandas (Color / Alcance) | Comportamiento Visual y Mecánico |
| :--- | :---: | :--- | :--- |
| **Lámpara ON** | Halo **`96 px`** (~6 tiles) + Cono frontal **`152 px` / `65°`** (~9.5 tiles) | • Núcleo circular: `28 px` (`#FFF2C2` / `#F7C65E`)<br>• Halo medio circular: `64 px` (`#E88B2E`)<br>• Halo exterior circular: `96 px` (`#7A3214`)<br>• Cono direccional (`65°` frontal): proyección cuantizada en 4 bandas hasta `152 px` (`#E88B2E` → `#7A3214` con dithering Bayer) | • **Flicker orgánico:** modulación suave por suma de dos senos aperiódicos (`sin(t*5.3)*0.6 + sin(t*13.1)*0.4`) variando radio `±3 px` e intensidad `±5%` (nunca parpadeo rápido fatigante).<br>• **Cono direccional frontal (`lampLight.frag`):** sigue la dirección de vista del jugador (`+X` / `-X`) con apertura de `65°`, garantizando visibilidad táctica frontal para leer tablones podridos (`128 px`), trampas (`136 px`) y caimanes sumergidos (`144 px`).<br>• **Capa `SecretRevealMask`:** los píxeles de grietas secretas, tablones podridos fracturados y marcas ocultas en muros usan la luz de la lámpara como máscara alfa (revelado garantizado hasta `112 px`). |
| **Lámpara OFF** | Halo **`34 px`** (halo diegético mínimo) | • Contorno frío de seguridad: `34 px` (`#4E606B` al 30% sobre `#0B0F14`) | • La oscuridad ambiental sube al `88–90%` (`#0B0F14`) en túneles cerrados (y `72%` en exteriores con luz lunar/calima).<br>• El **halo mínimo de legibilidad (`34 px`)** mantiene siempre visible la silueta del protagonista y el borde inmediato de los tiles bajo sus pies para evitar muertes injustas en móvil, mientras los Vaciados a distancia quedan reducidos a siluetas y ojos apenas discernibles. |
| **Barril de Brasa (Encendido)** | Halo **`164 px`** (~10 tiles) | • Núcleo: `42 px` (`#F7C65E`)<br>• Halo medio: `104 px` (`#E88B2E`)<br>• Penumbra cálida: `164 px` (`#7A3214`) | • Proyecta calidez intensa sobre la pared trasera (`L3`) y genera un reflejo anaranjado ondulante en el corte transversal de agua cercano. |

### 5.2 Partículas y Shaders Atmosféricos (Presupuesto Móvil)

| Efecto | Implementación Técnica | Presupuesto Máximo | Regla Visual |
| :--- | :--- | :---: | :--- |
| **Ceniza en suspensión (*La Calima*)** | Pool de partículas `1×1` y `2×1` px en 2 planos (detrás de `L4` en `#4E606B` y delante de `L4` en `#8C979B`), caída diagonal lenta con deriva sinusoidal. | **50 partículas activas** | Nunca densas como nieve; ritmo fúnebre y espaciado. |
| **Niebla volumétrica baja** | 2 bandas horizontales *tileables* (`256×48` px) con ruido pixelado desplazándose lentamente sobre la línea de agua y fondos de túnel (`alpha 14%–22%`). | **2 draw calls** | Tono `FOG_VEIL` (`#4E606B`), se disipa levemente dentro del radio de un Barril de Brasa. |
| **Lluvia fina / Goteo subterráneo** | En Nivel 0: gotas verticales individuales (`1×3` px) cayendo del techo y generando micro-anillo de `3 frames` al tocar charcos o el canal. En Nivel 1+: lluvia diagonal tenue. | **24 gotas simultáneas** | Sutil, refuerza la humedad acústica y visual sin ruido visual. |
| **Chispas de fuego y Parry** | Partículas `1×1` px en `FIRE_GOLD` / `SPARK_CORE` con gravedad leve y vida `0.25–0.6 s`. | **20 chispas simultáneas** | Solo en Barriles, ignición de lámpara, carga pesada y Parry. |

### 5.3 Layout Exacto del HUD Mobile-First (en Píxeles Virtuales)

Inspirado directamente en la composición limpia de la **Referencia 1**, el HUD ocupa la esquina superior izquierda en un bloque compacto de **`106 × 32` px virtuales** (~4.7% del área en `480×270`), con separación garantizada sin solapamiento entre `[NOMBRE]` y la caja de la lámpara, dejando el resto de la pantalla libre para la atmósfera.

```text
  Origin: X = safeInsetLeft + 10 px, Y = 10 px  (en coordenadas virtuales 480x270)

  X+0                                     X+70        X+84             X+106
  +----------------------------------------+          +------------------+  Y+0
  | [=========== HP (68x5) ==============] |          |                  |
  +----------------------------------------+          |   [ LÁMPARA ]    |
  | [======= STAMINA (56x3) =======]       |          |     20 x 20      |
  +----------------------------------+                |   (ON / OFF)     |
                                                      +------------------+  Y+22
  +--------------+  X+18                         X+82
  | [ARMA 12x12] |  [NOMBRE (1-12 chars, 64px)]       [o][o][o] Termo       Y+24..30
  +--------------+
  Y+15          Y+29
```

#### Medidas Exactas de Componentes del HUD

| Elemento | Posición Relativa `(dx, dy)` | Dimensiones (px virtuales) | Colores y Comportamiento |
| :--- | :---: | :---: | :--- |
| **Marco + Barra de Vida (HP)** | `(0, 0)` | `70 × 7` px (`68 × 5` interior) | Marco `1 px` `#3A434B` con sombra exterior `#080A0D`; fondo `#3D1215`; relleno `#7D2124` + línea superior `1 px` `#A63336`; barra retardada de daño `#8C7250`. |
| **Marco + Barra de Estamina** | `(0, 8)` | `58 × 5` px (`56 × 3` interior) | Marco `1 px` `#3A434B`; fondo `#11161B`; relleno `#5F706A` (gris/verde ceniza). Al vaciarse por completo, parpadea suavemente en `#7D2124` durante la penalización. |
| **Caja de Arma Equipada** | `(0, 15)` | `14 × 14` px (`12 × 12` ícono) | Marco metálico `1 px` `#3A434B` con esquinas rebajadas; muestra el sprite de la herramienta actual (Cabilla Forjada / Machete Mellado / Tubería Pesada). |
| **Placa de `[NOMBRE]`** | `(18, 19)` | Hasta `64 × 7` px (`1–12` chars) | Tipografía pixel gótica/serif nítida de `7 px` de altura en `#C4CECA` con sombra dura de `1 px` (`#080A0D`) abajo-derecha. Ocupa `X: 18..82`, dejando `2 px` de respiro antes de `dx = 84`. |
| **Caja de Estado de Lámpara** | `(84, 0)` | `22 × 22` px (`20 × 20` interior) | Marco doble fino `#3A434B` / `#1D242B`. **ON:** ícono de lámpara encendida con halo cálido `#E88B2E` / `#F7C65E`. **OFF:** ícono apagado monocromo en `#465159`. |
| **Indicador de Termo de Brasa** | `(84, 24)` | `22 × 6` px | 3 pequeñas muescas/gotas pixeladas (`4×5` px c/u) en `#E88B2E` (llenas) o `#2E373F` (vacías), alineadas bajo la caja de Lámpara (`X: 84..106`) sin solapar `[NOMBRE]`. |
| **Overlay de Controles Táctiles** *(Zonas inferiores)* | Esquinas inf. izq. y der. (respetando *safe area*) | Renderizados en capa UI nativa (nítidos) | Iconografía fina monocroma color `#8C979B` al **30% de opacidad en reposo** y **70% al pulsar**, sin fondos sólidos opacos ni colores vivos para nunca romper la inmersión ni tapar al caimán en el canal. |

---

## 6. Checklist de Auditoría "Cero Marcas / Cero Política"

Esta lista es **de cumplimiento obligatorio** para todo artista, generador de assets, tileset, fondo, prop o texto en pantalla. Ningún asset puede integrarse al repositorio sin aprobar el 100% de esta auditoría.

### 6.1 Corrección Obligatoria de la Imagen de Referencia 1

| Elemento en Referencia 1 | Veredicto | Reemplazo Oficial Obligatorio en Producción |
| :--- | :---: | :--- |
| Letrero `"METRO DE CARACAS"` en muro de andén | **PROHIBIDO** | Placa metálica rectangular oxidada con texto troquelado/desgastado: **`"ESTACIÓN 04 · SECTOR SUR"`**, **`"ANDÉN B-02"`** o **`"LÍNEA DE CARGA 04"`** (tipografía sans-serif industrial gastada, sin logo). |
| Grafiti `"EL VALLE"` repetido en pared izquierda | **PROHIBIDO** | Código de mantenimiento estarcido (`"SEC-04"`, `"NIVEL -02"`, `"DRENAJE C-1"`) + marcas mudas de sobrevivientes (rayas de conteo en tiza, flecha tosca hacia arriba, o aviso no político `"NO HAY LUZ"` / `"NO ABRIR"`). |
| Franja lateral del vagón semihundido | **REVISAR** | Eliminar cualquier esquema de pintura que replique una librea real reconocible. Usar carrocería de acero/aluminio crudo corroído (`#465159`), franja genérica de óxido/ocre deslavado (`#6B3626`) y número de unidad ficcionalizado (`"U-042"`). |
| Cartel `"PROHIBIDO PASAR"` y pictograma de advertencia | **PERMITIDO (ajustado)** | Mantener la estética de cartel metálico/madera clavado a mano con textos industriales genéricos: **`"ACCESO RESTRINGIDO"`**, **`"PELIGRO: CRECIDA"`**, **`"COMPUERTA HIDRÁULICA"`**, sin sellos ni escudos institucionales. |

### 6.2 Tabla Estricta: Permitido vs. Prohibido por Categoría

| Categoría de Asset | PERMITIDO (ADN Caraqueño Puro y Ficcionalizado) | ESTRICTAMENTE PROHIBIDO (Rechazo Inmediato) |
| :--- | :--- | :--- |
| **Señalética y Estaciones** | Códigos alfanuméricos y topónimos genéricos: `"ESTACIÓN 04 · SECTOR SUR"`, `"NIVEL -02"`, `"COMPUERTA B-2"`, `"SALIDA DE EMERGENCIA"`, `"DRENAJE PRINCIPAL"`, `"SECTOR NORTE"`, flechas brutalistas, números de andén corroídos. | `"Metro de Caracas"`, `"Caracas"`, `"El Valle"`, `"Chacaíto"`, `"Plaza Venezuela"`, `"Silencio"`, `"Guaire"`, `"Ávila"` impreso en carteles, `"Humboldt"`, nombres reales de calles, avenidas, autopistas, ministerios o institutos. |
| **Vagones y Transporte** | Vagones subterráneos viejos de aluminio abollado sin marca, cabinas metálicas de teleférico desgastadas con números simples (`"03"`, `"07"`), chasis oxidados irreconocibles de vehículos. | Logos de transporte real, tipografía oficial de sistemas de metro reales, placas vehiculares reales identificables, marcas de autos, autobuses con rutas reales. |
| **Grafitis y Muros** | Marcas silenciosas de sobrevivientes (palotes de días, flechas hacia refugio/agua, huellas de manos en ceniza), advertencias universales (`"NO ABRIR"`, `"NO MIRAR ARRIBA"`, `"SE APAGÓ"`, `"CENIZA"`), manchas de humedad y moho. | Consignas políticas, siglas de partidos, apellidos o rostros de figuras públicas, ojos/símbolos partidistas, murales ideológicos, banderas partidistas, insultos o jerga caricaturesca. |
| **Carteles, Comercios y Vallas** | Estructuras metálicas vacías de vallas publicitarias dobladas por el viento, lonas rasgadas e ilegibles, persianas santamaría oxidadas cerradas, avisos de peligro industrial (`"ALTA TENSIÓN"`, `"CARGA MÁXIMA"`). | Logos o parodias reconocibles de bancos, refrescos, cerveceras, cadenas de comida, empresas de telecomunicaciones, televisoras, supermercados o marcas deportivas. |
| **Arquitectura y Hitos** | Silueta natural de la cordillera norte en niebla, torres brutalistas de concreto armado estriado, viaductos partidos con cabillas, barrios de ladrillo rojo en terrazas, rampas espirales de hormigón, pilonas de teleférico, torre cilíndrica abandonada en la cumbre. | Escudos oficiales en fachadas, placas conmemorativas reales, estatuas de próceres o políticos reales, símbolos religiosos/partidistas reales específicos, banderas nacionales o partidistas ondeando. |
| **Vestuario y Objetos del Jugador** | Ropa urbana común raída (chaqueta oscura, bufanda lisa rojo seco, botas gastadas, mochila sin marca), placa metálica lisa donde se graba `[NOMBRE]`, herramientas urbanas (cabilla, machete, tubería, termo de acero sin marca, lámpara de aceite). | Ropa con marcas visibles, uniformes policiales/militares oficiales identificables, insignias institucionales reales, documentos/cédulas o billetes reales. |

### 6.3 Gate de Auditoría Pre-Integración (5 Verificaciones)

Antes de aprobar cualquier spritesheet, tileset o fondo hacia el repositorio del proyecto:
1. **Barrido de texto:** ¿Contiene el asset alguna letra o palabra? Si sí, confirmar que corresponde a señalética ficcionalizada de la columna *Permitido* y que no coincide con ningún topónimo, marca o consigna real.
2. **Barrido de símbolos:** ¿Hay logos, escudos, banderas, siglas o siluetas ideológicas/comerciales? Si existe la menor ambigüedad, borrar o desgastar hasta la abstracción industrial.
3. **Verificación de paleta:** ¿Todos los colores pertenecen a la Sección 2 (o son mezclas directas dentro de sus rampas)? ¿Hay algún neón o color chillón fuera del fuego?
4. **Verificación de píxel:** ¿Respeta la grilla de `16×16` y densidad `1:1` sin *mixels*, bordes borrosos ni rotaciones sucias?
5. **Prueba de pantalla 6":** Reducir la captura al tamaño físico de una pantalla de 6 pulgadas (~13,5 × 6,5 cm) a 40 cm de distancia: ¿se distinguen en menos de 1 segundo el protagonista, los bordes pisables, el Vaciado en telegraph, el Barril de Brasa y el caimán bajo el agua?
