# Beneath Waraira · Las bóvedas del río

Partida de expansión sobre main ba9dd73. El HTML portátil se abre directamente en el navegador. El archivo fuente del nivel está en `src/data/levels/level-00-bovedas.json`. El plano en `docs/Waraira_V2_Mapa.svg` es una guía de recorrido. El JSON define las colisiones exactas.

## Recorrido

Usa S o ↓ sobre la rejilla del Colector C-1 en S04. Llega al mercado, enciende el barril para fijar el retorno y explora las escaleras laterales. En móvil usa abajo en el control direccional. Para subir usa W o ↑. B-2 vuelve a Estación 04. Las palancas inferiores abren T-1 en Talleres y G-3 en el Santuario. El Vestíbulo Norte se conserva sin enlace vertical a la expansión. Puedes completar la ruta original sin hacer el ritual.

En S07, derrota a El Silbón y usa el barril del este. Sube la escalera de la derecha, camina hacia la izquierda hasta los primeros peldaños y salta hacia arriba y la derecha. Pulsa E al ver el aviso de superficie.

## Secretos y recompensas · spoilers

- Busca tres rayas lilas. Ilumínalas con L o C y recoge el objeto con E. Las ofrendas están en el extremo inferior oeste de Talleres, el piso intermedio del Mercado y el escalón al este del agua de Catacumbas.
- En el piso intermedio de S12, ilumina el muro junto a la inscripción III. Cruza hacia el este. En el altar de la Capilla Ahogada apaga la lámpara y toma la Caña Bendita. Se equipa automáticamente. También puedes usar 4, el menú de pausa o el icono de equipo tras desbloquearla.
- Dulce penitencia recupera 5 de vida cada tres impactos con intervalos de hasta 3,6 segundos. Luz de melaza ilumina cerca del jugador sin activar los secretos. Bendición del valle aumenta 25 % el daño contra Ánimas, La Campanera y El Silbón.
- Busca la radio en la planta alta del taller. Agáchate sin luz sobre el vagón U-042 para oír su respuesta.
- Salta la onda baja del Remachador. Al vencerlo, la recuperación de resistencia aumenta un 20 %. Usa la lámpara para acortar la onda de La Campanera. Vencerla amplía el halo de luz en 22 px. Ambos quedan derrotados al descansar.
- Los 30 enemigos incluyen fauna, los dos minijefes y El Silbón. Los 32 puntos de recogida incluyen ofrendas y la reliquia. Hay 9 secretos y 3 barriles.

## Desarrollo y pruebas

Desde el directorio del proyecto usa Node 22 o superior y ejecuta `npm ci`, luego `npm run dev`. Para ejecutar la batería usa `npm test`. Para compilar usa `npm run build` (web) o `npm run build:portable` (archivo único en dist-portable/index.html). El sitio web se sirve desde el contenido de dist. La versión portátil incorpora el silbido en el HTML.

Los guardados usan el almacenamiento local del navegador. El archivo descargado y el sitio público tienen orígenes distintos. Para conservar tu partida en una misma versión elige Continuar. Grabar placa inicia una partida nueva.

Se verificaron en Chromium las conexiones inferiores, el ritual, el equipo, el guardado, el comportamiento de los minijefes y la salida. Las pruebas dirigidas usaron posicionamiento por sector, pasos de simulación e invocación del evento de derrota del jefe para la salida. Queda pendiente una partida completa sin ayudas, el balance con jugadores y las pruebas en teléfonos físicos.
