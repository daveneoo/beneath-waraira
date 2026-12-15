# GAME_DESIGN · BENEATH WARAIRA

## Fase 3 · Combate y reaparición
- **Controles:** `J`/`Z` toque ligero y carga pesada; `K`/`X` *parry* neutral (`160 ms`) o esquive direccional (`200 ms` i-frames desde `f0`), con equivalentes táctiles icónicos automáticos.
- **Armas iniciales diferenciadas:**
  - **Cabilla Forjada:** Precisión, alcance medio (`34/38 px`) y **+20% bonificación de daño tras *parry*** (`CombatSystem.ts`).
  - **Machete Mellado:** Alta velocidad (`5f` startup, `12 ST`), combos fluidos y doble arco.
  - **Tubería Pesada:** Ruptura de postura (`42/105` poise), gran alcance (`40/42 px`) y recuperación larga.
- **Enemigos diferenciados:** *El Olvidado* (lento), *El Arrastrado* (silueta baja `0.72×`), *Vigía de Ceniza* (alto `1.08×`, sensible a la luz), *La Maraña* (arácnido veloz con brillo rojo `0.4 s`), *Ánima de Brasa* (orbes carmesí reflejables con *parry*).
- **Santuario y reaparición:** Barriles encendidos protegen un radio de `44 px`; cero daño inevitable fuera de cámara; reaparición en `2.4 s` (`< 3 s`) conservando atajos y explicando la recuperación de la *Marca de Ceniza*.
