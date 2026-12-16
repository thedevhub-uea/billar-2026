
/**
 * Possible outcomes of a 9-ball shot.
 * Posibles resultados de un tiro de bola 9.
 */
export enum NineBallOutcome {
    Continue = "continue",
    TurnPass = "turn-pass",
    PushOutChoice = "push-out-choice",
    Win = "win",
    BallInHand = "ball-in-hand",
    Loss = "loss",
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
export function evaluateNineBall(
    input: NineBallInput,
): NineBallResult {

    // Validate boolean fields.
    // Valida los campos booleanos.
    const booleanFields = [
        input.nineBallPocketed,
        input.nineBallOffTable,
        input.isFoul,
        input.isPushOut,
    ];

    if (booleanFields.some((value) => typeof value !== "boolean")) {
        throw new Error("Nine-ball status fields must be boolean values.");
    }

    // Validate the lowest remaining ball.
    // Valida la bola de menor numeración que queda.
    if (
        !Number.isInteger(input.lowestRemainingBall) ||
        input.lowestRemainingBall < 1 ||
        input.lowestRemainingBall > 9
    ) {
        throw new Error("The lowest remaining ball must be between 1 and 9.");
    }

    // Validate consecutive fouls.
    // Valida las faltas consecutivas anteriores al tiro actual.
    if (
        !Number.isInteger(input.consecutiveFouls) ||
        input.consecutiveFouls < 0
    ) {
        throw new Error("Consecutive fouls must be a non-negative integer.");
    }

    // Validate pocketed balls.
    // Valida las bolas introducidas.
    if (
        !Array.isArray(input.pocketedBalls) ||
        input.pocketedBalls.some(
            (ball) => !Number.isInteger(ball) || ball < 1 || ball > 9,
        )
    ) {
        throw new Error(
            "Pocketed balls must contain valid numbers from 1 to 9.",
        );
    }

    // Prevent duplicate pocketed balls.
    // Evita registrar bolas introducidas más de una vez.
    if (new Set(input.pocketedBalls).size !== input.pocketedBalls.length) {
        throw new Error("Pocketed balls cannot contain duplicates.");
    }

    // Validate the first object ball hit.
    // Valida la primera bola objetivo golpeada.
    if (
        input.firstObjectBallHit !== null &&
        (
            !Number.isInteger(input.firstObjectBallHit) ||
            input.firstObjectBallHit < 1 ||
            input.firstObjectBallHit > 9
        )
    ) {
        throw new Error("First object ball hit must be between 1 and 9.");
    }

    // Check whether the 9-ball information is consistent.
    // Comprueba que la información de la bola 9 sea coherente.
    if (input.nineBallPocketed !== input.pocketedBalls.includes(9)) {
        throw new Error(
            "Nine-ball pocketed status does not match pocketed balls.",
        );
    }

    // Prevent contradictory 9-ball states.
    // Evita estados contradictorios de la bola 9.
    if (input.nineBallPocketed && input.nineBallOffTable) {
        throw new Error(
            "The nine ball cannot be pocketed and off the table simultaneously.",
        );
    }

    // Check whether the first object ball hit was incorrect.
    // Comprueba si la primera bola objetivo golpeada fue incorrecta.
    const wrongBallFirst =
        input.firstObjectBallHit !== null &&
        input.firstObjectBallHit !== input.lowestRemainingBall;

    // Determine whether the shot resulted in a foul.
    // Determina si el tiro produjo una falta.
    // A push-out suspends the wrong-first-ball requirement, but not the requirement to hit an object ball.
    // Un push-out suspende el requisito de golpear la primera bola correcta, pero no el contacto con una bola objetivo.
    const isFoul =
        input.isFoul ||
        input.nineBallOffTable ||
        input.firstObjectBallHit === null ||
        (!input.isPushOut && wrongBallFirst);

    // Check whether the player committed three consecutive fouls.
    // Comprueba si el jugador cometió tres faltas consecutivas.
    if (isFoul && input.consecutiveFouls >= 2) {
        return {
            outcome: NineBallOutcome.Loss,
            isFoul: true,
            ballInHand: false,
            spotNineBall: false,
            reason: "Three consecutive fouls result in loss of the rack.",
        };
    }

    // Handle a foul.
    // Gestiona una falta.
    if (isFoul) {
        return {
            outcome: NineBallOutcome.BallInHand,
            isFoul: true,
            ballInHand: true,
            spotNineBall: input.nineBallPocketed || input.nineBallOffTable,
            reason: "A foul gives the opponent ball in hand.",
        };
    }

    // Handle a legal push-out.
    // Gestiona un push-out legal.
    if (input.isPushOut) {
        return {
            outcome: NineBallOutcome.PushOutChoice,
            isFoul: false,
            ballInHand: false,
            spotNineBall: input.nineBallPocketed,
            reason: input.nineBallPocketed
                ? "The nine ball must be spotted. The opponent chooses who plays next."
                : "The opponent chooses who plays after the push-out.",
        };
    }

    // Check whether the 9-ball was legally pocketed.
    // Comprueba si la bola 9 fue introducida legalmente.
    if (input.nineBallPocketed) {
        return {
            outcome: NineBallOutcome.Win,
            isFoul: false,
            ballInHand: false,
            spotNineBall: false,
            reason: "The nine ball was legally pocketed.",
        };
    }

    // Continue the turn if another ball was legally pocketed.
    // Mantiene el turno si se introdujo legalmente otra bola.
    if (input.pocketedBalls.length > 0) {
        return {
            outcome: NineBallOutcome.Continue,
            isFoul: false,
            ballInHand: false,
            spotNineBall: false,
            reason: "A ball was legally pocketed. The player continues.",
        };
    }

    // Pass the turn when no ball was pocketed.
    // Cede el turno cuando no se introduce ninguna bola.
    return {
        outcome: NineBallOutcome.TurnPass,
        isFoul: false,
        ballInHand: false,
        spotNineBall: false,
        reason: "No ball was pocketed. The opponent takes the turn.",
    };
}
