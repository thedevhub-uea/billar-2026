
import {
    ScoreBonus,
    ScoreBonusType,
    ScoreBreakdown,
} from "./score-types";

import {
    createBonus,
    sumBonusPoints,
} from "./bonuses";

import {
    evaluateMultiBallCombo,
    isNumberStreak,
} from "./combos";

/**
 * Contains the information required to calculate a shot score.
 * Contiene la información necesaria para calcular la puntuación de un tiro.
 */
export interface CalculateScoreInput {
    pocketedBalls: number[];
    pointsPerBall: number;
    pointsPerExtraBall: number;
    cushionHits: number;
    cushionBonusPoints: number;
    numberStreakBonusPoints: number;
    chaosClear: boolean;
    chaosClearBonusPoints: number;
    isFoul: boolean;
}

/**
 * Calculates the complete score for a shot.
 * Calcula la puntuación completa de un tiro.
 */
export function calculateScore(
    input: CalculateScoreInput,
): ScoreBreakdown {
    const {
        pocketedBalls,
        pointsPerBall,
        pointsPerExtraBall,
        cushionHits,
        cushionBonusPoints,
        numberStreakBonusPoints,
        chaosClear,
        chaosClearBonusPoints,
        isFoul,
    } = input;

    // Validate the pocketed balls collection.
    // Valida la colección de bolas introducidas.
    if (!Array.isArray(pocketedBalls)) {
        throw new Error("Pocketed balls must be an array.");
    }

    // Validate boolean fields.
    // Valida los campos booleanos.
    if (
        typeof isFoul !== "boolean" ||
        typeof chaosClear !== "boolean"
    ) {
        throw new Error("Foul and Chaos Clear values must be boolean.");
    }

    // Validate all score values.
    // Valida todos los valores de puntuación.
    const numericValues = [
        pointsPerBall,
        pointsPerExtraBall,
        cushionBonusPoints,
        numberStreakBonusPoints,
        chaosClearBonusPoints,
    ];

    if (
        numericValues.some(
            (value) => !Number.isFinite(value) || value < 0,
        )
    ) {
        throw new Error("Score values must be non-negative numbers.");
    }

    // Validate cushion hits.
    // Valida los contactos con las bandas.
    if (!Number.isInteger(cushionHits) || cushionHits < 0) {
        throw new Error("Cushion hits must be a non-negative integer.");
    }

    // Validate pocketed ball numbers.
    // Valida los números de las bolas introducidas.
    if (
        pocketedBalls.some(
            (ball) => !Number.isInteger(ball) || ball < 1,
        )
    ) {
        throw new Error("Pocketed balls must have valid positive numbers.");
    }

    // Prevent duplicate balls in the same shot.
    // Evita bolas duplicadas en un mismo tiro.
    if (new Set(pocketedBalls).size !== pocketedBalls.length) {
        throw new Error("Pocketed balls cannot contain duplicates.");
    }

    // A foul cancels all points and bonuses.
    // Una falta anula todos los puntos y bonificaciones.
    if (isFoul) {
        return {
            basePoints: 0,
            bonusPoints: 0,
            totalPoints: 0,
            bonuses: [],
        };
    }

    // Calculate base points.
    // Calcula los puntos base.
    const basePoints = pocketedBalls.length * pointsPerBall;

    const bonuses: ScoreBonus[] = [];

    // Apply the cushion bonus.
    // Aplica la bonificación por tocar las bandas.
    if (cushionHits > 0 && cushionBonusPoints > 0) {
        bonuses.push(
            createBonus(
                ScoreBonusType.Cushion,
                cushionHits * cushionBonusPoints,
            ),
        );
    }

    // Evaluate the multi-ball combo.
    // Evalúa el combo por introducir varias bolas.
    const combo = evaluateMultiBallCombo(
        pocketedBalls.length,
        pointsPerExtraBall,
    );

    if (combo.bonus && combo.bonus.points > 0) {
        bonuses.push(combo.bonus);
    }

    // Check for a consecutive number streak.
    // Comprueba si existe una racha de números consecutivos.
    if (
        isNumberStreak(pocketedBalls) &&
        numberStreakBonusPoints > 0
    ) {
        bonuses.push(
            createBonus(
                ScoreBonusType.NumberStreak,
                numberStreakBonusPoints,
            ),
        );
    }

    // Apply the Chaos Clear bonus.
    // Aplica la bonificación Chaos Clear.
    if (chaosClear && chaosClearBonusPoints > 0) {
        bonuses.push(
            createBonus(
                ScoreBonusType.ChaosClear,
                chaosClearBonusPoints,
            ),
        );
    }

    // Calculate the final score.
    // Calcula la puntuación final.
    const bonusPoints = sumBonusPoints(bonuses);

    return {
        basePoints,
        bonusPoints,
        totalPoints: basePoints + bonusPoints,
        bonuses,
    };
}
