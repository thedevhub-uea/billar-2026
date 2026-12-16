
/**
 * Types of bonuses available in the arcade scoring system.
 * Tipos de bonificaciones disponibles en el sistema de puntuación arcade.
 */
export enum ScoreBonusType {
    Cushion = "cushion",
    NumberStreak = "number-streak",
    MultiBallCombo = "multi-ball-combo",
    ChaosClear = "chaos-clear",
}

/**
 * Represents an individual bonus awarded after a shot.
 * Representa una bonificación individual obtenida después de un tiro.
 */
export interface ScoreBonus {
    type: ScoreBonusType;
    points: number;
}

/**
 * Represents the complete score breakdown for a shot.
 * Representa el desglose completo de puntuación de un tiro.
 */
export interface ScoreBreakdown {
    basePoints: number;
    bonusPoints: number;
    totalPoints: number;
    bonuses: ScoreBonus[];
}
