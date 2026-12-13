# Ceniza en el Valle — Auditoría 60 FPS y Ruta a App Store (iOS)

> **Meta:** 60 FPS bloqueados (`≤ 11 ms` CPU+GPU por frame) en iPhone (A12/iPhone XR en adelante) y publicación limpia en App Store vía Capacitor iOS.

---

## 1. Optimizaciones Aplicadas para 60 FPS en WKWebView (iOS)

1. **Framebuffer Pixel Art Compacto (`480..600 × 270 px`):** Solo `~130k–162k` píxeles internos antes del escalado entero WebGL (`roundPixels: true`, `antialias: false`), evitando sobrecarga de *fill-rate* en pantallas Retina 3×.
2. **Batching de Iluminación 2D (`src/rendering/LightingOverlay.ts`):**
   - Pase aditivo cálido (`warmGlowRT`) consolidado en un único `beginDraw() / batchDraw() / endDraw()` por frame y desactivado (`setVisible(false)`) cuando no hay luces cálidas visibles.
   - Pre-culling de luces de mundo (`≤ 8`) sobre slots prealocados (cero alocaciones de objetos/closures en `update()`).
   - Detección de secretos con `distSq` temprano y *dirty-flag* en `revealGraphics`.
3. **Bucle Caliente Sin Presión de GC (`src/scenes/GameScene.ts`):**
   - `FixedTimestep` determinista a 60 Hz (independiente de pantallas ProMotion 120 Hz).
   - Pools de slots reutilizables para luces, reflejos, posiciones de fauna y partículas (`≤ 120` normal / `≤ 60` modo térmico).
   - Diagnóstico en vivo activable solo con `?fps=1` en la URL (invisible por defecto).

---

## 2. Pasos Exactos para Empaquetar en iOS (Capacitor → TestFlight → App Store)

### Requisitos (en macOS con Xcode 15+)
```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/haptics @capacitor/screen-orientation @capacitor/filesystem
npx cap init "Ceniza en el Valle" "com.cenizaenelvalle.game" --web-dir dist
npm run build
npx cap add ios
```

### Configuración Crítica en Xcode / `Info.plist`
1. **Orientación Horizontal Obligatoria:** En `ios/App/App/Info.plist`, restringir `UISupportedInterfaceOrientations` a `UIInterfaceOrientationLandscapeLeft` y `UIInterfaceOrientationLandscapeRight`.
2. **Fullscreen y Safe Area:** Activar `UIStatusBarHidden = true` y `UIViewControllerBasedStatusBarAppearance = false`; el CSS ya respeta `env(safe-area-inset-*)` para Dynamic Island y barra Home.
3. **WKWebView 60 FPS y Audio:** Desactivar *bounce* (`webView.scrollView.bounces = false`) y permitir reproducción de WebAudio sin interrupción silenciosa en `AppDelegate.swift`.
4. **Háptica Nativa:** Conectar `@capacitor/haptics` en `GameScene` para pulso ligero en golpe, doble pulso en **Parry** y pulso pesado en **Riposte**.

### Flujo de Publicación
1. **Sincronizar cambios web:** `npm run build && npx cap sync ios && npx cap open ios`.
2. **Validar 60 FPS en iPhone físico:** Ejecutar en modo *Release* con Xcode Instruments (**Core Animation FPS** y **GPU Driver**), verificando `60 FPS` estables y `< 180 MB` RAM en `S03 El Canal Hondo` y `S07 Arena`.
3. **TestFlight y App Store Connect:** *Product → Archive* → subir a App Store Connect → prueba interna en TestFlight → enviar a revisión con capturas `6.7"` / `6.1"` en horizontal (sin marcas ni política).
