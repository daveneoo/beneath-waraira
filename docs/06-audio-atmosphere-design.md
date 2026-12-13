# Diseño de Audio y Atmósfera — *Ceniza en el Valle*

> **Documento:** `06-audio-atmosphere-design.md`  
> **Fase:** Hito 1 — Preproducción  
> **Género / Plataforma:** Soulsvania 2D side-scroller · Mobile-First (iOS / Android horizontal, altavoces integrados y auriculares)  
> **Referentes Tonales:** *Dark Souls III* (decadencia solemne, peso metálico, coros contenidos), *I Am Legend* (soledad acústica urbana monumental), *28 Days Later* (despertar en silencio absoluto)

---

## 1. Filosofía Sonora: *"El Peso del Silencio"*

En *Ceniza en el Valle*, **el silencio no es la ausencia de sonido: es el instrumento principal**. La ciudad no está muerta de golpe; está detenida, húmeda y vacía. Si el juego mantuviera una banda sonora constante, destruiría la fragilidad del sobreviviente y el vértigo de caminar sobre un valle abandonado.

### 1.1 Principios Rectores y Reglas Inquebrantables

1. **ADN Caraqueño por Acústica Urbana (Cero Marcas, Cero Política):**  
   La identidad del entorno se construye exclusivamente mediante texturas físicas reales de la ciudad y la montaña:
   - **Exterior:** lluvia tropical fina golpeando concreto húmedo y láminas de zinc oxidado; viento del valle silbando dentro de torres brutalistas huecas y tensando los cables inmóviles del teleférico; graznidos solitarios y distantes de aves carroñeras; crujido de ramas y vegetación reventando el asfalto.
   - **Subsuelo:** ecos largos en túneles de drenaje y estaciones subterráneas inundadas; tuberías metálicas que resuenan por cambios de presión; chapoteo lento de agua estancada bajo andamios de madera podrida; goteo irregular sobre charcos y rieles oxidados.
   - **Prohibición estricta:** cero referencias a marcas comerciales, cero estática con fragmentos de radio real, cero jingles o tonos de transporte real, cero música comercial, folclórica festiva, electrónica/arcade o guiños políticos.
2. **La Regla del 85 / 15 (Silencio entre Combates):**  
   Al menos el **85% del tiempo de exploración** transcurre sin música. Entre combates solo respiran el paisaje sonoro del espacio, los pasos del protagonista y los indicios auditivos del peligro. La música irrumpe únicamente en combates de jefes/mini-jefes y descubrimientos arquitectónicos monumentales.
3. **El Nombre como Primer Sonido de Identidad:**  
   El protagonista no tiene voz ni diálogos. La secuencia inicial abre en un silencio denso roto solo por goteo lejano; el **chirrido metálico crudo del clavo grabando `[NOMBRE]` sobre la placa** es la primera firma sonora del jugador y el ancla emocional que contrasta con el trance mudo de los Vaciados.
4. **Legibilidad Táctica en Altavoces Móviles (Mobile-First):**  
   Un jugador en teléfono suele jugar a volumen medio con micro-altavoces de 1–2 W que apenas reproducen frecuencias por debajo de **180–200 Hz**. Por tanto:
   - Ninguna señal crítica de combate (telegraph de Vaciado, borboteo del caimán, ventana de parry, estamina agotada) puede depender solo de subgraves.
   - Toda pista táctica debe tener energía clara y articulada en el rango **350 Hz – 4.2 kHz**, donde tanto los altavoces de teléfono como los auriculares mantienen máxima inteligibilidad.

### 1.2 Arquitectura de Mezcla por Capas (5 Buses)

El motor de audio organiza todo el sonido en cinco buses jerárquicos con *ducking* dinámico (atenuación automática en milisegundos para proteger señales de gameplay):

| Prioridad | Bus | Contenido | Rango de Nivel (dBFS) | Comportamiento Dinámico (*Ducking*) |
| :---: | :--- | :--- | :---: | :--- |
| **1 (Máxima)** | `BUS_COMBAT_CRITICAL` | Parry exitoso, telegraphs enemigos, aviso del caimán, impacto crítico, muerte, clavo en placa. | `-3 a -1 dBFS` (picos controlados) | Al disparar **Parry**, atenúa `BUS_AMBIENCE` y `BUS_MUSIC_KEY` en `-10 dB` durante `150–167 ms` (sincronizado con los `10 frames` de *hitstop*). |
| **2** | `BUS_FOLEY_PLAYER` | Pasos por superficie, swings de cabilla, roll, escaleras, lámpara ON/OFF, Termo de Brasa, UI diegética. | `-8 a -4 dBFS` | Limpio y seco en plano frontal; recibe envío parcial (*send*) a la reverberación de sala (15%–40%). |
| **3** | `BUS_ENEMIES_WORLD` | Respiración/rutina de Vaciados, pasos enemigos, impactos estándar, maquinaria hidráulica, Barril de Brasa. | `-12 a -6 dBFS` | Atenuado por distancia horizontal/vertical y oclusión simple (pared/agua). |
| **4** | `BUS_MUSIC_KEY` | Música de Mini-Jefe / Jefes y *stingers* de descubrimiento monumental. | `-14 a -7 dBFS` | Solo activo en arenas/hitos. En Fase 2 mantiene hueco espectral (*EQ dip* de -3 dB en 2.2–3.5 kHz) para no tapar telegraphs ni el parry. |
| **5 (Base)** | `BUS_AMBIENCE` | Camas de viento, lluvia, tono de túnel, agua estancada, micro-eventos lejanos. | `-24 a -16 dBFS` | Nunca compite con el combate; se retrae `-4 dB` durante combates normales y `-12 dB` justo antes de entrar a una arena de jefe. |

