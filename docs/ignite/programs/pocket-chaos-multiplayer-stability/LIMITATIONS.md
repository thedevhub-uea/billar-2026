# Alcance

- Dos equipos físicos en una LAN, WAN, Safari físico, dispositivos móviles y los Mac reservados siguen en NOT_TESTED. Chromium y WebKit automatizado no sustituyen esas pruebas.
- La identidad es temporal y depende de la pestaña. Una invitación revela acceso a una plaza hasta su consumo o caducidad. Revocar cerrando la sala. El host debe permanecer operativo. No se ofrece emparejamiento público.
- El servidor necesita los módulos de matemáticas utilizados por el solver. No carga gráficos, activos, audio o DOM. Los clientes sí reconstruyen las trayectorias localmente. La corrección al finalizar utiliza la instantánea del servidor.
- La duración mostrada es tiempo de sesión y puede incluir pausas. El guardado de CPU anterior a la sesión no almacena un tiempo acumulado. Los tiempos remotos presuponen relojes aproximadamente alineados.
- Las pruebas visuales automatizadas y la revisión de capturas no equivalen a revisión artística humana. La comprobación de eventos no demuestra fidelidad de audio en todos los dispositivos.

## Estabilidad que aún requiere medición

- El P99 de trabajo supera el intervalo de 30 Hz con 256 clientes sintéticos. Se observaron intervalos irregulares incluso en grupos pequeños. El control de admisión privado se mantiene. Faltan campañas largas con 128 o 256 participantes y respaldo ante caídas del propio PC.
- El máximo histórico de 55,5 ms no reapareció en el recorrido fijo. La instrumentación no permite reconstruir la causa del cuadro anterior. El coste de preparación inicial, las fluctuaciones GPU y las regresiones puntuales de materiales, coche y agua necesitan más muestras.
- Cinco de siete consumidores crecieron en tamaño comprimido. El heap de JS muestreado no incluye toda la memoria nativa o gráfica. Sin lectura térmica ni comparación con el mismo host en una segunda máquina.
- La oclusión permanece experimental y desactivada. TAA, iluminación global dinámica, HLOD, KTX2/Basis, Meshopt, Draco y WebGPU completo quedan fuera de las capacidades verificadas. No se cambiaron políticas CSP para cargar decodificadores.
- El tráfico adverso simulado añade demora y coste por tamaño a los mensajes. No reproduce rutas de operadores, pérdida y retransmisión TCP ni colas reales de subida. Las pruebas controladas de seguridad no certifican producción.
- Los controles de GitHub no ejecutan el recorrido gráfico privado ni la batería Node de WSS. Mantener `pnpm multiplayer:test` en la validación local y repetirla tras cambios de host.
