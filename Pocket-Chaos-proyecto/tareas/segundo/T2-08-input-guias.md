# T2-08 · Input de tiro y guías por dificultad

| Campo | Valor |
|---|---|
| Nivel | 2º |
| Hito | H2 |
| Tamaño | M |
| Depende de | T2-04, T2-06 |
| Requisitos | RF-03, RF-14, RF-15, RF-16, HU-01, HU-02, HU-04, HU-05 |
| Asignado a | |
| Revisor | |

## Entregables
- **Apuntado** con el ratón en las dos vistas (raycast contra el plano de la mesa). Ajuste fino con `Shift` o con las flechas.
- **Potencia:** mantener pulsado carga, soltar dispara. Barra visible; con `Esc` se cancela.
- **Efecto:** selector circular del punto de impacto (con teclado WASD en modo fino).
- **Bola en mano:** arrastrar la blanca con validación (no puede quedar solapada ni fuera del paño).
- **Guías:** en Fácil, la blanca hasta el primer contacto, su rebote y la dirección de la bola objeto. En Normal, la blanca hasta el primer contacto. En Difícil, nada. Se calculan con raycast geométrico (o una simulación corta) **sin afectar a la física**.
- Soporte táctil básico (opcional, no bloqueante).

## Criterios de aceptación
- [ ] No se puede tirar en un estado que no sea `aiming` o `charging`.
- [ ] La guía de Fácil coincide con la trayectoria real en tiros sin efecto (tolerancia de unos 2 cm).
- [ ] Hay un test E2E: apuntar, cargar y soltar dispara un tiro.