**Objetivos de sonoridad (Master):**
- Integrado en exploración tranquila: **-22 a -19 LUFS** (respeta la dinámica íntima).
- Integrado en combate de jefe: **-15 a -13 LUFS** (con limitador *brickwall* suave en `-1.0 dBTP` para evitar distorsión en altavoces móviles).
- **Perfiles de salida:** *Modo Altavoz Móvil* (por defecto en móvil sin audífonos: filtro paso alto suave a 110 Hz + ligero realce de presencia +1.5 dB en 2.5 kHz + compresión dinámica moderada) y *Modo Auriculares* (rango completo desde 45 Hz, mayor apertura estéreo y mayor rango dinámico).

### 1.3 Contraste Acústico Vertical: Exterior vs. Subsuelo

El mundo vertical de *Ceniza en el Valle* se narra también por cómo cambia el aire al ascender desde el río soterrado hasta la cumbre:

| Dimensión | Subsuelo (Nivel 0: Las Bóvedas del Río) | Exterior Medio (Niveles 1–2: Valle y Espiral) | Cumbre (Nivel 3: La Cumbre de Niebla) |
| :--- | :--- | :--- | :--- |
| **Textura Dominante** | Humedad densa, goteo, agua estancada, ecos de concreto cerrado y tubería. | Lluvia fina sobre concreto y láminas de zinc, viento entre torres huecas, aves carroñeras lejanas. | Viento frío cortante en altura, cables metálicos del teleférico vibrando, crujido de escarcha/ceniza seca. |
| **Reverberación (RT60)** | Media-larga (`1.4 s – 2.6 s`), oscura, con reflexiones metálicas tempranas. | Abierta con *slapback* urbano (`0.6 s – 1.2 s` entre edificios de concreto). | Muy amplia y difusa (`1.8 s – 2.4 s`), fría, con agudos cristalinos del viento. |
| **Sensación Psicológica** | Claustrofobia húmeda; cada paso delata tu posición. | Escala monumental y abandono solitario (*I Am Legend*). | Aislamiento absoluto y fragilidad frente al abismo. |

---

## 2. Diseño del Paisaje Sonoro del Nivel 0 (*Las Bóvedas del Río*)

El Nivel 0 actúa como vertical slice y carta de presentación atmosférica. Está dividido en **5 zonas acústicas principales** más el tratamiento especial de **Secretos Iluminables**.

### 2.1 Mapa Acústico por Zona

| Zona (Nivel 0) | Cama Base (Loop largo / procedural) | Micro-Eventos Aleatorios (No repetitivos) | Reverberación (RT60 / Mix Wet) | Filtro DSP (LPF / HPF) | Intención Dramática |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Sala de Despertar** *(Subsuelo Inundado / Sala de Bombas)* | Tono de habitación húmeda casi inaudible (`-28 dBFS`) + leve zumbido de presión de agua estancada. | Goteo solitario sobre charco cada `2.5–7.0 s` (pitch y paneo aleatorios); leve asentamiento metálico lejano cada `18–30 s`. | Concreto cerrado pequeño (`RT60: 1.1 s`, Wet `22%`, Pre-delay `12 ms`). | LPF `7.5 kHz`, HPF `90 Hz`. | Aislamiento total. Destaca el raspado del clavo grabando `[NOMBRE]` y el primer encendido de la lámpara. |
| **2. Andén Colapsado y Barril de Brasa** *(Estación 04 - Sector Sur)* | Corriente de aire lenta recorriendo el túnel (`-23 dBFS`) + eco grave de cavidad alargada. | Crujido lejano de rieles/vagón oxidado (`14–25 s`); murmullo rítmico y rasposo del primer Vaciado en bucle esperando un tren inexistente. | Túnel ferroviario largo (`RT60: 2.1 s`, Wet `32%`, Pre-delay `28 ms`). | LPF `6.0 kHz`, HPF `80 Hz`. | Introduce el contraste entre la frialdad del túnel y el refugio táctil/sonoro del Barril de Brasa (calor crepitante cercano en mono/estéreo íntimo). |
| **3. El Canal Hondo** *(Pasarelas Rotas y Corte Transversal de Agua)* | Flujo lento y pesado de agua turbia contra pilotes (`-19 dBFS`) + lluvia fina tropical filtrándose desde grietas altas en el techo (`-25 dBFS`). | Chapoteo bajo andamios (`4–9 s`); crujido de madera vencida al pisar; desplazamiento denso subacuático del caimán/baba pálida; graznido muy distante filtrado por la grieta superior (`25–45 s`). | Bóveda semi-abierta húmeda (`RT60: 1.5 s`, Wet `24%`, Pre-delay `18 ms`). | LPF `9.0 kHz` (se abre al aire exterior superior), HPF `70 Hz`. | Tensión de altura + amenaza invisible bajo el agua. Premia escuchar el agua y los tablones antes de saltar. |
| **4. Sala de Compuertas y Maquinaria Hidráulica** *(Verticalidad + Atajo)* | Resonancia hueca de acero y cámara alta (`-21 dBFS`) + hilo de agua drenando por rejillas metálicas. | Golpe hidráulico sordo en tuberías cada `12–20 s` (como un latido muerto de la ciudad); vibración de cadenas y poleas inmóviles. | Caverna industrial metálica (`RT60: 2.4 s`, Wet `35%`, Pre-delay `32 ms`). | LPF `5.8 kHz`, HPF `85 Hz` (realce sutil `400–800 Hz` metálico). | Escala monumental industrial. Al accionar la palanca del atajo, el eco prolongado de la escalera/compuerta se escucha resonar por todo el eje vertical. |
| **5. Arena del Mini-Jefe** *(El Maquinista del Andén Sumergido)* | Antes de entrar: caída al silencio presurizado (`-30 dBFS`). En combate: solo la cama de agua poco profunda y la música dinámica de 2 fases. | Goteo denso de bóveda al morir o vencer; eco pesado de pasos del jefe desplazando agua. | Catedral brutalista subterránea (`RT60: 2.6 s`, Wet `30%` en SFX ambientales, `15%` en combate para máxima claridad). | LPF `8.0 kHz` en combate; barrido a `1.2 kHz` momentáneo en golpe letal. | Solemnidad trágica y lectura quirúrgica de cada ataque y ventana de parry. |

