# T1-02 · Menú principal, selección de modo y ajustes

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H2 |
| Tamaño | M |
| Mentor | Responsable de T2-09 |
| Requisitos | RF-30, HU-21, HU-27 |
| Asignado a | |

## ¿Qué vas a hacer?
Las pantallas que aparecen antes de jugar.

## Pantallas
1. **Menú principal:** Jugar Run, Duelo, Continuar (solo si hay partida guardada), Ajustes y Créditos.
2. **Nueva Run:** elegir la dificultad de ayudas (Fácil, Normal o Difícil) y, opcionalmente, una semilla.
3. **Duelo:** elegir mesa (Americano o Clásico), modo (Chaos o clásico) y nivel de la CPU.
4. **Ajustes:** volumen general, de música y de efectos; intensidad de efectos; cámara lenta (activada, reducida o desactivada); calidad gráfica (automática, alta o baja); vista por defecto (2D o 3D).

## Pasos guiados
1. Pregunta a tu mentor qué librería de rutas o de estado se usa (o si basta un estado `screen` sencillo).
2. Haz cada pantalla como un componente. Que se pueda navegar con el teclado (Tab y Enter).
3. Guarda los ajustes en `localStorage` mediante un hook `useSettings()`.
4. Al pulsar "Jugar", llama a una función del motor que te dará tu mentor (de momento, un `console.log`).

## Criterios de aceptación
- [ ] Se puede navegar por todo el menú sin ratón.
- [ ] Los ajustes se conservan al recargar la página.
- [ ] "Continuar" solo aparece si existe una partida guardada (simúlalo con una variable).
- [ ] Hay un test E2E con Playwright: abrir Ajustes, cambiar el volumen, recargar y comprobar el valor.
