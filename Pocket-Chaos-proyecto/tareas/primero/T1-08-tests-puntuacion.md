# T1-08 · Tests de puntuación (casos de prueba)

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H4 (puede empezar en H0) |
| Tamaño | S |
| Mentor | Responsable de T2-12 |
| Requisitos | RF-06…RF-09, HU-08…HU-10 |
| Asignado a | |

## ¿Qué vas a hacer?
Antes de que exista el motor de puntuación, escribir **qué debe salir** en cada caso. Es como hacer el solucionario de un examen antes de corregirlo. Esta técnica se llama TDD.

## Pasos guiados
1. Estudia bien [docs/04 §3.3](../../docs/04-reglas-y-diseno.md). Haz 3 ejemplos a mano en papel.
2. Crea `scoring/__tests__/casos.test.ts`. Cada caso describe los eventos (qué bolas entran, en qué orden y con cuántas bandas) y el resultado esperado.
3. Casos mínimos (al menos 25):
   - 1 bola sin bandas → 100.
   - 1 bola con 2 bandas → 150.
   - Bola con 2 bandas que **no** entra → 0.
   - Doblete sin bandas con bolas no consecutivas (3 y 7) → (100+100)×2 = 400. Doblete con 1 y 2 → (100+120)×2 = 440.
   - La secuencia 1,2,4,5,6 en tiros separados → factores 1,0/1,2/1,0/1,2/1,4.
   - Racha que sobrevive a un tiro fallido.
   - Racha rota por una falta.
   - Chaos Clear con 3 bolas restantes; caso con 2 bolas restantes (no es Chaos Clear).
   - Bola con 6 bandas (tope de 4).
   - Dos bolas que entran en el mismo tick (desempate por número).
   - Casos con modificadores de ejemplo (×2 y ×3) para comprobar el orden.
4. Marca los tests como `it.todo` o `it.skip` hasta que el motor exista. Luego tu mentor los activa.
5. Si encuentras un caso que la regla no deja claro, **anótalo** y llévalo a la reunión. Eso también es un gran resultado.

## Criterios de aceptación
- [ ] 25 casos o más, cada uno con un comentario que explica el cálculo.
- [ ] Al menos 1 ambigüedad de las reglas detectada y documentada (o la confirmación de que no hay ninguna).
