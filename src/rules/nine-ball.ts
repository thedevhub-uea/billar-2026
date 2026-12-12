
/**
 * Possible outcomes of a 9-ball shot.
 * Posibles resultados de un tiro de bola 9.
 */
export enum NineBallOutcome {
    Continue = "continue",
    Win = "win",
    BallInHand = "ball-in-hand",
    Loss = "loss",
    SpotNineBall = "spot-nine-ball",
}

/**
 * Contains the information required to evaluate a 9-ball shot.
 * Contiene la información necesaria para evaluar un tiro de bola 9.
 */
export interface NineBallInput {
    lowestRemainingBall: number;
    firstObjectBallHit: number | null;
    pocketedBalls: number[];
    nineBallPocketed: boolean;
    nineBallOffTable: boolean;
    isFoul: boolean;
    isPushOut: boolean;
    consecutiveFouls: number;
}

/**
 * Represents the result of a 9-ball evaluation.
 * Representa el resultado de una evaluación de bola 9.
 */
export interface NineBallResult {
    outcome: NineBallOutcome;
    isFoul: boolean;
    ballInHand: boolean;
    spotNineBall: boolean;
    reason: string;
}

/**
 * Evaluates the result of a 9-ball shot.
 * Evalúa el resultado de un tiro de bola 9.
 */
export function evaluateNineBall(input: NineBallInput): NineBallResult {
    if (!Number.isInteger(input.lowestRemainingBall) || input.lowestRemainingBall < 1 || input.lowestRemainingBall > 9) {
        throw new Error("The lowest remaining ball must be between 1 and 9.");
    }

    if (!Number.isInteger(input.consecutiveFouls) || input.consecutiveFouls < 0) {
        throw new Error("Consecutive fouls must be a non-negative integer.");
    }

    // Check whether the first object ball was correct.
    // Comprueba si la primera bola objetivo golpeada fue la correcta.
    const wrongBallFirst = input.firstObjectBallHit !== input.lowestRemainingBall;
    const isFoul = input.isFoul || (!input.isPushOut && wrongBallFirst);

    // Check whether the player committed three consecutive fouls.
    // Comprueba si el jugador cometió tres faltas consecutivas.
    if (isFoul && input.consecutiveFouls >= 2) {
        return {
            outcome: NineBallOutcome.Loss,
            isFoul: true,
            ballInHand: false,
            spotNineBall: input.nineBallPocketed,
            reason: "Three consecutive fouls result in loss of the rack.",
        };
    }

    // Handle the nine ball being pocketed during a foul.
    // Gestiona la introducción de la bola 9 durante una falta.
    if (isFoul) {
        return {
            outcome: input.nineBallPocketed
                ? NineBallOutcome.SpotNineBall
                : NineBallOutcome.BallInHand,
            isFoul: true,
            ballInHand: true,
            spotNineBall: input.nineBallPocketed,
            reason: "A foul gives the opponent ball in hand.",
        };
    }

    // The nine ball must be spotted after a push-out.
    // La bola 9 debe recolocarse después de un push-out.
    if (input.isPushOut && input.nineBallPocketed) {
        return {
            outcome: NineBallOutcome.SpotNineBall,
            isFoul: false,
            ballInHand: false,
            spotNineBall: true,
            reason: "The nine ball was pocketed during a push-out.",
        };
    }

    // Check whether the nine ball was driven off the table.
    // Comprueba si la bola 9 salió de la mesa.
    if (input.nineBallOffTable) {
        return {
            outcome: NineBallOutcome.SpotNineBall,
            isFoul: false,
            ballInHand: false,
            spotNineBall: true,
            reason: "The nine ball was driven off the table.",
        };
    }

    // Check whether the nine ball was legally pocketed.
    // Comprueba si la bola 9 fue introducida legalmente.
    if (input.nineBallPocketed && !input.isPushOut) {
        return {
            outcome: NineBallOutcome.Win,
            isFoul: false,
            ballInHand: false,
            spotNineBall: false,
            reason: "The nine ball was legally pocketed.",
        };
    }

    // Continue the game if any ball was legally pocketed.
    // Continúa la partida si se introdujo alguna bola legalmente.
    if (input.pocketedBalls.length > 0) {
        return {
            outcome: NineBallOutcome.Continue,
            isFoul: false,
            ballInHand: false,
            spotNineBall: false,
            reason: "A ball was legally pocketed. The player continues.",
        };
    }

    // The turn passes to the opponent.
    // El turno pasa al jugador contrario.
    return {
        outcome: NineBallOutcome.Continue,
        isFoul: false,
        ballInHand: false,
        spotNineBall: false,
        reason: "No ball was pocketed. The opponent takes the turn.",
    };
}
