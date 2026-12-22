# Riesgos y responsables

| Prioridad | Riesgo | Acción | Responsable |
| --- | --- | --- | --- |
| Bloqueante | Nginx no reenvía WebSocket | Aplicar y probar las [dos líneas](PLATFORM.md#cambio-imprescindible-en-nginx) | Administrador del servidor |
| Alta | Pérdida de la clave o del disco | Guardar la clave en el gestor del club y sacar copias del servidor | Administrador del servidor |
| Alta | La Raspberry Pi podría ser más lenta que los límites ensayados. Otros procesos pesados en el servidor también alargan la espera tras un tiro: en el equipo de pruebas saturado llegó a 5,5 s | Jugar dos partidas a la vez y mirar `memory` y la espera tras cada tiro antes de anunciarlo | Administrador del servidor |
| Media | Pérdida de progreso al cerrar la pestaña | Avisar a los jugadores o publicar en un subdominio propio | Junta |
| Media | Las 12 plazas ocupadas por pocas personas | Vigilar `online/status`. Bajar `IGNITE_MAX_PER_ADDRESS` si hace falta | Administrador del panel |
| Media | Alias ofensivos entre invitados | Desactivar invitados con `IGNITE_GUESTS=false` deja Online sin acceso. No hay moderación | Junta |
| Media | Una versión nueva de Node cambia `node:sqlite` | El CI prueba Node 22. Repetirlo antes de cambiar la imagen de la plataforma | Equipo de Pocket Chaos |
| Baja | Registro del contenedor sin rotación | Revisar su tamaño cada trimestre | Administrador del servidor |
| Pendiente | Aspecto, sonido, accesibilidad y privacidad sin revisión humana | Revisarlos antes de abrir la web | Equipo de Pocket Chaos y junta |