### 2.2 Comportamiento de Reverberación, Filtros y Transiciones Espaciales

Para que el espacio se sienta físico sin consumir CPU móvil excesiva, el entorno usa **Zonas Acústicas (AudioVolumes)** definidas como rectángulos en el JSON del nivel:

1. **Crossfade con Histéresis entre Zonas:**  
   Al cruzar el borde entre dos zonas (p. ej. de *Andén Colapsado* a *El Canal Hondo*), las camas ambientales hacen un *crossfade* igual-potencia de **1.8 s**, y los parámetros de filtro/reverb interpolan en **1.0 s**. Se aplica un margen de histéresis de `2 tiles (32 px)` para evitar re-disparos si el jugador oscila en el umbral.
2. **Filtro Paso Bajo Dinámico en Túneles y Oclusión:**
   - **Entrada a túnel angosto / pasadizo bajo:** el LPF del bus ambiental desciende suavemente de `9.0 kHz` a `2.8–3.5 kHz` en `0.6 s` mientras sube `+6%` el envío a reverb oscura, dando sensación inmediata de techo bajo y concreto grueso encima.
   - **Proximidad al Barril de Brasa encendido (radio `≤ 6 tiles`):** el ambiente frío se atenúa `-3 dB` y el *wet* de reverb de los pasos del jugador se reduce ligeramente para crear una "burbuja" psicológica cálida y cercana alrededor del fuego.
   - **Estado Crítico de Salud (`HP ≤ 20%`) o Daño Fuerte:** pulso breve de LPF en el bus ambiental (`1.4 kHz` durante `0.45 s` al recibir golpe) sin distorsionar ni ocultar los telegraphs enemigos (el `BUS_COMBAT_CRITICAL` nunca recibe este filtro).
3. **Micro-Pistas Acústicas para Secretos Iluminables:**  
   Los muros fracturados o grietas revelables únicamente con la lámpara encendida emiten a distancia muy corta (`≤ 3.5 tiles`) un **silbido mínimo de corriente de aire o goteo hueco detrás del concreto** (`-24 dBFS`, banda `1.2–3.0 kHz`). No es un brillo mágico ni un sonido de fantasía: suena a cavidad real esperando ser iluminada.
4. **Cámara y Paneo 2D:**  
   En side-scroller horizontal (`480x270` interno), los emisores puntuales usan paneo estéreo proporcional a `Δx` respecto al jugador (`clamp(Δx / 220px, -0.75, +0.75)`) — nunca paneo extremo `±1.0` para no fatigar con auriculares ni desequilibrar altavoces móviles. La distancia vertical `Δy` aplica atenuación de volumen y leve recorte de agudos (un enemigo un piso arriba o abajo suena más opaco).

---

## 3. Catálogo de SFX Esenciales (Foley, Combate, Luz/Fuego, Enemigos y UI Diegética)

Todos los SFX están diseñados para **0% fatiga auditiva**, rápida lectura en teléfono y coherencia física con metal oxidado, concreto mojado, aceite, ceniza y tela húmeda.

### 3.1 Movimiento y Superficies (Foley del Protagonista)

| ID de Evento | Descripción Acústica (Timbre / Capas) | Frecuencias Clave (Móvil) | Duración | Variación | Función de Feedback |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `sfx_step_concrete_wet` | Suela gastada golpeando concreto húmedo: impacto seco grave-medio + micro-adherencia húmeda breve. | `250 Hz – 2.8 kHz` | `90–130 ms` | 4 variaciones + pitch `±6%` | Ancla el peso real del cuerpo en túneles y andenes. |
| `sfx_step_wood_rotten` | Golpe hueco sobre tablón húmedo + leve crujido fibroso seco de madera envejecida. | `180 Hz – 2.2 kHz` | `120–170 ms` | 4 variaciones + pitch `±5%` | Diferencia táctil inmediata al pisar andamios sobre el canal. |
| `sfx_step_wood_crack` | Crujido tenso y astillamiento agudo de madera cediendo bajo el peso. | `700 Hz – 4.0 kHz` | `220–320 ms` | 2 variaciones | **Alerta de peligro:** advierte tablón fracturado antes de colapsar (coordinado con lámpara ON). |
| `sfx_step_puddle` | Chapoteo corto y contenido de bota rompiendo película de agua poco profunda + gotas cayendo. | `600 Hz – 5.5 kHz` | `150–210 ms` | 4 variaciones + pitch `±7%` | Delata charcos (y aumenta ligeramente el ruido percibido cerca de Vaciados/caimán). |
| `sfx_step_ladder_metal` | Golpe hueco de bota y mano sobre peldaño de hierro oxidado; resonancia tubular corta. | `400 Hz – 3.6 kHz` | `110–160 ms` | 3 variaciones + pitch `±4%` | Ritmo mecánico al ascender/descender en la Sala de Compuertas. |
| `sfx_jump_launch` | Impulso breve de suela + roce seco de tela/bufanda al despegar. | `300 Hz – 2.5 kHz` | `110 ms` | 2 variaciones | Confirma despegue en salto táctil (reduce dudas de input). |
| `sfx_land_normal` | Impacto firme de ambos pies adaptado a la superficie activa (concreto/madera/charco). | `160 Hz – 2.4 kHz` | `150–220 ms` | Por superficie | Confirma recuperación de suelo firme y fin de caída. |
| `sfx_land_heavy` | Impacto denso + leve tintineo de la placa metálica/cabilla + exhalación contenida. | `140 Hz – 3.0 kHz` | `260–340 ms` | 2 variaciones | Comunica caída alta y breve recuperación pesada. |

### 3.2 Combate (Armas Urbanas, Parry, Esquive y Daño)

