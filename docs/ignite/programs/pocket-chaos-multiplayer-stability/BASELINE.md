# Punto de partida · 2026-12-20

- main 085f079165efadb04258466877e0cd2e369b4ae4. Rama codex/ignite-rendering-multiplayer-performance y origin en f86590b920bfad6181b3ac2703b538140e44849e. Árbol limpio. Dos worktrees RTX separados. Sin integrar ramas de compañeros.
- [PR 36](https://github.com/thedevhub-uea/billar-2026/pull/36) en borrador, sin hilos ni aprobaciones, cuatro controles verdes en la referencia. Solicitudes a HectorLopGar-Dev y Jmolina24. GitHub confirmó S-Santiago (33344239). Identidad Git por comando. Sin cambio global.
- i7-10700K, RTX 3060 Ti 32.0.16.1088, Windows 11 Pro Insider 26340, 33420196 KiB visibles. Dos IPv4 privadas detectadas, perfil público, IPv6 sin tráfico. NAT, CGNAT, IP pública, DNS, certificados y subida sin verificar.
- [Histórico del PR](../rendering-multiplayer-performance/FINAL_REPORT.md) y [mediciones previas](../rendering-multiplayer-performance/BENCHMARKS.md). Las 76 fases, el máximo urbano de 55,5 ms y los resultados de 256 clientes siguen vinculados a sus ensayos originales.
- Medición nueva previa a B con `pnpm build:worker-test` y `node scripts/club-bench.mjs pre-b`. Chromium 160.0.8195.19, 1280 × 720. Low 144,05 FPS y P95 7,0 ms. High 143,99 y 144,09 FPS con P95 7,1 ms en ambas. Tres muestras, sin atribución causal.
