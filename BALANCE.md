# BALANCE · BENEATH WARAIRA

## Fase 2 · Valores centralizados independientes de FPS (`src/config/physicsConstants.ts`)
| Parámetro | Valor | Equivalencia @ 60 Hz |
|---|---|---|
| Margen de salto tras borde (*coyote time*) | `100 ms` | `6f` |
| Entrada anticipada salto / ataque | `120 ms` | `7f` |
| Ventana de esquive (*dodge buffer*) | `150 ms` | `9f` |
| Invulnerabilidad al esquivar (*i-frames*) | `200 ms` | `12f` (desde `f0`) |
| Ventana activa de *parry* | `160 ms` | `10f` (`±2f` graze) |
| Pausa de impacto ligero / pesado (*hitstop*) | `45 ms` / `85 ms` | `3f` / `5f` |
| Centrado asistido en escalera (solo al pulsar ↑/↓) | `±10 px` | — |
| Cámara: zona muerta / anticipación H / previsión caída | `14×10 px` / `12%` / `+28 px` | `0.25×` en *reduced-motion* |
