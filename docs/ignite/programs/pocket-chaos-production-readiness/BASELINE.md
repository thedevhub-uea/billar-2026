# Referencia · 21 de diciembre de 2026

Rama codex/ignite-rendering-multiplayer-performance sincronizada en dd2a0c1e183ae9d3163ca3be55f4c9e6ae762b81. Main en 085f079165efadb04258466877e0cd2e369b4ae4. PR 36 en borrador, sin solicitudes ni hilos, cuatro comprobaciones verdes. Dos worktrees separados y ramas de colaboradores sin integrar.

[Programa de 110 fases](../pocket-chaos-multiplayer-stability/FINAL_REPORT.md) y [76 anteriores](../rendering-multiplayer-performance/PLAN.md). Permanecen como evidencia histórica. La entrada LAN, la dirección manual y el anfitrión personal se consideran SUPERSEDED. Se conservan las herramientas de laboratorio.

Vitest repitió 290 pruebas con 39,92 % de sentencias y 40,39 % de líneas. El build de juego solo tenía 11 ficheros JS, 1290813 bytes y 408873 bytes con gzip nivel 9 sumando archivos individuales. El cliente dependía de /status y /sync en la raíz y confiaba en un secreto de creador para abrir una sala. La autoridad de los turnos, la reconstrucción de tiros de 480 Hz, los eventos y la presentación se reutilizan. El club necesita un proceso persistente adicional a la publicación estática. Se contrastó el [equipo anterior](../pocket-chaos-multiplayer-stability/BASELINE.md) con la nueva serie a unos 60 Hz. No mezclar con la serie anterior de 144 Hz.
