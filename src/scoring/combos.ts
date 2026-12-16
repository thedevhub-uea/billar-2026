
import { ScoreBonus, ScoreBonusType } from "./score-types";

/**
 * Represents the result of evaluating a multi-ball combo.
 * Representa el resultado de evaluar un combo de varias bolas.
 */
export interface ComboResult {
    ballCount: number;
    bonus: ScoreBonus | null;
}

/**
 * Evaluates a multi-ball combo.
 * Evalúa un combo de varias bolas.
 */
export function evaluateMultiBallCombo(
    pocketedBalls: number,
    pointsPerExtraBall: number,
): ComboResult {
    // Validate the number of pocketed balls.
    // Valida la cantidad de bolas introducidas.
    if (!Number.isInteger(pocketedBalls) || pocketedBalls < 0) {
        throw new Error("Pocketed balls must be a non-negative integer.");
    }

    // Validate the points awarded per extra ball.
    // Valida los puntos otorgados por cada bola adicional.
    if (!Number.isFinite(pointsPerExtraBall) || pointsPerExtraBall < 0) {
        throw new Error("Points per extra ball must be non-negative.");
    }

    // A combo requires at least two pocketed balls.
    // Un combo requiere introducir al menos dos bolas.
    if (pocketedBalls < 2) {
        return {
            ballCount: pocketedBalls,
            bonus: null,
        };
    }

    // Calculate bonus points for each additional ball.
    // Calcula los puntos adicionales por cada bola extra.
    const bonusPoints = (pocketedBalls - 1) * pointsPerExtraBall;

    return {
        ballCount: pocketedBalls,
        bonus: {
            type: ScoreBonusType.MultiBallCombo,
            points: bonusPoints,
        },
    };
}

/**
 * Checks whether pocketed balls follow ascending numerical order.
 * Comprueba si las bolas introducidas siguen un orden numérico ascendente.
 */
export function isNumberStreak(pocketedBalls: number[]): boolean {
    // Validate the pocketed balls collection.
    // Valida la colección de bolas introducidas.
    if (
        !Array.isArray(pocketedBalls) ||
        pocketedBalls.some(
            (ball) => !Number.isInteger(ball) || ball < 1,
        )
    ) {
        throw new Error("Pocketed balls must contain valid positive integers.");
    }

    // A streak requires at least two balls.
    // Una racha requiere al menos dos bolas.
    if (pocketedBalls.length < 2) {
        return false;
    }

    // Check that every ball is consecutive and ascending.
    // Comprueba que cada bola sea consecutiva y ascendente.
    for (let index = 1; index < pocketedBalls.length; index++) {
        if (pocketedBalls[index] !== pocketedBalls[index - 1] + 1) {
            return false;
        }
    }

    return true;
}
