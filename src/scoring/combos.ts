
import { ScoreBonus, ScoreBonusType } from "./score-types";

export interface ComboResult {
    ballCount: number;
    bonus: ScoreBonus | null;
}

/**
 * Evaluates a multi-ball combo.
 */
export function evaluateMultiBallCombo(pocketedBalls: number, pointsPerExtraBall: number): ComboResult {

    if (!Number.isInteger(pocketedBalls) || pocketedBalls < 0) {
        throw new Error("Pocketed balls must be a non-negative integer.");
    }

    if (!Number.isFinite(pointsPerExtraBall) || pointsPerExtraBall < 0) {
        throw new Error("Points per extra ball must be non-negative.");
    }

    if (pocketedBalls < 2) {
        return {
            ballCount: pocketedBalls,
            bonus: null,
        };
    }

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
 */
export function isNumberStreak(pocketedBalls: number[]): boolean {
    if (pocketedBalls.length < 2) {
        return false;
    }

    for (let index = 1; index < pocketedBalls.length; index++) {
        if (pocketedBalls[index] !== pocketedBalls[index - 1] + 1) {
            return false;
        }
    }

    return true;
}
