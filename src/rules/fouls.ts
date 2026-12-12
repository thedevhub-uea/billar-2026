
/**
 * Types of fouls that can occur during a billiards game.
 * Tipos de faltas que pueden ocurrir durante una partida de billar.
 */
export enum FoulType {
    CueBallPocketed = "cue-ball-pocketed",
    NoObjectBallHit = "no-object-ball-hit",
    WrongFirstBallHit = "wrong-first-ball-hit",
    NoRailAfterContact = "no-rail-after-contact",
    ObjectBallOffTable = "object-ball-off-table",
    IllegalCueBallPlacement = "illegal-cue-ball-placement",
    DoubleHit = "double-hit",
    PushShot = "push-shot",
}





/** 
Enumeración	Significado
CueBallPocketed	La bola blanca cae en una tronera.
NoObjectBallHit	La blanca no golpea ninguna bola objetivo.
WrongFirstBallHit	La blanca golpea primero una bola que no corresponde.
NoRailAfterContact	Después del contacto no se cumple la condición de tocar banda o introducir una bola.
ObjectBallOffTable	Una bola objetivo sale de la mesa.
IllegalCueBallPlacement	La bola blanca se coloca en una posición no permitida.
DoubleHit	Se produce un doble contacto ilegal con la blanca.
PushShot	Se realiza un empuje ilegal sobre la bola blanca.
*/