| ID de Evento | Descripción Acústica (Timbre / Capas) | Frecuencias Clave (Móvil) | Duración | Variación | Función de Feedback |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `sfx_rebar_swing_light` | Silbido rápido y áspero de cabilla de acero estriado cortando aire húmedo + leve roce de muñeca. | `450 Hz – 3.2 kHz` | `160–200 ms` | 3 variaciones + pitch `±5%` | Confirma ataque ligero y su ventana activa. |
| `sfx_rebar_charge` | Tensión contenida: ligero chirrido del hierro al empuñar atrás + inhalación tensa + pico armónico sutil al completar carga. | `300 Hz – 2.8 kHz` | `450–650 ms` | Progresivo | Indica al pulgar derecho el instante exacto en que el ataque cargado está listo. |
| `sfx_rebar_swing_heavy` | Barrido grave-medio denso con cola de aire más ancha y vibración metálica al acelerar el acero. | `180 Hz – 2.4 kHz` | `260–340 ms` | 2 variaciones + pitch `±4%` | Transmite compromiso de estamina y gran inercia. |
| `sfx_hit_flesh_dull` | Golpe contundente de hierro contra carne seca/corrompida de Vaciado: transiente seco + golpe sordo interno + leve crujido óseo. | `160 Hz – 2.8 kHz` | `180–240 ms` | 4 variaciones + pitch `±6%` | Satisfacción visceral y pesada del impacto conectado. |
| `sfx_hit_metal_clang` | Choque seco de acero contra acero/chatarra/escudo: transiente brillante + resonancia industrial amortiguada. | `800 Hz – 5.0 kHz` | `240–360 ms` | 3 variaciones + pitch `±5%` | Diferencia al instante blindaje, pared o arma bloqueada. |
| **`sfx_parry_success`** | **Firma sonora del juego:** choque metálico agudo y cristalino (`2.6–3.8 kHz` + armónico inarmónico de campana industrial) + *ducking* súbito del resto del audio durante los `150–167 ms` (`10 frames`) de *hitstop* + liberación con cola resonante grave-media. | `350 Hz + 2.4–4.2 kHz` | `550–750 ms` | 2 micro-variaciones (siempre reconocible) | **Recompensa táctil máxima:** confirma parry perfecto incluso a bajo volumen en teléfono y anuncia ventana de riposte. |
| `sfx_parry_whiff` | Levantamiento metálico corto y seco de la cabilla sin impacto. | `600 Hz – 2.6 kHz` | `130 ms` | 2 variaciones | Feedback claro de intento de parry fallido/anticipado. |
| `sfx_riposte_crit` | Impacto brutal en dos tiempos: penetración contundente + explosión grave contenida + eco metálico profundo. | `140 Hz – 3.5 kHz` | `420–550 ms` | 1 firma icónica | Cierre catártico tras un parry exitoso. |
| `sfx_dodge_roll` | Roce rápido de ropa húmeda y tierra + golpe sordo del hombro al rodar (mezclado con micro-chapoteo si está en agua). | `220 Hz – 2.5 kHz` | `240–300 ms` | 3 variaciones | Marca el inicio y ritmo de los *i-frames* del esquive. |
| `sfx_player_hurt` | Golpe visceral sordo en el pecho + jadeo seco involuntario + breve velo de LPF en el ambiente (`0.35 s`). | `140 Hz – 2.0 kHz` | `280–360 ms` | 3 variaciones | Señal inequívoca de pérdida de vida sin gritos exagerados. |
| `sfx_player_death` | Caída metálica de la cabilla sobre el concreto + exhalación lenta desvaneciéndose en ceniza + acorde drone fúnebre grave (sin fanfarria). | `120 Hz – 2.6 kHz` | `2.2–2.8 s` | 1 secuencia fija | Solemnidad estilo *Dark Souls*; precede al texto de muerte con `[NOMBRE]`. |

*(Nota: para armas desbloqueables posteriores como **Machete Mellado** y **Tubería Pesada**, se mantiene esta misma estructura modificando el timbre: hoja afilada con corte más agudo en `3–5 kHz` para el machete; resonancia hueca tubular en `250–700 Hz` para la tubería).*

### 3.3 Mecánica de Luz y Fuego (Lámpara de Aceite y Barriles de Brasa)

| ID de Evento | Descripción Acústica (Timbre / Capas) | Frecuencias Clave (Móvil) | Duración | Variación | Función de Feedback |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `sfx_lamp_ignite` | Clic metálico seco del pestillo/chispero + leve *puf* cálido de mecha absorbiendo fuego de aceite. | `900 Hz – 4.8 kHz` | `240–300 ms` | 2 variaciones | Confirma paso a estado **Lámpara ON** (mayor visión / mayor aggro). |
| `sfx_lamp_burn_loop` | Siseo mínimo, cálido y orgánico de llama de aceite dentro de vidrio sucio (sin crepitación agresiva). | `1.5 kHz – 5.0 kHz` | Loop `4.0 s` (`-28 dBFS`) | Modulación lenta de amplitud | Presencia constante y tranquilizadora que recuerda al jugador que está iluminado y visible. |
| `sfx_lamp_extinguish` | Cierre metálico sordo de la compuerta/apagador + soplo breve de aire + caída sutil de 1 dB en brillo ambiental. | `300 Hz – 2.4 kHz` | `200–250 ms` | 2 variaciones | Confirma estado **Lámpara OFF** (sigilo / penumbra). |
| `sfx_barrel_ignite` | **Evento en 3 capas:** (1) explosión contenida de calor (*whoosh* denso y seco al prender aceite/carbón), (2) inicio de crepitación estable de brasa, (3) **eco lejano (delay `0.7 s`) de murmullos rasposos y arrastre de pies de Vaciados despertando en el sector**. | `180 Hz – 3.8 kHz` | `2.8–3.5 s` | 1 firma memorable | Comunica a la vez alivio del checkpoint y el costo narrativo-mecánico del fuego (despertar enemigos). |
| `sfx_barrel_fire_loop` | Crepitación seca de carbón y metal caliente vibrando suavemente; espacializado en la posición del Barril. | `350 Hz – 4.5 kHz` | Loop `6.0 s` (`-18 dBFS` a 0 px) | Envolvente orgánica | Actúa como faro acústico cuando el jugador vuelve por un atajo en la oscuridad. |
| `sfx_barrel_rest` | Calma súbita de `0.8 s`: leve oleada de calor + tintineo suave del Termo rellenándose + respiro largo del fuego. | `250 Hz – 3.2 kHz` | `1.5 s` | 1 firma | Confirma guardado de progreso y recarga de HP/Termo. |

