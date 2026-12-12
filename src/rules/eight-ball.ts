
/**
 * Player ball groups in an 8-ball game.
 * Grupos de bolas de los jugadores en una partida de bola 8.
 */
export enum BallGroup {
    Solids = "solids",
    Stripes = "stripes",
}

/**
 * Possible outcomes of an 8-ball shot.
 * Posibles resultados de un tiro de bola 8.
 */
export enum EightBallOutcome {
    Continue = "continue",
    Win = "win",
    Loss = "loss",
    BreakSpecialCase = "break-special-case",
}

/**
 * Contains the information required to evaluate an 8-ball shot.
 * Contiene la información necesaria para evaluar un tiro de bola 8.
 */
export interface EightBallInput {
    playerGroup: BallGroup;
    remainingGroupBalls: number;
    eightBallPocketed: boolean;
    eightBallPocketCalled: boolean;
    eightBallOffTable: boolean;
    isFoul: boolean;
    isBreakShot: boolean;
}

/**
 * Represents the result of an 8-ball evaluation.
 * Representa el resultado de una evaluación de bola 8.
 */
export interface EightBallResult {
    outcome: EightBallOutcome;
    isFoul: boolean;
    reason: string;
}

/**
 * Evaluates the result of an 8-ball shot.
 * Evalúa el resultado de un tiro de bola 8.
 */
export function evaluateEightBall(input: EightBallInput): EightBallResult {
    if (!Number.isInteger(input.remainingGroupBalls) || input.remainingGroupBalls < 0) {
        throw new Error("Remaining group balls must be a non-negative integer.");
    }

    // Handle special situations involving the 8-ball on the break.
    // Gestiona las situaciones especiales de la bola 8 durante la salida.
    if (input.isBreakShot && (input.eightBallPocketed || input.eightBallOffTable)) {
        return {
            outcome: EightBallOutcome.BreakSpecialCase,
            isFoul: input.isFoul,
            reason: "Eight-ball break situation requires special resolution.",
        };
    }

    // Check whether the 8-ball was driven off the table.
    // Comprueba si la bola 8 salió de la mesa.
    if (input.eightBallOffTable) {
        return {
            outcome: EightBallOutcome.Loss,
            isFoul: input.isFoul,
            reason: "The eight ball was driven off the table.",
        };
    }

    // Continue the game if the 8-ball was not pocketed.
    // Continúa la partida si la bola 8 no fue introducida.
    if (!input.eightBallPocketed) {
        return {
            outcome: EightBallOutcome.Continue,
            isFoul: input.isFoul,
            reason: input.isFoul
                ? "The shot resulted in a foul."
                : "The game continues.",
        };
    }

    // Check whether the player pocketed the 8-ball too early.
    // Comprueba si el jugador introdujo la bola 8 antes de tiempo.
    if (input.remainingGroupBalls > 0) {
        return {
            outcome: EightBallOutcome.Loss,
            isFoul: input.isFoul,
            reason: "The eight ball was pocketed before clearing the group.",
        };
    }

    // Check whether the player committed a foul while pocketing the 8-ball.
    // Comprueba si el jugador cometió una falta al introducir la bola 8.
    if (input.isFoul) {
        return {
            outcome: EightBallOutcome.Loss,
            isFoul: true,
            reason: "The eight ball was pocketed while committing a foul.",
        };
    }

    // Check whether the 8-ball was pocketed in the called pocket.
    // Comprueba si la bola 8 entró en la tronera anunciada.
    if (!input.eightBallPocketCalled) {
        return {
            outcome: EightBallOutcome.Loss,
            isFoul: false,
            reason: "The eight ball was pocketed in an uncalled pocket.",
        };
    }

    // The player wins the game.
    // El jugador gana la partida.
    return {
        outcome: EightBallOutcome.Win,
        isFoul: false,
        reason: "The eight ball was legally pocketed.",
    };
}
