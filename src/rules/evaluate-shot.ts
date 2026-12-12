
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
    if (shot.requiredFirstBall !== undefined && shot.firstObjectBallHit !== null && shot.firstObjectBallHit !== shot.requiredFirstBall) {
        fouls.push(FoulType.WrongFirstBallHit);
    }

    // Check whether an object ball left the table.
    // Comprueba si alguna bola objetivo salió de la mesa.
    if (shot.objectBallsOffTable.length > 0) {
        fouls.push(FoulType.ObjectBallOffTable);
    }

    // Check whether a rail was contacted after the first collision.
    // Comprueba si alguna banda fue tocada después del primer contacto.
    if (shot.firstObjectBallHit !== null && shot.pocketedBalls.length === 0 && !shot.railAfterContact) {
        fouls.push(FoulType.NoRailAfterContact);
    }

    return {
        isFoul: fouls.length > 0, fouls
    };
}
