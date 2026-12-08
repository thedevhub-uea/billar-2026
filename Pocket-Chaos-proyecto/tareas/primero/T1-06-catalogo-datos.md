# T1-06 · Catálogo de habilidades en datos

| Campo | Valor |
|---|---|
| Nivel | 1º |
| Hito | H5 |
| Tamaño | S |
| Mentor | Responsable de T2-15 |
| Requisitos | RF-10, RF-11, RF-12 |
| Asignado a | |

## ¿Qué vas a hacer?
Pasar todo el catálogo de [docs/04 §7](../../docs/04-reglas-y-diseno.md) a **datos** que el motor pueda leer, con sus textos para el jugador.

## Pasos guiados
1. Con tu mentor, define el tipo TypeScript de una entrada, por ejemplo:
   ```ts
   interface CatalogEntry { id: string; kind: 'ball'|'amulet'|'card'; name: string;
     description: string; rarity: 'common'|'rare'|'epic'|'legendary'; price?: number;
     icon: string; unlock?: { counter: string; value: number }; params: Record<string, number> }
   ```
2. Crea `abilities/catalog.ts` con todas las bolas, amuletos y cartas.
3. Escribe descripciones **cortas y claras** (15 palabras como máximo) usando números concretos: "×3 al tiro en que entra", no "triplica bastante".
4. Escribe un test que compruebe que no hay IDs repetidos, que todo tiene precio si es comprable y que todo amuleto tiene una condición de desbloqueo.
5. Propón 3 cartas nuevas originales (solo los datos y su descripción) para que el equipo las valore.

## Criterios de aceptación
- [ ] Están todas las entradas de docs/04 §7.
- [ ] El test de validación pasa.
- [ ] Un compañero que no conoce el juego entiende cada descripción (pruébalo con 2 personas).