### 3.4 Enemigos y Fauna Fluvial (Telegraphs de Alta Legibilidad Móvil)

| ID de Evento | Descripción Acústica (Timbre / Capas) | Frecuencias Clave (Móvil) | Duración | Variación | Función de Feedback |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `sfx_vaciado_trance_loop` | Respiración seca y rasposa mezclada con un bucle vocal humano desgastado, hueco e ininteligible (susurro roto que repite un ritmo de espera; **jamás** gruñido zombi cliché ni palabras claras). | `300 Hz – 2.2 kHz` | Loop `5–8 s` espaciado | 3 perfiles vocales | Permite localizar Vaciados en la oscuridad antes de encender la lámpara. |
| `sfx_vaciado_alert_light` | Inhalación gutural seca y brusca + paso arrastrado acelerado (se dispara al entrar en su radio de detección con lámpara ON). | `500 Hz – 3.4 kHz` | `350–450 ms` | 3 variaciones | **Alerta crítica de sigilo:** avisa que tu luz rompió su trance. |
| `sfx_vaciado_telegraph` | Exhalación tensa ascendente + roce metálico/óseo de arma alzándose **0.35–0.45 s antes del golpe**. | `800 Hz – 3.8 kHz` | `380 ms` | Por tipo de ataque | **Guía de parry para móvil:** permite anticipar el parry por oído incluso si los dedos tapan parte de la pantalla. |
| `sfx_vaciado_stagger` | Quejido hueco cortado + golpe de rodilla/arma cediendo al perder postura. | `250 Hz – 2.0 kHz` | `320 ms` | 2 variaciones | Confirma ventana abierta de riposte. |
| `sfx_vaciado_death` | Desplome seco del cuerpo + último suspiro de aire polvoriento disipándose. | `180 Hz – 2.2 kHz` | `600–800 ms` | 3 variaciones | Confirmación limpia de baja. |
| `sfx_caiman_submerged_patrol` | Desplazamiento sordo y viscoso bajo el corte transversal de agua (oleaje grave-medio muy contenido). | `180 Hz – 900 Hz` | Loop `3.5 s` espacial | Modulación por velocidad | Advierte presencia de fauna fluvial bajo pasarelas. |
| **`sfx_caiman_ambush_warn`** | **Aviso sonoro obligatorio (`0.45 s` antes de embestir):** borboteo rápido ascendente + rotura tensa de superficie de agua con chasquido húmedo en medios-agudos. | `550 Hz – 4.2 kHz` | `420–480 ms` | 2 variaciones | **Salvavidas en móvil:** atraviesa el altavoz pequeño para que el jugador salte o esquive a tiempo en *El Canal Hondo*. |
| `sfx_caiman_lunge_bite` | Explosión densa de agua al emerger + chasquido seco y brutal de mandíbulas cerrándose. | `200 Hz – 3.6 kHz` | `380 ms` | 2 variaciones | Máximo impacto de amenaza del ataque acuático. |
| `sfx_caiman_submerge` | Chapoteo pesado descendente + burbujas apagándose bajo la superficie. | `220 Hz – 2.0 kHz` | `500 ms` | 2 variaciones | Indica retorno seguro temporal a patrulla sumergida. |
| `sfx_boss0_step` | Pisada masiva sobre agua poco profunda con peso de metal/concreto + micro-eco abovedado. | `140 Hz – 2.0 kHz` | `340 ms` | 3 variaciones | Comunica escala y distancia del Mini-Jefe del Nivel 0. |
| `sfx_boss0_phase2_roar` | Resonancia hueca de compuerta hidráulica cediendo + exhalación grave distorsionada por el túnel + ignición seca del farol ferroviario encendiendo la llave masiva (orgánica/industrial, no monstruo genérico). | `160 Hz – 3.0 kHz` | `1.8 s` | 1 firma | Marca el cambio de Fase 1 a Fase 2 de *El Maquinista del Andén Sumergido*. |

### 3.5 UI Diegética e Interacción del Mundo

| ID de Evento | Descripción Acústica (Timbre / Capas) | Frecuencias Clave (Móvil) | Duración | Variación | Función de Feedback |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`sfx_ui_nail_scratch`** | **Intro (`[NOMBRE]`):** chirrido seco y rasposo de clavo de acero rayando placa metálica delgada + micro-resonancia de chapa. | `1.4 kHz – 5.2 kHz` | `110–180 ms` por letra | 5 variaciones + pitch `±8%` | Hace física y memorable la creación del nombre en el silencio inicial. |
| `sfx_ui_nail_confirm` | Último trazo firme + golpe seco de la placa al soltarla sobre el pecho/cadena metálica. | `600 Hz – 3.8 kHz` | `420 ms` | 1 firma | Cierra el ritual del nombre e inicia el control del jugador. |
| `sfx_ui_item_pickup` | Roce breve de tela/metal según objeto + una sola nota armónica muy tenue y melancólica (armónico de chelo o vidrio opaco). | `500 Hz – 3.2 kHz` | `550 ms` | 2 variantes (normal / clave) | Confirma recolección sin romper la solemnidad con "monedas" arcade. |
| `sfx_termo_drink` | Desenroscado metálico corto de tapa roscada (`0.18 s`) + trago rápido + suave siseo cálido de vapor/brasa al recuperar vida. | `450 Hz – 4.0 kHz` | `750–900 ms` | 1 firma clara | Sincronizado con la animación vulnerable del Termo de Brasa; permite oír cuándo se completó la curación. |
| `sfx_termo_empty` | Sacudida metálica hueca del termo vacío + clic seco. | `700 Hz – 3.2 kHz` | `260 ms` | 1 firma | Feedback táctil inmediato sin necesidad de mirar el icono en combate. |
| `sfx_shortcut_lever` | Crujido lento de engranaje oxidado + golpe metálico grave de pestillo liberado + cadena/escalera desplegándose con eco largo. | `220 Hz – 3.6 kHz` | `1.6–2.2 s` | 1 firma | Recompensa inmensa al abrir el atajo vertical del Nivel 0. |
| `sfx_ash_mark_recover` | Suspiro ascendente de ceniza absorbiéndose + acorde mínimo de dos notas graves en chelo. | `220 Hz – 2.8 kHz` | `950 ms` | 1 firma | Confirma recuperación de la Marca de Ceniza en el lugar de muerte. |
| `sfx_stamina_empty` | Exhalación fatigada muy corta + clic apagado sutil (nunca buzzer/error de PC). | `400 Hz – 1.8 kHz` | `140 ms` | 2 variaciones | Avisa agotamiento de estamina sin distraer ni resultar artificial. |

