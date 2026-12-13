# Ceniza en el Valle — Arquitectura Técnica y Stack (Hito 1)

> **Proyecto:** *Ceniza en el Valle* (Soulsvania 2D side-scroller, mobile-first iOS/Android horizontal a dos pulgares).
> **Versión:** 1.1 (Preproducción Ejecutable — Hito 1, alineado con Auditoría QA).
> **Rol:** Lead Architect.
> **Restricciones de Diseño:** Identidad arquitectónica y topográfica inspirada en el valle y la montaña del norte (sin marcas reales, logos, instituciones oficiales ni referencias políticas), tono solemne y húmedo estilo *Dark Souls III*, protagonista sin nombre cuya identidad `[NOMBRE]` se graba en una placa metálica, sesiones móviles de 3–5 minutos entre Barriles de Brasa y un máximo estricto de 4 inputs simultáneos.

---

## 1. Recomendación de Stack Técnico

### 1.1 Comparativa Objetiva: Phaser 3 + Vite + Capacitor vs. Godot 4

| Criterio de Evaluación | Opción A: **TypeScript + Phaser 3 + Vite + Capacitor** | Opción B: **Godot 4 (GDScript / C# — Compatibility GLES3)** |
| :--- | :--- | :--- |
| **Rendimiento real a 60 FPS (gama media/baja)** | **Muy alto en 480×270.** El framebuffer interno procesa solo `129,600` píxeles (WebGL2/WebGL acelerado en WKWebView / Android WebView). Requiere disciplina de *object pooling* para evitar pausas de Garbage Collector (GC) de JS y mantener el tiempo de frame ≤ 11 ms. | **Excelente (nativo C++).** Sin sobrecarga de WebView ni pausas de GC relevantes en GDScript. Exige usar obligatoriamente el renderer *Compatibility (GLES3)* para evitar fallos en GPUs Mali/Adreno antiguas de gama baja (Vulkan Mobile aún presenta regresiones en chips viejos). |
| **Shaders 2D (luz puntual, niebla, agua transversal, ceniza)** | **Pleno control en GLSL ES.** Phaser 3 incluye pipeline `Light2D` (con *normal maps*) y `PostFXPipeline` / `SinglePipeline` personalizados para el cono de lámpara con *flicker*, niebla baja, refracción/reflejo del corte transversal de agua y partículas batcheadas. | **Sobresaliente de fábrica.** `PointLight2D`, `LightOccluder2D` (sombras 2D proyectadas automáticas) y *Godot Shading Language* facilitan iterar iluminación visualmente desde el editor. |
| **Velocidad de prototipado e iteración móvil** | **Inmediata.** HMR con Vite en `<100 ms`; prueba instantánea en navegador de escritorio y en teléfonos iOS/Android reales vía red local (Wi-Fi LAN) desde el Día 1 sin recompilar Xcode/Android Studio. Empaquetado nativo limpio con Capacitor (`@capacitor/haptics`, orientación horizontal bloqueada, safe areas, fullscreen). | **Rápida en PC, más lenta hacia móvil.** Requiere instalar editor, plantillas de exportación, Android SDK/ADB o Xcode para cada ciclo en teléfono real. La exportación web en Godot 4 sufre fricciones con `SharedArrayBuffer` y Safari iOS. |
| **Peso del paquete (APK / IPA)** | **Muy ligero (~8–16 MB).** Aprovecha el motor WebView nativo del SO; el peso dominante son los *atlases* pixel art y el audio OGG/WebAudio. | **Moderado (~28–48 MB base).** Incluye binarios nativos del motor (ARM64/ARMv7) antes de sumar arte y audio. |
| **Desarrollo asistido por agentes en este workspace Windows** | **Óptimo.** Node.js `v24.20.0` ya está instalado en el entorno (nota operativa Windows: ejecutar vía `npm.cmd` si PowerShell restringe scripts `.ps1`). Todo el proyecto es código TypeScript, GLSL y JSON verificable con Vitest y pruebas headless en navegador, sin archivos de escena GUI (`.tscn`) frágiles ni dependencia de clics manuales. | **Subóptimo hoy.** Godot 4 no está instalado en el workspace; la edición concurrente de escenas `.tscn`, recursos `.tres` y `TileMapLayer` binarios/serializados es más propensa a errores sin el editor GUI abierto. |
| **Testing automatizado y mantenibilidad** | **Superior.** La lógica de FSM, combate (*frame data*), estamina, detección de luz y persistencia vive en módulos TypeScript puros testeables con Vitest a 60 Hz deterministas en milisegundos. | **Bueno, pero acoplado al motor.** Requiere GUT/GdUnit4 corriendo dentro del binario de Godot. |

---

### 1.2 Veredicto y Recomendación Oficial

> **Stack Recomendado:** **TypeScript (modo `strict`) + Phaser 3.80+ (WebGL) + Vite 6 + Capacitor 6/7 (iOS/Android) + Vitest**.

**Justificación técnica:**
1. **Alineación exacta con el presupuesto visual:** Un juego pixel art a resolución interna `480×270` no está limitado por potencia bruta de CPU/GPU móvil, sino por la disciplina de *batching*, *draw calls* y diseño de shaders 2D. Phaser 3 sobre WebGL entrega 60 FPS bloqueados en dispositivos gama media/baja (Snapdragon 665/680, Helio G85, iPhone XR/11 en adelante) siempre que se cumpla el presupuesto de la Sección 4.
2. **Iteración real de ergonomía táctil desde el Hito 2:** El mayor riesgo de un Soulsvania mobile-first a dos pulgares no es el motor gráfico, sino el *game feel* táctil (tamaño de zonas, latencia de parry, *input buffering* y lectura en pantalla de 6"). Con Vite + Phaser 3, el usuario puede abrir el prototipo Greybox directamente en su teléfono en segundos y validar el tacto real antes de invertir en arte final.
3. **Ecosistema nativo limpio con Capacitor:** Para distribución en App Store y Google Play, Capacitor envuelve el bundle compilado en un proyecto nativo iOS/Android real con acceso directo a:
   - Vibración háptica diferenciada para golpe, parry y daño (`@capacitor/haptics`).
   - Bloqueo estricto de orientación horizontal (`@capacitor/screen-orientation`).
   - Almacenamiento local persistente y atómico fuera de la caché volátil del navegador (`@capacitor/filesystem` / `@capacitor/preferences`).
   - Modo inmersivo sin barras de sistema y lectura de `safe-area-inset` para *notches*.
4. **Cero fricción en este entorno Windows:** Permite arrancar el Hito 2 de inmediato sin instalaciones pesadas y con cobertura de tests unitarios sobre cada regla crítica (FSM, *frame data*, guardado con `[NOMBRE]`, detección por luz).

---

### 1.3 Plan de Contingencia (Si el usuario prefiere Godot 4)

Si al cierre del Hito 1 el usuario decidiera migrar a **Godot 4.3+ (GDScript + Compatibility GLES3)**:
- **Arquitectura *Data-Driven* portátil al 100%:** Todos los activos producidos entre el Hito 1 y el Hito 2 —mapas en formato JSON de grilla/Tiled (`16×16`), tablas de *frame data* de armas, catálogo de objetos/lore, parámetros de luz/aggro, spritesheets y esquema de guardado JSON— son **agnósticos del motor**.
- **Mapeo directo 1:1 de subsistemas:**
  - `src/fsm/` → Nodos `State` / `StateMachine` en GDScript con exactamente los mismos estados y transiciones de la Sección 3.
  - `src/rendering/shaders/` (GLSL) → Shaders `canvas_item` en Godot Shading Language (traducción directa de fórmulas de lámpara, niebla y refracción del agua).
  - `src/data/*.json` → Cargados directamente con `JSON.parse_string()` desde `res://data/`.
  - `src/persistence/` → Escritura atómica idéntica en `user://save_slot_0.json`.
- **Requisito previo en Windows:** Instalar Godot 4.3+ (Standard), plantillas de exportación móvil y configurar `renderer/rendering_method.mobile="gl_compatibility"` desde el primer commit.

---

## 2. Arquitectura del Proyecto y Estructura de Carpetas

### 2.1 Principios Arquitectónicos

1. **Núcleo de Simulación Desacoplado (`src/core`, `src/fsm`, `src/systems`):** Toda la lógica determinista (FSM, física 2D de combate, estamina, *hitstop*, cálculo de *aggro* por lámpara, validación de guardado) depende de interfaces puras de TypeScript y un `FixedTimestep` de `1/60 s`, no de clases internas de Phaser. Esto permite probar el combate y las transiciones de estado en Vitest sin navegador y mantiene limpio un eventual port.
2. **Capa de Presentación y Render (`src/scenes`, `src/rendering`, `src/audio`):** Phaser 3 consume el estado de la simulación para renderizar sprites, capas de parallax, shaders de luz/agua y HUD pixel-perfect.
3. **Cero Alocaciones por Frame en Bucle Caliente:** Partículas de ceniza, chispas de parry, salpicaduras de agua, hitboxes temporales y eventos de audio se sirven desde `ObjectPool<T>` prealocados al cargar cada nivel.
4. **Input Unificado Mobile-First:** El juego nunca lee directamente `PointerEvent` o `KeyboardEvent` dentro de una entidad. Todo pasa por `UnifiedInputManager`, que impone la regla de **máximo 4 inputs simultáneos** y ofrece consultas con *input buffering* y *coyote time*.

### 2.2 Flujo de Capas y Dependencias

```mermaid
flowchart TD
    IN["Capa de Entrada (Touch 2 Pulgares / Teclado / Gamepad)"] --> UIM["UnifiedInputManager (Buffer + Max 4 Inputs)"]
    DATA["Datos Estaticos JSON (Niveles, Armas, Lore, Enemigos)"] --> SIM["Nucleo de Simulacion (FixedTimestep 60Hz)"]
    SAVE["SaveManager (Capacitor FS / LocalStorage)"] --> SIM
    UIM --> SIM
    SIM --> FSM["FSMs (Jugador, Vaciado, Fauna Fluvial, Mini-Jefe)"]
    SIM --> SYS["Sistemas (Combate, Estamina, Luz/Aggro, Agua Transversal)"]
    FSM --> BUS["Typed EventBus"]
    SYS --> BUS
    BUS --> RENDER["Capa Phaser 3 (Escenas, Parallax, Shaders GLSL, HUD)"]
    BUS --> AUDIO["AudioManager (Mezcla por Zonas, SFX Pool, WebAudio)"]
    BUS --> HAPTIC["HapticsBridge (Capacitor Haptics / No-Op Web)"]
```

### 2.3 Estructura de Carpetas

```text
a:\Zombies\
├── docs/                                # Documentación de preproducción (Hito 1)
│   ├── 01-architecture-and-stack.md     # Este documento
│   ├── 02-lore-bible.md                 # Biblia de lore, intro y objetos
│   ├── 03-art-direction-and-palette.md  # Dirección de arte, paleta y sprites
│   ├── 04-combat-and-mobile-controls.md # Ergonomía táctil, frame data y luz
│   ├── 05-level-0-blueprint.md          # Mapa y datos del Nivel 0 (Las Bóvedas del Río)
│   └── 06-audio-atmosphere-design.md    # Paisaje sonoro, SFX y música contenida
├── public/
│   └── assets/
│       ├── atlases/                     # Spritesheets + normal maps (max 2048x2048)
│       ├── tilesets/                    # Tiles 16x16 por nivel vertical (L0..L3)
│       ├── parallax/                    # Capas de fondo (montaña, torres, viaductos)
│       ├── fonts/                       # Fuentes pixel góticas/industriales (bitmap)
│       └── audio/                       # Ambientes OGG + SFX secos (móvil optimizado)
├── src/
│   ├── main.ts                          # Bootstrap Phaser + Capacitor lifecycle hooks
│   ├── config/
│   │   ├── gameConfig.ts                # Configuración WebGL, 480x270, roundPixels
│   │   ├── performanceBudget.ts         # Límites en runtime y modo ahorro térmico
│   │   └── physicsConstants.ts          # Gravedad, coyote time, buffers, i-frames
│   ├── core/
│   │   ├── EventBus.ts                  # Bus tipado (sin strings mágicos)
│   │   ├── FixedTimestep.ts             # Acumulador determinista 60 Hz (maxDelta 50ms)
│   │   ├── HitstopManager.ts            # Congelación de frames (parry, golpe pesado)
│   │   ├── ObjectPool.ts                # Pool genérico (0 alocaciones por frame)
│   │   └── Types.ts                     # Tipos de dominio compartidos
│   ├── data/
│   │   ├── schemas/                     # Validadores runtime para JSON de datos y save
│   │   ├── levels/
│   │   │   └── level-00-bovedas.json    # Geometría, colisiones, spawns, zonas de luz/agua
│   │   ├── weapons-framedata.json       # Cabilla, Machete, Tubería (frames y estamina)
│   │   ├── enemies.json                 # Parámetros de Vaciado, Baba-Caimán, Mini-Jefe
│   │   ├── items.json                   # Catálogo de 15 objetos iniciales y consumibles
│   │   ├── lore.json                    # Textos diegéticos con token [NOMBRE]
│   │   └── audio-zones.json             # Mezcla y filtros acústicos por sala
│   ├── input/
│   │   ├── UnifiedInputManager.ts       # API única de acciones + límite de 4 inputs
│   │   ├── InputBuffer.ts               # Ventanas de buffer (salto, ataque, esquive, parry)
│   │   ├── TouchOverlayController.ts    # D-pad izquierdo + 3 botones derechos (hold/tap)
│   │   ├── KeyboardGamepadAdapter.ts    # Mapeo PC/Gamepad para pruebas y accesibilidad
│   │   └── HapticsBridge.ts             # Envoltorio seguro para @capacitor/haptics
│   ├── fsm/
│   │   ├── StateMachine.ts              # Motor FSM genérico con historial y transiciones
│   │   ├── player/                      # Estados del jugador (WakingUp..RestAtBarrel)
│   │   ├── hollowed/                    # Estados del Vaciado (Trance..Dead)
│   │   └── riverFauna/                  # Estados del Caimán-Baba (SubmergedPatrol..Submerge)
│   ├── entities/
│   │   ├── BaseEntity.ts                # Cuerpo físico 2D, facing, hurtbox/hitbox
│   │   ├── PlayerEntity.ts              # Protagonista + placa [NOMBRE], lámpara, termo
│   │   ├── HollowedEntity.ts            # Vaciado urbano con rutina y cono de percepción
│   │   ├── RiverFaunaEntity.ts          # Caimán-Baba sumergido en corte transversal
│   │   ├── EmberBarrelEntity.ts         # Punto de guardado, curación y reanimación
│   │   ├── AshMarkEntity.ts             # Marca de ceniza recuperable en lugar de muerte
│   │   └── ShortcutEntity.ts            # Escaleras desplegables y compuertas con palanca
│   ├── systems/
│   │   ├── CombatSystem.ts              # Resolución Hitbox/Hurtbox, Parry, Riposte, Poise
│   │   ├── StaminaSystem.ts             # Gasto, regeneración, retraso por agotamiento
│   │   ├── LampLightSystem.ts           # Estado ON/OFF, radio de luz, aggro y secretos
│   │   ├── WaterCrossSectionSystem.ts   # Volumen de agua, flotabilidad, sonido y acecho
│   │   ├── CameraSystem.ts              # Seguimiento amortiguado, look-ahead, micro-shake
│   │   ├── ParallaxSystem.ts            # 4+ capas de profundidad urbana con roundPixels
│   │   └── ParticleSystem.ts            # Ceniza, chispas de brasa, gotas y sangre seca
│   ├── rendering/
│   │   ├── PixelScaleManager.ts         # Escalado entero 480x270 + overscan 16:9..20:9
│   │   ├── SafeAreaManager.ts           # Márgenes para notch/islas/bordes curvos
│   │   └── shaders/
│   │       ├── lampLight.frag           # Iluminación puntual cálida + flicker + penumbra
│   │       ├── waterCrossSection.frag   # Corte transversal: superficie, refracción, turbidez
│   │       ├── ashFog.frag              # Niebla baja húmeda y viñeta opresiva
│   │       └── hitFlash.frag            # Destello seco en impacto/parry
│   ├── audio/
│   │   ├── AudioManager.ts              # Bus de mezcla (Silence-first), pooling de voces
│   │   ├── AmbientZoneMixer.ts          # Crossfade exterior/túnel + filtro paso bajo
│   │   └── ProceduralAudioSynth.ts      # Síntesis WebAudio ligera para prototipo Hito 2
│   ├── persistence/
│   │   ├── SaveManager.ts               # Guardado atómico, auto-save y recuperación
│   │   ├── StorageAdapter.ts            # Capacitor Filesystem/Preferences + fallback Web
│   │   └── SaveMigrations.ts            # Migraciones incrementales por schemaVersion
│   └── scenes/
│       ├── BootScene.ts                 # Inicialización de escala, audio y adaptador save
│       ├── PreloadScene.ts              # Carga de atlases y validación de datos JSON
│       ├── NameEngravingScene.ts        # Secuencia diegética: grabar [NOMBRE] en placa
│       ├── WorldScene.ts                # Nivel jugable (simulación + render + parallax)
│       ├── HudScene.ts                  # HUD mínimo superior-izq + overlay táctil
│       ├── InventoryScene.ts            # Inspección sobria de objetos y lore
│       └── DeathOverlayScene.ts         # Transición solemne con [NOMBRE] y reaparición
├── tests/
│   ├── fsm/                             # Tests deterministas de transiciones y prioridades
│   ├── systems/                         # Tests de combate, parry, estamina y luz/aggro
│   └── persistence/                     # Tests de serialización, checksum y migraciones
├── capacitor.config.ts                  # Configuración iOS/Android (horizontal, splash)
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### 2.4 Arquitectura del Input Unificado (Máximo 4 Inputs Simultáneos)

El `UnifiedInputManager` traduce gestos táctiles de dos pulgares (y entradas de teclado/gamepad en PC) a un conjunto reducido de **acciones semánticas**, imponiendo un tope estricto de **≤ 4 señales activas simultáneas** por tick:

- **Canal Izquierdo (Pulgar Izquierdo):** Vector discreto `moveX` (`-1 | 0 | 1`), `moveY` (`-1 | 0 | 1` para escaleras/agacharse/interacción contextual) y disparo `jump` (botón dedicado en el arco interno o zona superior del pulgar según configuración de `docs/04-combat-and-mobile-controls.md`).
- **Canal Derecho (Pulgar Derecho — 3 botones ergonómicos):**
  1. **Botón Atacar:** Tap (`< 220 ms`) → `attackLight`; Hold (`≥ 220 ms`) → `heavyCharge` y al soltar → `heavyRelease`.
  2. **Botón Esquivar / Parry:** Tap con `moveX !== 0` → `dodgeRoll`; Tap con dirección neutra (`moveX === 0`) → `parry`.
  3. **Botón Lámpara / Termo:** Tap → `lampToggle`; Hold (`≥ 350 ms`) o *swipe-up* → `healThermos`.
- **Buffer Determinista (`InputBuffer`):** Registra marcas de tiempo en frames de simulación (60 Hz) para absorber la imprecisión táctil sin perder la sensación deliberada de *Dark Souls III*.

---

## 3. Máquinas de Estados Finitos (FSM)

### 3.1 Contrato Base de la FSM

Todas las entidades con comportamiento complejo comparten una clase `StateMachine<TContext, TStateId>`:
- **Actualización fija:** `fixedUpdate(dtFixed)` se ejecuta solo cuando `HitstopManager` no tiene el actor congelado.
- **Transiciones con prioridad global:** Estados críticos (`Death`, `Hurt`, `Staggered`) se evalúan antes que las decisiones normales de input o IA.
- **Sin estados "colgados":** Cada estado define `minDurationFrames` y `maxDurationFrames` (failsafe) y limpia sus hitboxes/flags en `exit()` de forma garantizada.

---

### 3.2 FSM del Jugador (Protagonista sin nombre)

#### Diagrama de Estados

```mermaid
stateDiagram-v2
    [*] --> WakingUp
    WakingUp --> Idle : fin secuencia despertar / grabado [NOMBRE]

    Idle --> Run : moveX != 0
    Run --> Idle : moveX == 0
    Idle --> Crouch : moveY == 1 en suelo
    Run --> Crouch : moveY == 1 en suelo
    Crouch --> Idle : suelta abajo
    Crouch --> DodgeRoll : Dodge + dir + stamina > 0
    Crouch --> Jump : jump

    Idle --> Jump : jump (suelo o coyote)
    Run --> Jump : jump (suelo o coyote)
    Idle --> Fall : pierde suelo
    Run --> Fall : pierde suelo
    Jump --> Fall : velY >= 0
    Jump --> JumpAttack : tap Attack + stamina > 0
    Fall --> JumpAttack : tap Attack + stamina > 0
    JumpAttack --> Idle : aterriza + fin recovery
    Fall --> Idle : aterriza (moveX == 0)
    Fall --> Run : aterriza (moveX != 0)

    Idle --> Climb : moveY != 0 en escalera
    Run --> Climb : moveY != 0 en escalera
    Jump --> Climb : moveY != 0 en escalera
    Fall --> Climb : moveY != 0 en escalera
    Climb --> Idle : sale arriba/abajo al suelo
    Climb --> Fall : suelta o salta

    Idle --> LightAttack : tap Attack + stamina > 0
    Run --> LightAttack : tap Attack + stamina > 0
    Idle --> Riposte : tap Attack frente a enemigo Staggered
    Run --> Riposte : tap Attack frente a enemigo Staggered
    Riposte --> Idle : fin animacion critica
    Idle --> HeavyCharge : hold Attack + stamina > 0
    Run --> HeavyCharge : hold Attack + stamina > 0
    HeavyCharge --> HeavyAttack : suelta o carga completa
    LightAttack --> Idle : fin recovery
    HeavyAttack --> Idle : fin recovery

    Idle --> DodgeRoll : Dodge + dir + stamina > 0
    Run --> DodgeRoll : Dodge + dir + stamina > 0
    LightAttack --> DodgeRoll : cancel window + stamina
    DodgeRoll --> Idle : fin recovery

    Idle --> Parry : Dodge neutro + stamina > 0
    Run --> Parry : Dodge neutro + stamina > 0
    Parry --> Riposte : parry exitoso + tap Attack
    Parry --> Idle : fin recovery

    Idle --> LampToggle : tap Lamp
    Run --> LampToggle : tap Lamp
    LampToggle --> Idle : fin anim breve

    Idle --> Heal : hold Lamp / Termo (>0 cargas)
    Run --> Heal : hold Lamp / Termo (>0 cargas)
    Heal --> Idle : fin consumo

    Idle --> RestAtBarrel : interactuar en Barril de Brasa
    RestAtBarrel --> Idle : levantarse

    state "Cualquier estado vivo (sin i-frames)" as AnyAlive
    AnyAlive --> Hurt : recibe golpe (HP > 0)
    Hurt --> Idle : fin stun (suelo)
    Hurt --> Fall : fin stun (aire)
    AnyAlive --> Death : HP <= 0 o ahogamiento/abismo
    Death --> [*] : crea Marca de Ceniza y recarga en Barril
```

#### Tabla Detallada de Estados y Transiciones del Jugador

| Estado | Entrada / Disparador | Comportamiento Clave | Salidas Permitidas | Reglas de Combate / Invulnerabilidad |
| :--- | :--- | :--- | :--- | :--- |
| **`WakingUp`** | Inicio de nueva partida en `S01_sala_despertar`. | Secuencia diegética de despertar en el subsuelo inundado y transición tras grabar `[NOMBRE]` en la placa metálica. | `Idle` (al concluir la animación de incorporación). | Invulnerable; sin combate activo durante la intro. |
| **`Idle`** | Velocidad horizontal nula en suelo. | Regeneración normal de estamina; respiración sutil. | `Run`, `Crouch`, `Jump`, `Fall`, `Climb`, `LightAttack`, `Riposte`, `HeavyCharge`, `DodgeRoll`, `Parry`, `LampToggle`, `Heal`, `RestAtBarrel`. | Vulnerable. Permite interacción contextual (Barril, palanca, objeto). |
| **`Run`** | `moveX !== 0` en suelo. | Desplazamiento deliberado (`96 px/s`); emite pasos según material (concreto/madera/charco). | `Idle`, `Crouch`, `Jump`, `Fall`, `Climb`, `LightAttack`, `Riposte`, `HeavyCharge`, `DodgeRoll`, `Parry`, `LampToggle`, `Heal`. | Regeneración normal de estamina; el ruido en agua/madera puede alertar enemigos cercanos. |
| **`Crouch`** | `moveY === 1` (abajo) en suelo. | Baja silueta y hurtbox superior; paso sigiloso lento que minimiza el radio de detección de Vaciados con lámpara apagada (`OFF`). | `Idle`, `Run`, `Jump`, `DodgeRoll`, `LightAttack`, `LampToggle`, `Hurt`, `Death`. | Regeneración normal de estamina; sin *i-frames*. |
| **`Jump`** | `jump` en suelo o dentro de *coyote time*. | Impulso vertical fijo con corte parcial al soltar botón (control de altura). | `Fall`, `JumpAttack`, `Climb`, `Hurt`, `Death`. | Sin combos aéreos arcade (máximo 1 `JumpAttack` deliberado por salto). |
| **`Fall`** | `velY > 0` sin contacto de suelo. | Gravedad acelerada ligeramente en caída para lectura firme; daño o letalidad al caer en agua profunda con fauna/abismo. | `Idle`, `Run`, `JumpAttack`, `Climb`, `Hurt`, `Death`. | Registra `jumpBuffer` antes de tocar suelo para respuesta cómoda en móvil. |
| **`JumpAttack`** | Tap en Atacar durante `Jump` o `Fall` con estamina > 0. | Único golpe descendente pesado mientras cae (sin flotación arcade); aplica recuperación marcada al tocar suelo. | `Idle`, `Run` (tras recovery en suelo), `Hurt`, `Death`. | Consume estamina al iniciar; no cancelable en el aire. |
| **`Climb`** | `moveY !== 0` tocando volumen de escalera. | Movimiento vertical bloqueado al eje de la escalera; apaga gravedad. | `Idle` (extremo en suelo), `Fall` (salto lateral), `Hurt`, `Death`. | Vulnerable; no puede atacar ni rodar en escalera. |
| **`LightAttack`** | Tap en Atacar (o buffer) con estamina > 0. | Startup → Active (hitbox) → Recovery; compromiso real de animación. | `Idle`/`Run` tras recovery; `DodgeRoll` o segundo `LightAttack` solo en *cancel window*. | Consume estamina al entrar; pausa regeneración. |
| **`HeavyCharge`** | Hold en Atacar (≥ umbral de carga). | Acumula postura y daño mientras el jugador permanece plantado; destello tenue al punto máximo. | `HeavyAttack` (al soltar o alcanzar carga máxima), `Hurt`, `Death`. | Alta vulnerabilidad; recompensa posicionamiento y anticipación. |
| **`HeavyAttack`** | Salida de `HeavyCharge`. | Golpe contundente de alto daño a postura (*stagger*) y micro *hitstop* al impactar. | `Idle`/`Run` tras recovery, `Hurt`, `Death`. | Consumo alto de estamina; rompe guardia y derriba Vaciados. |
| **`DodgeRoll`** | Botón Esquivar + dirección (`moveX !== 0`) + estamina > 0. | Desplazamiento rápido a ras de suelo con **i-frames** centrales y recovery vulnerable al final. | `Idle`, `Run`, `Fall` (si cruza borde). | Invulnerable durante ventana de i-frames; atraviesa hurtboxes de enemigos normales. |
| **`Parry`** | Botón Esquivar en neutro (`moveX === 0`) + estamina > 0. | Postura defensiva breve; si intercepta golpe enemigo en ventana activa dispara **destello, resonancia metálica, hitstop (`10 frames`) y `Staggered` en el atacante** (habilitando `Riposte`). | `Idle`, `Riposte` (al pulsar Atacar tras parry exitoso), `Hurt` (si falla). | Ventana calibrada para latencia táctil móvil; fallar expone a daño completo. |
| **`Riposte`** | Tap en Atacar en rango frontal de un enemigo `Staggered` (`Parried`). | Estocada/golpe crítico cinematográfico con multiplicador de daño `×2.5`, *hitstop* seco y empuje final. | `Idle`, `Run` (al concluir recovery). | **Invulnerable (`i-frames` completos)** durante toda la ejecución para recompensar el parry ante grupos. |
| **`LampToggle`** | Tap en botón Lámpara. | Alterna `lampOn` (ignición con clic y llama cálida, o apagado a penumbra). Puede ejecutarse caminando a velocidad reducida o en quietud (duración muy corta: ~10–12 frames) para fluidez táctica. | `Idle`, `Run`, `DodgeRoll` (cancelable en emergencia), `Hurt`, `Death`. | Al encender, actualiza de inmediato el radio de luz y el nivel de *aggro* en `LampLightSystem`. |
| **`Heal`** | Hold o *swipe-up* en botón Lámpara/Termo con `thermosCharges > 0`. | El protagonista bebe del **Termo de Brasa** (`900 ms`, cancelable a esquive desde `700 ms`) a paso muy lento/estático; restaura HP en el punto medio de la animación. | `Idle`, `Run` (al concluir), `DodgeRoll` (ventana final), `Hurt` (interrumpe si aún no cruzó el frame de curación), `Death`. | Tensión clásica *Soulslike*: exige crear distancia o ventana tras esquivar. |
| **`Hurt`** | Recibe daño fuera de i-frames con `HP > 0`. | Knockback controlado, flash seco y breve *hitstun*. | `Idle`, `Fall`, `DodgeRoll` (solo al finalizar stun). | Otorga breve invulnerabilidad post-daño (anti *stunlock* injusto en pantalla táctil). |
| **`Death`** | `HP <= 0` o caída en trampa/agua letal. | Animación de colapso solemne; graba/sobrescribe la **Marca de Ceniza** en la última posición segura cercana, dispara `DeathOverlayScene` mostrando `[NOMBRE]`. | Reaparición en `RestAtBarrel` del último Barril de Brasa. | Dispara auto-guardado atómico antes de recargar el sector. |
| **`RestAtBarrel`** | Interacción en un **Barril de Brasa** (encendido o por encender). | Enciende la brasa si estaba apagada; restaura HP y cargas del Termo; **reanima a todos los Vaciados del sector**; guarda partida atómicamente. | `Idle` (al levantarse o cerrar menú mínimo). | Invulnerable mientras descansa; actualiza `lastEmberBarrel`. |

---

### 3.3 FSM del Enemigo Vaciado (*Hollowed*)

Los Vaciados conservan fragmentos motores de su última rutina antes de La Calima Negra y reaccionan violentamente a la luz cálida de la lámpara.

#### Diagrama de Estados

```mermaid
stateDiagram-v2
    [*] --> Trance

    Trance --> Alert : luz lampara ON en radio amplio / ruido fuerte / contacto cercano
    Alert --> Trance : pierde estimulo tras tiempo de calma
    Alert --> Chase : confirmacion visual o lampara ON sostenida / recibe dano

    Trance --> Chase : recibe dano directo
    Chase --> Telegraph : jugador dentro de rango de ataque
    Chase --> Alert : pierde linea de vision o jugador apaga lampara y se aleja

    Telegraph --> Attack : fin frames de aviso (visual + sonoro)
    Attack --> Chase : fin recovery (jugador en rango medio)
    Attack --> Alert : jugador fuera de rango

    state "Cualquier estado vivo" as AnyHollowAlive
    AnyHollowAlive --> Staggered : parry exitoso del jugador / postura rota / golpe cargado
    Staggered --> Chase : fin stun (si sigue vivo)
    AnyHollowAlive --> Dead : HP <= 0
    Dead --> [*] : permanece caido hasta RestAtBarrel
```

#### Matriz de Detección por Luz y Tabla de Estados del Vaciado

| Estado | Condición de Entrada | Comportamiento | Condición de Salida |
| :--- | :--- | :--- | :--- |
| **`Trance` (`RoutineLoop`)** | Estado inicial de spawn o retorno tras perder alerta. | Ejecuta su bucle ambiental diegético (mirar rieles vacíos, golpear una reja, deambular lento) con respiración rasposa tenue. | `Alert` si el jugador entra en radio de detección (amplio con **lámpara ON**, muy reducido con **lámpara OFF**); `Chase` inmediato si recibe daño. |
| **`Alert` (`Suspicious`)** | Estímulo detectado (luz lejana, pasos en agua/madera, barriles recién encendidos). | Se detiene, gira hacia el estímulo y emite un murmullo distorsionado (aviso claro para el jugador móvil). Llena un medidor interno de sospecha más rápido si `lampOn === true`. | `Chase` al llenar sospecha o confirmar línea de visión; `Trance` si el jugador apaga la lámpara y rompe distancia/visión durante el enfriamiento. |
| **`Chase`** | Sospecha confirmada o agresión directa. | Persigue al protagonista respetando bordes de abismo/agua letal (evitando suicidios triviales de IA). | `Telegraph` al entrar en rango de golpe; `Alert` si pierde rastro prolongadamente. |
| **`Telegraph`** | Jugador en rango de ataque y cooldown listo. | Pose de preparación bien silueteada + señal acústica seca (ventana legible en pantalla de 6" para decidir esquivar o hacer parry). | `Attack` al completar la preparación; `Staggered` si recibe golpe pesado que rompe su postura. |
| **`Attack`** | Fin de `Telegraph`. | Ejecuta swing con hitbox activa y recovery marcado (castigable). | `Chase` o `Alert` tras recovery; `Staggered` inmediato si el jugador ejecuta **`Parry`** exitoso. |
| **`Staggered` (`Parried`)** | Parry exitoso del jugador o ruptura de postura (*poise = 0*). | Queda desequilibrado y arrodillado/abierto durante una ventana generosa (`96 frames` / `1.6 s` tras parry) recibiendo multiplicador de daño crítico en `Riposte`. | `Chase` al recuperarse; `Dead` si muere por el riposte. |
| **`Dead`** | `HP <= 0`. | Colapso seco y disipación parcial de ceniza; desactiva colisiones de daño. | Reaparece únicamente cuando el jugador descansa en un **Barril de Brasa** o muere. |

---

### 3.4 FSM de Fauna Fluvial (Caimán-Baba Sumergido)

Habita el volumen de agua en corte transversal del Nivel 0 (*El Canal Hondo*) y zonas inundadas. Su silueta pálida bajo el agua y las ondas en superficie permiten lectura justa sin trampas injustas.

#### Diagrama de Estados

```mermaid
stateDiagram-v2
    [*] --> SubmergedPatrol

    SubmergedPatrol --> SurfaceAmbush : jugador sobre andamio bajo / pisa agua / luz lampara sobre superficie
    SurfaceAmbush --> SubmergedPatrol : jugador se aleja de zona acuatica antes de embestida
    SurfaceAmbush --> Lunge : jugador entra en cono de salto o cae al agua

    Lunge --> Submerge : completa embestida / choca con suelo / recibe golpe
    Submerge --> SubmergedPatrol : alcanza profundidad segura y cumple cooldown
```

#### Tabla de Estados de la Fauna Fluvial

| Estado | Condición de Entrada | Comportamiento Visual y Mecánico | Condición de Salida |
| :--- | :--- | :--- | :--- |
| **`SubmergedPatrol`** | Estado base dentro del volumen de agua transversal. | Nada horizontalmente entre límites de su cauce; visible como silueta pálida difusa bajo el shader de agua (más legible si la lámpara del jugador ilumina la superficie). | `SurfaceAmbush` cuando el jugador pisa agua, genera ruido en madera podrida adyacente o entra en su zona horizontal de acecho. |
| **`SurfaceAmbush`** | Presa detectada cerca de la línea de agua. | Asciende justo bajo la superficie alineándose bajo la posición prevista del jugador; genera **ondas concéntricas, burbujas y chapoteo grave** (*telegraph* claro de ~0.5–0.7 s). | `Lunge` cuando el jugador permanece en rango o cae al agua; `SubmergedPatrol` si el jugador cruza a zona elevada segura. |
| **`Lunge`** | Fin de preparación en `SurfaceAmbush`. | Embestida parabólica o rasante hacia arriba/adelante con mordida de alto daño; puede romper tablones podridos o interceptar saltos mal medidos. | `Submerge` tras concluir el arco de ataque, al ser esquivada o si recibe un golpe que la disuade. |
| **`Submerge`** | Fin de `Lunge` o retroceso por daño. | Se hunde levantando salpicadura y entra en enfriamiento breve reposicionándose hacia el centro del canal para evitar *spam* de ataques. | `SubmergedPatrol` al alcanzar profundidad de patrulla y terminar cooldown. |

---

## 4. Presupuesto de Rendimiento Móvil (*Performance Budget*)

El objetivo arquitectónico innegociable es **60 FPS constantes (`16.67 ms` de presupuesto total, meta interna ≤ `11.0 ms` de CPU+GPU)** en dispositivos móviles de gama media y media-baja (referencia: Snapdragon 665/680, MediaTek Helio G85, Apple A12/A13) durante sesiones continuas sin sobrecalentamiento (*thermal throttling*).

### 4.1 Resolución Interna Pixel Art y Adaptación de Pantalla (16:9 a 20:9)

- **Resolución base lógica:** **`480 × 270 px`** (relación exacta `16:9`, tiles de `16 × 16 px` → `30 × 16.875` tiles visibles).
  - En una pantalla moderna de 6" (`1080p` / `2400×1080`), `270 px` verticales escalan por un **factor entero exacto `4×` (`1080 px`)**, logrando píxeles nítidos sin *shimmering* ni artefactos subpíxel.
- **Soporte de Aspect Ratios `16:9` a `20:9` (sin distorsión ni *letterboxing* intrusivo):**
  - Se fija siempre la altura lógica en **`270 px`** y se aplica **expansión horizontal controlada (*viewport overscan*)**:
    - `16:9` → `480 × 270 px`
    - `18:9` → `540 × 270 px`
    - `19.5:9` → `585 × 270 px`
    - `20:9` → `600 × 270 px`
  - **Regla de nivel y cámara:** Las arenas de jefes y salas cerradas definen márgenes de pared/muro arquitectónico extra (`≥ 4 tiles` por lado) para que en pantallas `20:9` nunca se vea vacío fuera del mapa.
  - **Safe Area & HUD:** Los controles táctiles y el HUD superior-izquierdo consultan `SafeAreaManager` (insets de *notch*, Dynamic Island y gesto inferior) y se renderizan en la escena `HudScene` anclados a bordes seguros para nunca quedar cortados ni tapar al protagonista.
- **Reglas de render pixel-perfect:**
  - `pixelArt: true`, `antialias: false`, `roundPixels: true` en cámara y sprites de mundo.
  - Muestreo `GL_NEAREST` en todos los spritesheets y tilesets; las capas de shader de niebla/agua operan en la resolución interna `480..600 × 270` antes del escalado final a pantalla completa (costo de GPU mínimo).

### 4.2 Tabla de Límites Técnicos (Budget Estricto)

| Recurso / Métrica | Límite Máximo (Hard Cap) | Objetivo Óptimo | Estrategia de Cumplimiento |
| :--- | :--- | :--- | :--- |
| **Framerate y Simulación** | 60 FPS bloqueados (`16.6 ms`) | Frame time ≤ `11 ms` | `FixedTimestep` 60 Hz; desacople en pantallas de 90/120 Hz para no duplicar velocidad ni drenar batería. |
| **Draw Calls por Frame** | **≤ 45 draw calls** | `20 – 32 draw calls` | Empaquetado en *Texture Atlases*, capas de Tilemap estáticas fusionadas y partículas compartiendo 1 atlas FX. |
| **Luces Puntuales Dinámicas** | **≤ 8 luces simultáneas** | `2 – 5 luces` | Uniform array de tamaño fijo (`MAX_LIGHTS = 8`) en `lampLight.frag`: 1 lámpara jugador + 1–2 Barriles de Brasa + chispas/focos ambientales. Sin *shadow raymarching* por píxel en gama baja. |
| **Partículas Activas** | **≤ 120 partículas totales** | `60 – 90 partículas` | Ceniza ambiental (50–65), chispas de brasa/parry (20–30), gotas/salpicaduras (20). Todas desde `ObjectPool`. |
| **Tamaño de Texture Atlas** | **≤ 2048 × 2048 px** por atlas | `1024 × 1024 px` | Máximo 3–4 atlases cargados simultáneamente por nivel (Tileset, Parallax, Personajes/Enemigos, FX/UI). |
| **Memoria VRAM (Texturas)** | **≤ 48 MB** por nivel | `20 – 32 MB` | Liberación explícita de texturas del nivel anterior al transicionar entre Niveles 0, 1, 2 y 3. |
| **Memoria RAM Total Proceso** | **≤ 180 MB** | `95 – 140 MB` | Audio ambiental en streaming/decodificación controlada, cero referencias retenidas en cambios de escena, pools acotados. |
| **Voces de Audio Simultáneas** | **≤ 16 voces** (`≤ 12` en ahorro térmico) | `4 – 10 voces` | 2 capas de ambiente + 1 música condicional + pool de SFX con prioridad (parry/telegraph > foley). |
| **Alocaciones JS en `update()`** | **0 alocaciones por frame** | `0 B/frame` | Reutilización de vectores, hitboxes, objetos de evento y buffers de entrada. |
| **Tiempo de Carga Inicial / Nivel** | `< 3.5 s` frío / `< 1.0 s` sala | `< 2.0 s` / `< 0.4 s` | Carga por nivel vertical (solo se precarga el Nivel activo y sus vecinos de transición). |

### 4.3 Degradación Graciosa (*Thermal & Low-End Safeguard*)

El `PerformanceMonitor` muestrea el promedio móvil de frame time cada 3 segundos:
- **Nivel Normal (`≥ 56 FPS`):** Iluminación dinámica completa, shader de refracción + reflejo en corte transversal de agua, niebla animada y 100% de partículas de ceniza.
- **Nivel Reducido (`< 52 FPS` sostenidos o modo "Ahorro Térmico" activado por usuario):**
  1. Reduce partículas de ceniza al 50% (mantiene íntegras las chispas de combate y parry).
  2. Simplifica el shader de agua (mantiene transparencia y silueta de la fauna sumergida por legibilidad de gameplay, omite doble pasada de reflejo).
  3. Reduce la frecuencia de actualización de la niebla decorativa a 30 Hz y recorta el pool de voces de audio simultáneas a `≤ 12` (priorizando siempre `parry`, *telegraphs* y ambiente base).
- **Regla inquebrantable:** Ninguna optimización puede ocultar *telegraphs* de combate, la silueta de fauna sumergida ni el contraste de la lámpara.

---

## 5. Esquema de Persistencia y Datos

### 5.1 Estrategia de Guardado Local y Atomicidad

- **Ubicación:**
  - En **iOS / Android (Capacitor):** Archivo JSON en `Directory.Data` mediante `@capacitor/filesystem` (`saves/slot_0.json` + respaldo `saves/slot_0.bak.json`).
  - En **Web (prototipo/pruebas):** `localStorage` bajo clave versionada `ceniza_valle_save_v1_slot_0`.
- **Escritura Atómica:** Siempre se escribe primero a `.tmp`, se valida la serialización y luego se reemplaza el archivo principal conservando el último respaldo válido `.bak`. Si una escritura se interrumpe por cierre abrupto del teléfono, el juego recupera el `.bak` automáticamente.
- **Disparadores de Auto-Guardado:**
  1. Grabar el `[NOMBRE]` en la placa metálica durante la intro.
  2. Encender o descansar en un **Barril de Brasa**.
  3. Morir (para fijar la nueva **Marca de Ceniza** y evitar pérdida/duplicación).
  4. Recuperar la Marca de Ceniza.
  5. Desbloquear un atajo vertical, abrir una compuerta, recoger un objeto clave o derrotar a un Mini-Jefe/Jefe.
  6. Al pasar la app a segundo plano (`appStateChange` de Capacitor).

### 5.2 Esquema JSON del Archivo de Guardado (`save-slot.schema.json`)

```json
{
  "schemaVersion": 1,
  "slotId": 0,
  "createdAt": "2026-12-13T08:00:00Z",
  "updatedAt": "2026-12-13T08:18:42Z",
  "playTimeSeconds": 1122,
  "deathCount": 2,
  "checksum": "sha256-hex-del-payload",
  "player": {
    "engravedName": "ELENA",
    "hasEngravedPlate": true,
    "hp": 100,
    "maxHp": 100,
    "staminaMax": 100,
    "thermosCharges": 3,
    "thermosMaxCharges": 3,
    "lampOn": true,
    "embers": 240,
    "equippedWeaponId": "weapon_forged_rebar",
    "equippedRelicIds": ["relic_terracotta_charm"]
  },
  "lastEmberBarrel": {
    "levelId": "level_00_bovedas",
    "roomId": "S02_anden_colapsado",
    "barrelId": "barrel_l0_01",
    "spawnX": 544,
    "spawnY": 720
  },
  "ashMark": {
    "active": true,
    "levelId": "level_00_bovedas",
    "roomId": "S03_canal_hondo",
    "x": 1152,
    "y": 736,
    "storedEmbers": 185,
    "createdAtDeathCount": 2
  },
  "worldState": {
    "currentLevelId": "level_00_bovedas",
    "litBarrels": [
      "barrel_l0_01"
    ],
    "unlockedShortcuts": [
      "sc_l0_escalera_compuerta_01"
    ],
    "openedDoors": [
      "door_l0_sala_bombas"
    ],
    "discoveredSecrets": [
      "sec_l0_boveda_oeste"
    ],
    "defeatedBosses": [],
    "collectedWorldItems": [
      "pickup_s01_oil_lamp",
      "pickup_s01_forged_rebar",
      "pickup_s02_ember_thermos",
      "pickup_s02_secret1_cache"
    ],
    "visitedRooms": [
      "S01_sala_despertar",
      "S02_anden_colapsado",
      "S03_canal_hondo"
    ],
    "narrativeFlags": {
      "introWakeCompleted": true,
      "firstParryAchieved": true
    }
  },
  "inventory": {
    "weapons": [
      {
        "itemId": "weapon_forged_rebar",
        "upgradeLevel": 0,
        "acquiredAt": "2026-12-13T08:02:10Z",
        "inspected": true
      }
    ],
    "consumables": [
      {
        "itemId": "item_ember_thermos",
        "quantity": 1,
        "inspected": true
      },
      {
        "itemId": "consumable_thick_oil",
        "quantity": 1,
        "inspected": false
      }
    ],
    "keys": [
      {
        "itemId": "key_sluice_wheel_b2",
        "quantity": 1,
        "inspected": false
      }
    ],
    "relics": [
      {
        "itemId": "relic_terracotta_charm",
        "quantity": 1,
        "inspected": true
      }
    ],
    "loreItems": [
      {
        "itemId": "item_engraved_tag",
        "quantity": 1,
        "inspected": true
      },
      {
        "itemId": "lore_punched_ticket",
        "quantity": 1,
        "inspected": false
      }
    ]
  },
  "settings": {
    "touchControlScale": 1.0,
    "touchControlOpacity": 0.30,
    "hapticsEnabled": true,
    "lowPowerThermalMode": false,
    "audio": {
      "master": 0.85,
      "sfx": 0.9,
      "ambient": 0.8,
      "music": 0.75
    }
  }
}
```

#### Reglas Críticas del Esquema de Guardado

1. **Identidad Diegética (`player.engravedName`):**
   - Longitud permitida: **`1` a `12` caracteres** visibles (letras latinas con acentos básicos, dígitos, guion y espacio; sanitizado en entrada para render seguro en fuente pixel bitmap y lectura limpia dentro de la caja `64 px` del HUD `106×32 px`; si el jugador confirma vacío se aplica el fallback canónico `SIN NOMBRE`).
   - Se inyecta dinámicamente en todo texto que contenga el token `[NOMBRE]` (HUD superior izquierdo, placa metálica en inventario, avisos de descanso en Barril de Brasa y pantalla de muerte).
2. **Semántica de `ashMark` (Marca de Ceniza):**
   - Solo puede existir **una** Marca de Ceniza activa por partida. Si el jugador muere mientras `ashMark.active === true`, la anterior se pierde y se sobrescribe con las brasas acumuladas actuales.
   - Si el jugador muere en agua letal o caída al abismo, `x`/`y` se posicionan automáticamente en el último `safeGroundSnapshot` registrado (último tile sólido seguro pisado antes de caer) para garantizar que la marca sea siempre recuperable.
3. **Reseteo de Enemigos vs. Persistencia Permanente:**
   - Los Vaciados comunes y la fauna fluvial **no** se guardan como muertos en `worldState` (reaparecen al descansar en un Barril de Brasa o morir).
   - Los **atajos desbloqueados**, **Barriles encendidos**, **objetos recogidos**, **secretos revelados con lámpara** y **jefes/mini-jefes derrotados** son permanentes.

### 5.3 Contratos de Datos Estáticos (Integración con Hito 2)

Para que el Greybox del Hito 2 consuma directamente el diseño de Lore, Combate, Arte y Nivel 0 sin código hardcodeado, el motor cargará tres contratos JSON estáticos:

- **`src/data/levels/level-00-bovedas.json`:** Define salas interconectadas (`S01_sala_despertar`..`S07_arena_minijefe`) en unidades de tile (`16×16 px`) bajo `levelId: "level_00_bovedas"`, capas de colisión (`solid`, `oneWay`, `ladder`, `waterVolume`, `hazard`), zonas de oscuridad/secretos iluminables (`lampSecretZones`), puntos de Barril de Brasa (`barrel_l0_01`, `barrel_l0_02`), atajos con ID persistente (`shortcutId`), spawns de enemigos, pickups con `itemIds` canónicos de `docs/02-lore-bible.md` y triggers de cámara/`audioZone` canónicos de `docs/06-audio-atmosphere-design.md` (`awakening`, `platform`, `canal`, `sluice`, `boss_arena`).
- **`src/data/weapons-framedata.json`:** Define por `weaponId` los frames a 60 Hz (`startup`, `active`, `recovery`, `cancelStart`), costo de estamina, daño HP, daño de postura (*stagger*), alcance de hitbox y duración de *hitstop* (golpe ligero y cargado).
- **`src/data/items.json` y `src/data/lore.json`:** Catálogo inmutable de objetos, categorías (`weapon`, `consumable`, `key`, `relic`, `lore`), íconos en el atlas y descripciones poéticas con soporte para interpolación de `[NOMBRE]`.

---

## 6. Hoja de Ruta Técnica hacia el Hito 2 (Tras Aprobación)

Una vez aprobada esta arquitectura y el paquete de documentos del Hito 1 por el usuario, la implementación del **Hito 2 (Prototipo Greybox Jugable del Nivel 0)** seguirá este orden estricto:
1. Inicialización de proyecto Vite + TypeScript + Phaser 3 + Vitest + Capacitor (con configuración `480×270` pixel-perfect y safe areas).
2. Implementación y pruebas unitarias del núcleo determinista (`FixedTimestep`, `UnifiedInputManager`, `StateMachine` del Jugador, `CombatSystem` y `SaveManager`).
3. Escena inicial diegética (`NameEngravingScene`) + HUD mínimo + controles táctiles de dos pulgares probables tanto en PC como en teléfono real por red local.
4. Carga de `level-00-bovedas.json` en Greybox limpio (colisiones, escaleras, agua transversal con Baba-Caimán, primer Barril de Brasa, Vaciados en bucle, mecánica Lámpara ON/OFF y atajo vertical de 3–5 min).
