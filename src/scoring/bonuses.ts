
import { ScoreBonus, ScoreBonusType } from "./score-types";

/**
 * Creates a score bonus.
 * Crea una bonificación de puntuación.
 */
export function createBonus(
    type: ScoreBonusType,
    points: number,
): ScoreBonus {
    // Validate the bonus points.
    // Valida los puntos de la bonificación.
    if (!Number.isFinite(points) || points < 0) {
        throw new Error("Bonus points must be a non-negative number.");
    }

    // Return the created bonus.
    // Devuelve la bonificación creada.
    return { type, points };
}

/**
 * Calculates the total points from a list of bonuses.
 * Calcula el total de puntos de una lista de bonificaciones.
 */
export function sumBonusPoints(bonuses: ScoreBonus[]): number {
    // Validate the bonuses collection.
    // Valida la colección de bonificaciones.
    if (!Array.isArray(bonuses)) {
        throw new Error("Bonuses must be an array.");
    }

    // Validate each bonus before summing its points.
    // Valida cada bonificación antes de sumar sus puntos.
    for (const bonus of bonuses) {
        if (
            !bonus ||
            !Object.values(ScoreBonusType).includes(bonus.type) ||
            !Number.isFinite(bonus.points) ||
            bonus.points < 0
        ) {
            throw new Error("Invalid score bonus.");
        }
    }

    // Return the sum of all bonus points.
    // Devuelve la suma de todos los puntos de bonificación.
    return bonuses.reduce(
        (total, bonus) => total + bonus.points,
        0,
    );
}
