# T1-03 · Sonidos y gestor de audio

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H4 |
| Tamaño | M |
| Mentor | Responsable de T2-13 |
| Requisitos | RF-04, HU-12, RNF-16 |
| Asignado a | |

## ¿Qué vas a hacer?
Que el juego **suene bien**. Es una de las cosas que más importan para que un tiro "se sienta" bien.

## Lista de sonidos
| Evento | Sonido | Notas |
|---|---|---|
| `ball_collision` | Choque de bolas | Volumen según la velocidad |
| `cushion_hit` | Golpe sordo de banda | Volumen según la velocidad |
| Golpe de taco | "Toc" | Según la potencia |
| `ball_potted` | Bola cayendo en la tronera | **Sube un semitono** con cada bola de racha |
| `pocket_rattle` | Rebote metálico | Para el "¡Casi!" |
| Doblete o triple | Acorde ascendente | |
| Chaos Clear / ronda ganada | Fanfarria corta | |
| Falta | Señal grave y breve | |
| Interfaz | Clic y compra | |

## Pasos guiados
1. Busca sonidos con licencia **CC0** (por ejemplo, freesound.org filtrando por CC0, o Kenney.nl) o grábalos tú. Anota cada uno en `assets/audio/LICENCIAS.md` (archivo, autor, URL, licencia).
2. Convierte a `.ogg` y `.mp3` cortos (menos de 100 KB cada uno) con Audacity.
3. Programa `audio/AudioManager.ts` con Web Audio API: carga, `play(nombre, { volumen, tono })`, máximo de 8 sonidos a la vez, y volúmenes de música y efectos desde los ajustes.
4. Añade una variación aleatoria de tono de ±6 % para que no suene repetitivo.
5. Suscríbete al bus de eventos (tu mentor te enseña cómo) y haz sonar cada evento.
6. Página `/dev/audio` con un botón por sonido.

## Criterios de aceptación
- [ ] Todos los sonidos tienen la licencia registrada.
- [ ] Una racha 1→2→3→4 suena como una escala ascendente.
- [ ] Con el volumen a 0 no suena nada, y el ajuste se respeta tras recargar.
- [ ] No se oyen cortes ni chasquidos con 15 bolas chocando a la vez.
