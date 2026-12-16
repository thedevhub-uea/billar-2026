
/**
 * Represents the result of a simulated shot.
 * Representa el resultado de un tiro simulado.
 */
export interface ShotEvaluationInput {
    pocketedBalls: number;
    cueBallPositionScore: number;
    isFoul: boolean;
    isWinningShot: boolean;
}

/**
 * Represents the evaluation of a simulated shot.
 * Representa la evaluación de un tiro simulado.
 */
export interface ShotEvaluation {
    score: number;
    isValid: boolean;
    isWinningShot: boolean;
}

/**
 * Defines the weights used to evaluate a shot.
 * Define los pesos utilizados para evaluar un tiro.
 */
const EVALUATION_WEIGHTS = {
    pocketedBall: 100,
    cueBallPosition: 0.5,
    winningShot: 1000,
} as const;

/**
 * Validates the input received from a shot simulation.
 * Valida los datos recibidos de una simulación de tiro.
 */
function validateShotInput(input: ShotEvaluationInput): void {
    if (!input || typeof input !== "object") {
        throw new Error("Shot evaluation input must be an object.");
    }

    if (
        !Number.isInteger(input.pocketedBalls) ||
        input.pocketedBalls < 0
    ) {
        throw new Error("Pocketed balls must be a non-negative integer.");
    }

    if (
        !Number.isFinite(input.cueBallPositionScore) ||
        input.cueBallPositionScore < 0 ||
        input.cueBallPositionScore > 100
    ) {
        throw new Error("Cue ball position score must be between 0 and 100.");
    }

    if (
        typeof input.isFoul !== "boolean" ||
        typeof input.isWinningShot !== "boolean"
    ) {
        throw new Error("Shot result flags must be boolean values.");
    }

    if (input.isFoul && input.isWinningShot) {
        throw new Error("A winning shot cannot also be a foul.");
    }
}

/**
 * Evaluates a simulated shot and calculates its strategic score.
 * Evalúa un tiro simulado y calcula su puntuación estratégica.
 */
export function evaluateShot(
    input: ShotEvaluationInput,
): ShotEvaluation {
    validateShotInput(input);

    // Reject shots that result in a foul.
    // Rechaza los tiros que provocan una falta.
    if (input.isFoul) {
        return {
            score: 0,
            isValid: false,
            isWinningShot: false,
        };
    }

    // Give the highest priority to a legal winning shot.
    // Da la máxima prioridad a un tiro ganador legal.
    if (input.isWinningShot) {
        return {
            score: EVALUATION_WEIGHTS.winningShot,
            isValid: true,
            isWinningShot: true,
        };
    }

    const pocketedBallScore =
        input.pocketedBalls * EVALUATION_WEIGHTS.pocketedBall;

    const positionScore =
        input.cueBallPositionScore * EVALUATION_WEIGHTS.cueBallPosition;

    const totalScore = pocketedBallScore + positionScore;

    return {
        score: totalScore,
        isValid: true,
        isWinningShot: false,
    };
}