---

## 4. Dirección Musical (Solo Combates Clave y Hitos)

La música en *Ceniza en el Valle* es escasa por diseño para que, cuando aparezca, **pese como concreto y tragedia**.

### 4.1 Paleta Instrumental y Reglas Estéticas

- **Instrumentos Permitidos:**
  - **Cuerdas graves:** chelo solista (*sul ponticello*, *legato* doliente, notas largas con arco tenso) y contrabajo en pedales sombríos.
  - **Drones oscuros orgánicos:** resonancias de vigas metálicas frotadas con arco, tuberías reverberantes y armónicos graves filtrados.
  - **Percusión metálica industrial seca:** golpes espaciados sobre planchas de acero, cadenas amortiguadas y tambores de marco apagados (sin *reverb* excesiva que embarre el ritmo).
  - **Coros fantasmales muy contenidos:** voces mixtas en registro medio-bajo cantando vocales cerradas u oscuras (*"o"*, *"u"*, *bocca chiusa*), siempre en un segundo plano lejano y espectral, reservados para Fase 2 de jefes o revelaciones clave.
- **Instrumentos Estrictamente Prohibidos:**
  - Chiptune, sintetizadores retro/arcade, bajos electrónicos/EDM, guitarras rock/metal, bronces épicos de tráiler comercial, percusión latina festiva o instrumentos folclóricos reconocibles como cliché.

### 4.2 Estructura Dinámica del Combate de Mini-Jefe (Nivel 0 — *El Maquinista del Andén Sumergido*)

- **Tonalidad y Modo:** Re menor Frigio (`D - Eb - F - G - A - Bb - C`), explotando la tensión melancólica del semitono `Eb -> D`.
- **Compás y Tempo:** `3/4` fúnebre (o `6/4` lento) a **66 BPM** en Fase 1; en Fase 2 se mantiene el tempo maestro para permitir transiciones exactas por compás, pero la percusión metálica y los *ostinatos* duplican la subdivisión (sensación de pulso urgente de **132** corcheas/pulso doble).

#### Máquina de Estados Musicales en Arena

```text
[Exploración: Silencio + Ambiente]
       │ (Jugador cruza el umbral de la arena)
       ▼
[PRE-ARENA — Silencio Presurizado: 1.5 s]
  Fade-out rápido de ambiente (-12 dB) + drone grave mínimo en D1/D2
       │ (El Mini-Jefe se incorpora / barra de vida aparece)
       ▼
[FASE 1 — 100% a 50% HP | Loop de 16 compases (~43 s)]
  • Contrabajo en pedal oscuro (D) + notas largas de chelo trágico
  • Percusión metálica seca en el tiempo 1 de cada 2 compases (peso lento)
  • Sin coro (contención y duelo táctico)
       │ (Mini-Jefe llega a ≤ 50% HP + sfx_boss0_phase2_roar)
       ▼
[STINGER DE TRANSICIÓN — 2 compases (~5.4 s), cuantizado al siguiente tiempo fuerte]
  • Golpe de viga metálica seca + glissando tenso de chelo ascendente
  • Entrada gradual del coro fantasmal desde el fondo del túnel
       ▼
[FASE 2 — < 50% HP | Loop de 16 compases (~43 s)]
  • Mismo esqueleto armónico + capa de chelo/viola en tremolo nervioso
  • Percusión metálica industrial en pulso doble (urgencia sostenida)
  • Coro fantasmal contenido en registros oscuros (nunca gritando)
  • Filtro dinámico: hueco suave en 2.4–3.6 kHz para proteger sfx_parry_success
       │
       ├──► [VICTORIA]: Stinger liberador y melancólico (5.5 s, cadencia de D menor abierto a quinta vacía D-A)
       │                que se disuelve en el goteo solitario de la bóveda (silencio total en 6 s).
       │
       └──► [DERROTA]: Corte en el siguiente pulso con cola de reverb metálica (2.5 s) + drone descendente.
```

### 4.3 Hitos Monumentales (Stingers de Descubrimiento)

Cuando el jugador emerge por primera vez hacia una vista icónica (por ejemplo, al subir desde *Las Bóvedas del Río* hacia el *Nivel 1: El Valle de Concreto y Ladrillo* y ver la silueta de la montaña cubierta de niebla y las torres brutalistas), se dispara un **Stinger de Descubrimiento** único por partida:
- **Duración:** `6–8 s`.
- **Composición:** una única frase descendente de chelo solista sobre un pedal de contrabajo y el sonido real del viento exterior entrando progresivamente.
- **Regla:** nunca entra en bucle; tras extinguirse, devuelve el control absoluto al viento, la lluvia sobre el zinc y el silencio.

---

## 5. Estrategia Técnica de Audio para Prototipo Móvil (Hito 2 y Hito 3)

La arquitectura técnica está pensada para integrarse limpiamente tanto en **HTML5 / TypeScript + Phaser 3 + WebAudio API + Capacitor** como en **Godot 4**, priorizando descarga ligera, cero *stuttering* a 60 FPS en móviles gama media/baja y prototipado inmediato.

