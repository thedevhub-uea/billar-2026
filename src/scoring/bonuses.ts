
import { ScoreBonus, ScoreBonusType } from "./score-types";

/**
 * Creates a score bonus.
 */
export function createBonus(type: ScoreBonusType, points: number): ScoreBonus {
    if (!Number.isFinite(points) || points < 0) {
        throw new Error("Bonus points must be a non-negative number.");
    }

    return { type, points };
}

/**
 * Calculates the total points from a list of bonuses.
 */
export function sumBonusPoints(bonuses: ScoreBonus[]): number {
    return bonuses.reduce((total, bonus) => total + bonus.points, 0);
}
