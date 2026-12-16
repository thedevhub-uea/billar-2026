
import { FoulType } from "./fouls";

/**
 * Contains the information recorded after a billiards shot.
 * Contiene la información registrada después de un tiro de billar.
 */
export interface ShotRecord {
    firstObjectBallHit: number | null;
    pocketedBalls: number[];
    cueBallPocketed: boolean;
    railAfterContact: boolean;
    objectBallsOffTable: number[];
    requiredFirstBall?: number;
    doubleHit?: boolean;
    pushShot?: boolean;
    isPushOut?: boolean;
}

/**
 * Represents the result of evaluating a shot.
 * Representa el resultado de evaluar un tiro.
 */
export interface ShotEvaluation {
    isFoul: boolean;
    fouls: FoulType[];
}

/**
 * Evaluates a shot and identifies any fouls.
 * Evalúa un tiro e identifica las posibles faltas.
 */
export function evaluateShot(shot: ShotRecord): ShotEvaluation {
    const fouls: FoulType[] = [];

    // Validate ball collections.
    // Valida las colecciones de bolas.
    if (
        !Array.isArray(shot.pocketedBalls) ||
        !Array.isArray(shot.objectBallsOffTable)
    ) {
        throw new Error("Shot ball collections must be arrays.");
    }

    // Validate boolean fields.
    // Valida los campos booleanos.
    const booleanFields = [
        shot.cueBallPocketed,
        shot.railAfterContact,
        shot.doubleHit,
        shot.pushShot,
        shot.isPushOut,
    ];

    if (
        booleanFields.some(
            (value) => value !== undefined && typeof value !== "boolean",
        )
    ) {
        throw new Error("Shot status fields must be boolean values.");
    }

    // Validate pocketed ball numbers.
    // Valida los números de las bolas introducidas.
    if (
        shot.pocketedBalls.some(
            (ball) => !Number.isInteger(ball) || ball < 1,
        )
    ) {
        throw new Error("Pocketed balls must have valid positive numbers.");
    }

    // Validate balls that left the table.
    // Valida las bolas que salieron de la mesa.
    if (
        shot.objectBallsOffTable.some(
            (ball) => !Number.isInteger(ball) || ball < 1,
        )
    ) {
        throw new Error("Balls off the table must have valid positive numbers.");
    }

    // Validate the first object ball hit.
    // Valida la primera bola objetivo golpeada.
    if (
        shot.firstObjectBallHit !== null &&
        (!Number.isInteger(shot.firstObjectBallHit) ||
            shot.firstObjectBallHit < 1)
    ) {
        throw new Error("First object ball hit must be a valid positive number.");
    }

    // Validate the required first ball.
    // Valida la primera bola que se debe golpear.
    if (
        shot.requiredFirstBall !== undefined &&
        (!Number.isInteger(shot.requiredFirstBall) ||
            shot.requiredFirstBall < 1)
    ) {
        throw new Error("Required first ball must be a valid positive number.");
    }

    // Check whether the cue ball was pocketed.
    // Comprueba si la bola blanca cayó en una tronera.
    if (shot.cueBallPocketed) {
        fouls.push(FoulType.CueBallPocketed);
    }

    // Check whether the cue ball hit an object ball.
    // Comprueba si la bola blanca golpeó alguna bola objetivo.
    if (shot.firstObjectBallHit === null) {
        fouls.push(FoulType.NoObjectBallHit);
    }

    // Check whether the first object ball hit was correct.
    // Comprueba si la primera bola golpeada fue la correcta.
    // A push-out does not require hitting the required first ball.
    // Un push-out no exige golpear la primera bola requerida.
    if (
        !shot.isPushOut &&
        shot.requiredFirstBall !== undefined &&
        shot.firstObjectBallHit !== null &&
        shot.firstObjectBallHit !== shot.requiredFirstBall
    ) {
        fouls.push(FoulType.WrongFirstBallHit);
    }

    // Check whether an object ball left the table.
    // Comprueba si alguna bola objetivo salió de la mesa.
    if (shot.objectBallsOffTable.length > 0) {
        fouls.push(FoulType.ObjectBallOffTable);
    }

    // Check whether a ball was pocketed or any ball contacted a rail after the first collision.
    // Comprueba si alguna bola fue introducida o cualquier bola tocó una banda después del primer contacto.
    // A push-out is exempt from the rail-after-contact requirement.
    // Un push-out está exento del requisito de tocar una banda después del contacto.
    if (
        !shot.isPushOut &&
        shot.firstObjectBallHit !== null &&
        shot.pocketedBalls.length === 0 &&
        !shot.railAfterContact
    ) {
        fouls.push(FoulType.NoRailAfterContact);
    }

    // Check whether a double hit occurred.
    // Comprueba si se produjo un doble golpe.
    if (shot.doubleHit === true) {
        fouls.push(FoulType.DoubleHit);
    }

    // Check whether an illegal push shot occurred.
    // Comprueba si se produjo un empujón ilegal.
    if (shot.pushShot === true) {
        fouls.push(FoulType.PushShot);
    }

    return {
        isFoul: fouls.length > 0,
        fouls,
    };
}