### 5.1 Formatos de Audio y Reglas de Compresión

| Tipo de Asset | Formato Primario | Fallback iOS / Safari WebView | Canales | Frecuencia de Muestreo | Método de Carga |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **SFX cortos (`< 2.5 s`)** | `.ogg` (Vorbis q4, ~96 kbps) | `.m4a` (AAC-LC 96 kbps) | **Mono** | `44.1 kHz` (`22.05 kHz` para golpes sordos/graves) | Pre-decodificado en RAM (`AudioBuffer` / memoria) por escena. |
| **Camas Ambientales (`15–30 s`)** | `.ogg` (Vorbis q4, ~96 kbps) | `.m4a` (AAC-LC 96 kbps) | **Estéreo** | `44.1 kHz` | Streaming o decodificación diferida por nivel; nunca cargar camas de otros niveles. |
| **Música de Jefes (Stems / Loops)** | `.ogg` (Vorbis q5, ~128 kbps) | `.m4a` (AAC-LC 112 kbps) | **Estéreo** | `44.1 kHz` | Carga bajo demanda al acercarse a la arena; descarga automática al salir. |
| **Impulse Response (Reverb)** | Generado en runtime (0 KB) o `.wav` 16-bit ultra-corto | Mismo (procedural en WebAudio) | Estéreo sintético | `22.05 kHz` (`1.2–2.2 s`) | Generado en arranque una sola vez (`< 15 ms` de CPU). |

> **Nota crítica iOS/Android WebView (Capacitor):** Safari/WKWebView en iOS no soporta decodificación nativa de OGG Vorbis en `AudioContext.decodeAudioData`. El `AudioManager` debe detectar `canPlayType('audio/ogg; codecs="vorbis"')` al inicio y servir `.m4a` automáticamente en iOS, manteniendo el mismo catálogo de IDs lógicos (`sfx_parry_success`, etc.).

### 5.2 Presupuesto de Peso y Memoria RAM

| Alcance | Peso en Paquete (Comprimido) | RAM PCM Activa Simultánea | Cantidad Aprox. de Assets |
| :--- | :---: | :---: | :---: |
| **Hito 2 — Greybox Jugable** | **0.0 MB** (100% WebAudio procedural) | `< 1.5 MB` | 0 archivos externos (solo código TS) |
| **Hito 3 — Vertical Slice (Nivel 0 completo)** | **≤ 4.2 MB** (`1.4 MB` SFX + `1.3 MB` Ambientes + `1.5 MB` Música Mini-Jefe) | **≤ 10 MB** | ~45 SFX mono + 5 camas + 2 loops musicales + 3 stingers |
| **Juego Completo (Niveles 0 a 3)** | **≤ 18–22 MB** (con descarga por nivel) | **≤ 14 MB** por nivel activo | ~110 SFX + 14 camas + 4 temas de jefe |

### 5.3 Pooling de Voces, Prioridades y Ciclo de Vida Móvil

Para garantizar **60 FPS estables** sin picos de CPU ni distorsión:

1. **Límite Duro de Polifonía:** máximo **16 voces simultáneas** en dispositivos móviles (12 en modo ahorro/gama baja).
2. **Voice Stealing por Prioridad:**
   - **Nivel A (Inviolable, nunca se roba):** `sfx_parry_success`, `sfx_caiman_ambush_warn`, `sfx_vaciado_telegraph`, `sfx_player_hurt`, `sfx_player_death`, `sfx_ui_nail_scratch`.
   - **Nivel B (Alta):** swings, impactos, lámpara, Termo de Brasa, Barril de Brasa.
   - **Nivel C (Media):** pasos propios, pasos enemigos, murmullos de Vaciados.
   - **Nivel D (Prescindible):** goteos lejanos, crujidos ambientales, micro-eventos. Si se alcanzan 16 voces, se detiene la voz más antigua de Nivel D con un *fade-out* de `20 ms` (cero clics).
3. **Cooldown Anti-Saturación (*Throttle*):** cada ID de SFX tiene un cooldown mínimo configurable (`65–90 ms` en impactos y pasos, `250 ms` en alertas) para impedir que dos colisiones en el mismo frame doblen la amplitud y saturen el altavoz.
4. **Ciclo de Vida Móvil (iOS / Android):**
   - **AudioContext Unlock:** el `AudioContext` se crea o despierta (`resume()`) en el primer evento `pointerdown` / `touchstart` de la pantalla de inicio (antes de la secuencia del clavo).
   - **Background / Llamadas:** al recibir `visibilitychange (hidden)` o evento nativo `pause` de Capacitor, todos los buses bajan a `0` con rampa de `50 ms` y el contexto se suspende; al volver, se reanuda limpiamente sin soltar cola acumulada de timers.

### 5.4 Motor de Síntesis Procedural para Hito 2 (Greybox) y Transición a Hito 3

Durante el **Hito 2 (Greybox)**, el equipo **no debe quedar bloqueado esperando archivos WAV/OGG**. Un módulo ligero `ProceduralAudioSynth.ts` sobre la WebAudio API nativa puede generar toda la respuesta táctil y atmosférica esencial con **0 KB de assets** y exactamente las mismas interfaces de eventos que luego consumirán las muestras finales en el Hito 3:

