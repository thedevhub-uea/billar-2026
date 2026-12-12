
import { ScoreBonus, ScoreBonusType, ScoreBreakdown } from "./score-types";
import { createBonus, sumBonusPoints } from "./bonuses";

import { evaluateMultiBallCombo, isNumberStreak } from "./combos";

export interface CalculateScoreInput {
    pocketedBalls: number[];
    pointsPerBall: number;
    pointsPerExtraBall: number;
    cushionHits: number;
    cushionBonusPoints: number;
    numberStreakBonusPoints: number;
    chaosClear: boolean;
    chaosClearBonusPoints: number;
}

/**
 * Calculates the complete score for a shot.
 */
export function calculateScore(input: CalculateScoreInput): ScoreBreakdown {
    const { pocketedBalls, pointsPerBall, pointsPerExtraBall, cushionHits, cushionBonusPoints, numberStreakBonusPoints, chaosClear, chaosClearBonusPoints } = input;
    const numericValues = [pointsPerBall, pointsPerExtraBall, cushionBonusPoints, numberStreakBonusPoints, chaosClearBonusPoints];

    if (
        numericValues.some(
            (value) => !Number.isFinite(value) || value < 0,
        )
    ) {
        throw new Error("Score values must be non-negative numbers.");
    }

    if (
        !Number.isInteger(cushionHits) ||
        cushionHits < 0
    ) {
        throw new Error("Cushion hits must be a non-negative integer.");
    }

    if (
        pocketedBalls.some(
            (ball) => !Number.isInteger(ball) || ball < 1,
        )
    ) {
        throw new Error("Pocketed balls must have valid positive numbers.");
    }

    const basePoints = pocketedBalls.length * pointsPerBall;
    const bonuses: ScoreBonus[] = [];

    // Cushion bonus
    if (cushionHits > 0 && cushionBonusPoints > 0) {
        bonuses.push(
            createBonus(
                ScoreBonusType.Cushion,
                cushionHits * cushionBonusPoints,
            ),
        );
    }

    // Multi-ball combo
    const combo = evaluateMultiBallCombo(
        pocketedBalls.length,
        pointsPerExtraBall,
    );

    if (combo.bonus && combo.bonus.points > 0) {
        bonuses.push(combo.bonus);
    }

    // Number streak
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

    // Chaos Clear
    if (chaosClear && chaosClearBonusPoints > 0) {
        bonuses.push(
            createBonus(
                ScoreBonusType.ChaosClear,
                chaosClearBonusPoints,
            ),
        );
    }

    const bonusPoints = sumBonusPoints(bonuses);

    return {
        basePoints,
        bonusPoints,
        totalPoints: basePoints + bonusPoints,
        bonuses,
    };
}
