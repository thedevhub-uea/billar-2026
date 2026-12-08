# Pocket Chaos · Revisión inicial de la documentación

Fecha: 2026-12-08
Alcance: revisión de la documentación (`Pocket-Chaos-docs/`). No existe todavía código; la valoración es del diseño, no de un juego jugable.

---

## 1. Puntos fuertes

- **Arquitectura técnica sólida.** Física 2D con paso fijo y subpasos, reglas como funciones puras y CPU en Web Worker usando el mismo motor físico. Es el enfoque correcto y el estudio de referencia está bien aprovechado.
- **Cámara lenta bien resuelta.** Pre-simular el tiro y reproducirlo con tiempo escalado permite que la ralentización empiece *antes* del evento sin alterar el resultado físico.
- **Documentación honesta.** Distingue lo confirmado por el promotor (C) de las propuestas (P) y registra las preguntas bloqueantes (D-01…D-12).

---

## 2. Problemas detectados

### 2.1 Conflicto entre jugar contra la CPU y el roguelike (D-02) — prioridad máxima
El modelo de referencia (Balatro) funciona porque es solitario frente a un objetivo de puntos. En un billar a turnos, cada bola que emboca la CPU es una bola menos para los combos del jugador. Los multiplicadores por orden, doblete y limpieza dependen del control de la mesa, que la CPU rompe.

**Propuesta:**
- Modo roguelike: el jugador juega solo, con tiros limitados y objetivo de puntos.
- La CPU se reserva para el modo pool tradicional o como "jefe" que modifica las condiciones de la ronda.

### 2.2 La regla de orden numérico es incoherente (D-03)
Ejemplo confirmado: secuencia 1,2,4,5,6 → cuentan 1,2,5,6. Pero:
- El 1 inicia racha y **cuenta**.
- El 4 inicia racha y **no cuenta**.

No existe una regla única que produzca ese resultado. Opciones coherentes:

| Opción | Regla | Resultado con 1,2,4,5,6 |
|---|---|---|
| A | La bola que inicia racha no cuenta | Cuentan 2, 5, 6 (factor máx. 1,2 por tramo) |
| B | La bola que inicia racha sí cuenta | Cuentan 1, 2, 4, 5, 6 |

**Acción:** que el promotor elija antes de escribir el test SCORE-01.

### 2.3 Alcance demasiado grande para 14 voluntarios sin calendario
Incluye 2D+3D, CPU, roguelike con tienda/cartas/amuletos, carambola, Django + PostgreSQL, sincronización entre dispositivos y PWA. Riesgo alto de no cerrar ninguna versión.

**Propuesta de recorte:**
- **Fuera de la primera versión:** carambola (otra geometría, otras reglas, otra IA; prácticamente un segundo juego).
- **Retrasar:** backend y cuentas. El guardado local basta hasta H7.
- **Prioridad absoluta:** que el tiro "se sienta bien". Si eso falla, ningún multiplicador lo compensa.

### 2.4 Multiplicadores con crecimiento descontrolado
Orden × doblete × cartas × amuletos × Arcoíris (x3) se multiplican entre sí, y la curva de ronda llega a 400.000 sin ningún equilibrado. Es normal en un roguelike, pero requiere una simulación de equilibrio de puntuación temprana (hoja de cálculo o script).

### 2.5 WIN por "todas a la vez" se vuelve trivial (D-04)
Si "todas las restantes" es válido, embocar la última bola sería siempre WIN. Hay que exigir un mínimo de bolas en el mismo tiro o la mesa completa inicial.

---

## 3. Siguiente paso recomendado

Antes de seguir ampliando documentación, construir un **prototipo mínimo (H1–H2)**:
- Mesa en vista cenital, apuntado, potencia y tiro.
- Física básica con bandas y troneras.
- Puntuación base en modo solitario.

Con eso jugable, resolver D-01, D-02, D-03 y D-04 probando el juego, no sobre el papel.

---

## 4. Resumen de decisiones a llevar a la próxima reunión

| ID | Pregunta | Recomendación |
|---|---|---|
| D-01 | ¿"Clásico" = carambola o pool? | Pool; carambola fuera de v1 |
| D-02 | ¿Cómo se gana una ronda roguelike? | Solitario con objetivo de puntos; CPU en otro modo o como jefe |
| D-03 | Regla de orden numérico | Elegir opción A o B (el ejemplo actual no es coherente) |
| D-04 | Condición de WIN | Mínimo de bolas en un tiro o mesa completa |
| — | Equilibrado de multiplicadores | Simulación temprana antes de fijar la curva de rondas |
| — | Backend | Posponer hasta H7 |
