## 🛠️ Grupo 5 — Infraestructura, Motor de Partida y Guardado

## 📋 Descripción General

Este grupo, formado por **alumnos de 2º**, prepara la base sobre la que trabajan todos los demás y se asegura de que el juego llegue a los jugadores. Es el primer grupo que arranca, porque los demás dependen de él para empezar.

El trabajo incluye el repositorio y las normas de trabajo, los tipos y eventos comunes, el motor que dirige la partida, el guardado del progreso y la publicación del juego.

## 🎯 Objetivo

Conseguir que cualquier persona pueda instalar el proyecto en cinco minutos, que el trabajo de los siete grupos encaje sin problemas y que el juego guarde el progreso y esté publicado al final del año.

## ⚙️ Funcionamiento

### Repositorio y Normas

El repositorio tiene una estructura clara, un README que explica cómo instalarlo y comprobaciones automáticas que ejecutan los tests y el linter antes de aceptar cualquier cambio en `main`.

### Tipos y Eventos Comunes

La carpeta `shared/` define los datos que se pasan los grupos entre sí (bolas, tiros, puntuaciones, poderes) y los eventos del juego (bola metida, falta, fin de ronda).

### Motor de Partida

El motor dirige el bucle principal y decide qué toca en cada momento: apuntar, simular el tiro, puntuar, pasar turno, abrir la tienda o terminar la partida. Es el punto donde se conecta el trabajo de todos los grupos.

### Guardado y Cuentas

La partida se guarda en el navegador para continuarla al recargar la página. Más adelante, un servidor con cuentas de usuario permite sincronizar el progreso entre ordenadores.

### Conexión con Otros Grupos

- Da a **todos** el repositorio, las normas y los tipos comunes, y ayuda a los grupos de 1º a ponerlo en marcha.
- Conecta en el motor de partida el trabajo del resto de grupos.
- Recibe del **Grupo 4** el estado de la partida para guardarlo.

## 📌 Requisitos Técnicos

- Configurar el proyecto con Node.js, pnpm, tests y linter
- Configurar la integración continua para que no se pueda subir a `main` código con tests rotos
- Implementar el guardado local y el backend de cuentas con Django
- Manejar los casos de partida guardada antigua o dañada sin que el juego se rompa
- Publicar el juego en el servidor del club, instalable como aplicación web (PWA)

## 💡 Sugerencias

- Representar las fases de la partida como una máquina de estados
- Usar clases como `GameEngine`, `EventBus` y `SaveManager`
- Guardar un número de versión junto a cada partida para poder migrar datos antiguos
- Reservar tiempo cada semana para resolver dudas de instalación del resto de grupos

## ✅ Criterios de Aceptación

- [ ] El proyecto se instala y arranca siguiendo solo el README
- [ ] No se puede subir a `main` código con tests rotos
- [ ] Al recargar la página se continúa la partida donde se dejó
- [ ] El progreso se sincroniza entre ordenadores al iniciar sesión
- [ ] El juego está publicado y accesible desde el servidor del club
