# Ceniza en el Valle — Expansión Jefe Final: EL SILBÓN (3 Fases)

> **Entidad:** `EL SILBÓN, PENITENTE DEL VALLE` (Fases 1–2) → `EL SILBÓN, CENIZA DEL MANDADOR` (Fase 3)
> **Ubicación:** `S07_arena_minijefe` (*Andén Sumergido · Santuario de Hueso*) · Acceso rápido de prueba: `/?boss=1`
> **Tono:** *Slave Knight Gael / Bloodborne* — horror gótico-brutalista, 0 folclorismo colorido, 0 marcas/política.

---

## 1. Lore Adaptado al Valle

Antes de La Fractura, el valle ya cargaba culpas más viejas que el concreto. Cuando La Calima Negra sepultó las quebradas y detuvo los trenes, un penitente sin rostro descendió desde la montaña cargando un saco descomunal de huesos calcificados y cadenas oxidadas. Su sombrero deformado oculta un vacío de escarcha; bajo el abrigo raído arden aún los surcos diagonales del mandador que lo condenó.

Quien aún conserva su `[NOMBRE]` lo escucha antes de verlo: **si el silbido suena fuerte contra la bóveda, el penitente camina lejos; si apenas se distingue entre la bruma fría, ya respira detrás de `[NOMBRE]`**.

---

## 2. Arquitectura FSM de 3 Fases (`MachinistBossActor` / `boss_silbon`)

| Fase | Umbral HP | Título en Barra de Jefe | Identidad y Moveset | Música (`boss_arena`) |
| :--- | :---: | :--- | :--- | :--- |
| **Fase 1: El Peso del Saco** | `100% – 65%` | `EL SILBÓN, PENITENTE DEL VALLE` | Encorvado bajo el saco. Barrido amplio parreable (`bone_sack_sweep`), zarpazo escuálido (`gaunt_claw_reach`), **Metralla Ósea** (`emitBoneShrapnel`) y **Conteo de Huesos** (`silbon_bone_count_clack` ~2.6 s: interrumpible con **Golpe Pesado** → `Staggered` crítico; si completa el conteo libera onda de choque que daña HP y apaga la lámpara). | `phase1` (chelo grave + viento helado) |
| **Fase 2: El Silbido Invertido** | `65% – 30%` | `EL SILBÓN, PENITENTE DEL VALLE` | Se estira hasta rozar `96 px`. Niebla más densa y **Paradoja Acústica Do–Si** (`playSilbonWhistle(d)`): silbido fuerte (`d = 0.9`) = ventana segura para curar; silbido susurrado (`d = 0.12`) = emboscada a `34 px` detrás del jugador con **3 cues visuales simultáneos**. **Contramedida táctica:** apagar la lámpara (`OFF`) durante el silbido débil hace fallar la emboscada y deja a El Silbón aturdido (`Staggered`). | `phase2` (percusión de saco + cuerdas disonantes con *ducking*) |
| **Fase 3: Ceniza del Mandador** | `30% – 0%` | `EL SILBÓN, CENIZA DEL MANDADOR` | Chasquido seco (`silbon_whip_crack`), espalda abierta con marcas ardientes de brasa (`#FF7A2F`/`#FFB347`), combos veloces con estelas ardientes (`emitEmberTrail`), *Bone-Sack Slam* sísmico e invocación de **Los Turecos** (`TURECO_HOUND_SHEET`, perros espectrales de ceniza con `silbon_tureco_bark` que cruzan a ras de suelo y hacen retroceder brevemente al propio Silbón si pasan junto a él). | `phase3` (coro sombrío en crescendo fúnebre → silencio total al morir) |

---

## 3. Paradoja Acústica Invertida y Accesibilidad Móvil (3 Cues)

La escala venezolana `Do5 → Re5 → Mi5 → Fa5 → Sol5 → La5 → Si5` con leve caída espectral usa atenuación invertida respecto a la distancia normalizada `d ∈ [0, 1]`:

```text
gain(d) = 0.14 + 0.78 * d²        // d → 1 (lejos): fuerte y brillante (seguro curar)
lpfHz(d) = 1400 + 4600 * d        // d → 0 (detrás): susurro tenso + ducking de música
```

Para garantizar 100% jugabilidad en móviles sin volumen o en entornos ruidosos, toda emboscada de silbido bajo dispara **3 cues visuales simultáneos**:
1. **Congelación de Ceniza (`ash.setAshFreeze(400)`):** Todas las partículas de ceniza en pantalla se detienen en el aire durante `400 ms`.
2. **Parpadeo Violento de Lámpara:** La lámpara del jugador sufre disrupción breve (`flickerRemainingMs = 500 ms`).
3. **Destello de Emboscada (`ash.emitWhistleDangerFlash(ambushX, y)`):** Rastro de polvo blanco y destello pálido exacto en el flanco donde aparecerá El Silbón, marcando la ventana justa de **Parry**, **Esquive** o **Lámpara OFF**.

---

## 4. Objetos Secretos de Debilidad (Expansión Nivel 1–3)

1. **El Mandador (Látigo de Cuero Calcinado):** Al usarlo o equiparlo como reliquia, cada golpe cargado inflige `+35%` de daño de postura y provoca un retroceso breve al despertar la memoria de su castigo.
2. **Resina de Ají Carbonizado:** Consumible que cubre el arma en brasa ácida; reduce el tiempo de Conteo de Huesos e inflige quemadura sostenida durante la Fase 3.
3. **Silbato del Sabueso (Hueso Perforado):** Al soplarlo durante la Fase 3, atrae momentáneamente a **Los Turecos** hacia la posición de El Silbón, interrumpiendo su combo y abriendo una ventana segura de curación.

---

## 5. Dos Finales Ligados a `[NOMBRE]`

1. **Final I — *El Silbido se Apaga* (Derrota Estándar):** El Silbón suelta el saco, cae de rodillas mirando hacia la silueta del valle y su sombrero vacío se disuelve en ceniza blanca. Banner: `EL SILBIDO SE APAGA` · *"Los huesos caen en silencio ante [NOMBRE]."* Se enciende `barrel_l0_02` y se abre el ascenso hacia el Nivel 1.
2. **Final II — *Testigo del Penitente* (Con los 3 Objetos Secretos / `[NOMBRE]` intacto sin perder Marca de Ceniza):** Antes de desvanecerse, el penitente deja caer su último hueso grabado. La placa metálica de `[NOMBRE]` absorbe el *Rescoldo del Saco de Ceniza*, revelando que recordar tu nombre no solo evita vaciarte: puede absolver a quienes la montaña condenó.
