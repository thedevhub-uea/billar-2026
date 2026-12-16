
/**
 * Types of fouls that can occur during a billiards game.
 * Tipos de faltas que pueden ocurrir durante una partida de billar.
 */
export enum FoulType {
    // The cue ball falls into a pocket.
    // La bola blanca cae en una tronera.
    CueBallPocketed = "cue-ball-pocketed",

    // The cue ball does not hit any object ball.
    // La bola blanca no golpea ninguna bola objetivo.
    NoObjectBallHit = "no-object-ball-hit",

    // The cue ball hits an incorrect object ball first.
    // La bola blanca golpea primero una bola objetivo incorrecta.
    WrongFirstBallHit = "wrong-first-ball-hit",

    // No ball is pocketed and no ball contacts a rail after the first collision.
    // No se introduce ninguna bola ni ninguna toca banda después del primer contacto.
    NoRailAfterContact = "no-rail-after-contact",

    // An object ball leaves the table.
    // Una bola objetivo sale de la mesa.
    ObjectBallOffTable = "object-ball-off-table",

    // The cue ball is placed in an illegal position.
    // La bola blanca se coloca en una posición no permitida.
    IllegalCueBallPlacement = "illegal-cue-ball-placement",

    // An illegal double hit occurs.
    // Se produce un doble golpe ilegal.
    DoubleHit = "double-hit",

    // An illegal push shot occurs.
    // Se produce un empujón ilegal.
    PushShot = "push-shot",
}