| Evento / Capa | Receta Procedural WebAudio (Hito 2 — 0 KB) | Evolución al Hito 3 (Pase Atmosférico Híbrido) |
| :--- | :--- | :--- |
| **`sfx_ui_nail_scratch`** | Ruido blanco filtrado por 2 `BiquadFilterNode` bandpass en paralelo (`2100 Hz, Q=9` y `3600 Hz, Q=12`) + micro-modulación AM (`45–90 Hz`) con envolvente rápida `140 ms` y ligera distorsión `WaveShaperNode`. | Muestra grabada real de clavo sobre lata/acero + variaciones de pitch. |
| **`sfx_parry_success`** | Síntesis aditiva de 3 osciladores inarmónicos (`1180 Hz` triang., `2740 Hz` sine, `3910 Hz` sine) + burst de ruido bandpass `4 kHz` (`18 ms`) + caída exponencial `550 ms` + ducking de `-10 dB` a `BUS_AMBIENCE` y `BUS_MUSIC_KEY` durante `150–167 ms` (`10 frames` de *hitstop*). | Capa de grabación real de hierro golpeado reforzada con el ping aditivo de alta legibilidad móvil. |
| **Pasos (`concrete`, `wood`, `puddle`)** | Buffer corto de ruido rosa (`100 ms`) con envolvente rápida (`5 ms` attack): concreto = bandpass `900 Hz (Q=1.2)`; madera = bandpass `420 Hz (Q=3.5)` + segundo pulso a `+35 ms`; charco = highpass `1400 Hz` con caída `180 ms`. | Banco de 4 muestras grabadas por superficie (mono, 22–44 kHz). |
| **Swing / Impacto de Cabilla** | Swing = ruido rosa con barrido bandpass `300 Hz -> 1400 Hz -> 400 Hz` (`180 ms`). Impacto = oscilador sine con pitch-drop `180 Hz -> 55 Hz` en `90 ms` + burst de ruido bandpass `1.2 kHz`. | Muestras foley reales de varilla/hierro + golpe seco con capa sub-media controlada. |
| **Lámpara ON / OFF** | ON = clic de impulso (`2 ms` a `3 kHz`) + ruido bandpass `1.8 kHz` con envolvente suave `220 ms` (ignición). Loop llama = ruido rosa filtrado `2.2–4.5 kHz` a `-28 dBFS` con LFO lento (`0.7 Hz`). | Grabación de chispero/yesca y mechero de queroseno real + loop limpio de 4 s. |
| **Barril de Brasa** | Ignición = ruido marrón con barrido lowpass `150 Hz -> 1600 Hz -> 350 Hz` (`650 ms`) + 6 micro-impulsos aleatorios de chispa (`3–6 kHz`). Loop = ruido marrón suave + generador probabilístico de crepitaciones. | Muestra real de fuego de tambor metálico + murmullo vocal procesado lejano de Vaciados. |
| **Aviso de Caimán (`sfx_caiman_ambush_warn`)** | 4–5 pulsos rápidos de oscilador sine con pitch ascendente (`220->520 Hz`, `300->780 Hz`) cada `55 ms` simulando burbujas + ruido bandpass `2.4 kHz` creciente (`420 ms`). | Grabación real de borboteo denso y chapoteo de ruptura de superficie. |
| **Goteo y Drone de Túnel** | Goteo = oscilador sine breve (`45 ms`) con pitch-sweep ascendente característico de gota (`950 Hz -> 2100 Hz`) enviado a `ConvolverNode` sintético. Drone = 2 osciladores detuneados (`73.4 Hz` y `74.1 Hz`, Re2) a través de LPF `240 Hz` a `-26 dBFS`. | El goteo y la reverb sintética pueden **permanecer procedurales en Hito 3** por su naturalidad y ahorro de RAM; el drone se enriquece con textura real de aire de túnel. |
| **Reverb de Túnel (`ConvolverNode`)** | En el arranque, generar un `AudioBuffer` estéreo de `1.8 s` con ruido blanco multiplicado por caída exponencial `e^(-t * 3.2)` y filtrado paso bajo suave. Coste en disco: **0 KB**. | Conservar 2–3 IRs sintéticas parametrizadas por zona (Sótano, Túnel Largo, Caverna Industrial). |

### 5.5 Contrato de Eventos de Audio (Integración con Arquitectura)

Para desacoplar el diseño de audio de la lógica de combate y niveles, el resto del juego solo emitirá eventos semánticos a través de `AudioManager`:

```ts
// Contrato orientativo para Hito 2 / Hito 3 (sin acoplamiento al motor gráfico)
export interface AudioSystem {
  unlockOnUserGesture(): Promise<void>;
  setAudioProfile(profile: 'mobile_speaker' | 'headphones'): void;
  setAcousticZone(zoneId: 'awakening' | 'platform' | 'canal' | 'sluice' | 'boss_arena'): void;
  setTunnelOcclusion(factor: number): void; // 0 = abierto, 1 = túnel estrecho
  playSfx(id: SfxId, options?: { worldX?: number; worldY?: number; volume?: number }): void;
  triggerParryDuck(durationMs?: number): void;
  setLampState(isOn: boolean): void;
  setBossMusicState(state: 'off' | 'pre_arena' | 'phase1' | 'phase2' | 'victory' | 'defeat'): void;
}
```

---

## 6. Checklist de Auditoría Sonora (Pre-Entrega de Hitos 2 y 3)

- [ ] **Silencio dominante:** Al caminar por el Nivel 0 sin enemigos ni jefes, ¿se escucha únicamente el espacio húmedo, los pasos y la lámpara (0% música constante)?
- [ ] **Prueba en altavoz de teléfono al 50% de volumen:** ¿Se distinguen con claridad `sfx_parry_success`, `sfx_vaciado_telegraph`, `sfx_caiman_ambush_warn`, `sfx_step_wood_crack` y `sfx_ui_nail_scratch` sin auriculares?
- [ ] **Contraste Lámpara ON vs OFF:** ¿Se siente la diferencia íntima al encender/apagar la lámpara y el peso dramático al encender un Barril de Brasa (calor + eco de Vaciados despertando)?
- [ ] **Cero marcas / Cero clichés:** Ningún sonido contiene fragmentos de radio real, tonos de transporte real, música comercial, humor arcade ni clichés vocales caricaturescos.
- [ ] **Estabilidad móvil:** Sin clics al cruzar zonas acústicas, sin bloqueo de `AudioContext` en iOS/Android, máximo 16 voces activas y presupuesto de peso dentro del límite (`≤ 4.2 MB` en Vertical Slice).
