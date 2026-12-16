
/**
 * Types of players supported by the game.
 * Tipos de jugadores admitidos por el juego.
 */
export enum PlayerType {
    Human = "human",
    CPU = "cpu",
}

/**
 * Represents a player participating in the game.
 * Representa a un jugador que participa en la partida.
 */
export interface Player {
    id: string;
    type: PlayerType;
}

/**
 * Contains the information required to manage a turn.
 * Contiene la información necesaria para gestionar un turno.
 */
export interface TurnInput {
    players: Player[];
    currentPlayerId: string;
    isFoul: boolean;
    turnContinues: boolean;
    ballInHand: boolean;
    gameFinished: boolean;
}

/**
 * Represents the result of a turn transition.
 * Representa el resultado de una transición de turno.
 */
export interface TurnResult {
    currentPlayerId: string;
    nextPlayerType: PlayerType;
    turnChanged: boolean;
    ballInHand: boolean;
    gameFinished: boolean;
}

/**
 * Validates the players participating in the game.
 * Valida los jugadores que participan en la partida.
 */
function validatePlayers(players: Player[]): void {
    if (!Array.isArray(players) || players.length < 2) {
        throw new Error("At least two players are required.");
    }

    const playerIds = new Set<string>();

    for (const player of players) {
        if (
            !player ||
            typeof player.id !== "string" ||
            player.id.trim().length === 0
        ) {
            throw new Error("Every player must have a valid ID.");
        }

        if (!Object.values(PlayerType).includes(player.type)) {
            throw new Error("Every player must have a valid player type.");
        }

        if (playerIds.has(player.id)) {
            throw new Error("Player IDs must be unique.");
        }

        playerIds.add(player.id);
    }
}

/**
 * Validates the boolean fields used to manage a turn.
 * Valida los campos booleanos utilizados para gestionar un turno.
 */
function validateTurnState(input: TurnInput): void {
    const booleanFields = [
        input.isFoul,
        input.turnContinues,
        input.ballInHand,
        input.gameFinished,
    ];

    if (booleanFields.some((value) => typeof value !== "boolean")) {
        throw new Error("Turn state fields must be boolean values.");
    }

    if (
        typeof input.currentPlayerId !== "string" ||
        input.currentPlayerId.trim().length === 0
    ) {
        throw new Error("Current player ID must be valid.");
    }
}

/**
 * Finds the next player in the turn order.
 * Busca al siguiente jugador según el orden de turnos.
 */
export function getNextPlayer(
    players: Player[],
    currentPlayerId: string,
): Player {
    validatePlayers(players);

    const currentIndex = players.findIndex(
        (player) => player.id === currentPlayerId,
    );

    if (currentIndex === -1) {
        throw new Error("Current player does not exist.");
    }

    const nextIndex = (currentIndex + 1) % players.length;

    return players[nextIndex];
}

/**
 * Determines the next turn based on the game rules.
 * Determina el siguiente turno según las reglas del juego.
 */
export function manageTurn(input: TurnInput): TurnResult {
    // Validate the participating players and turn state.
    // Valida los jugadores participantes y el estado del turno.
    validatePlayers(input.players);
    validateTurnState(input);

    // Find the current player.
    // Busca al jugador actual.
    const currentPlayer = input.players.find(
        (player) => player.id === input.currentPlayerId,
    );

    if (!currentPlayer) {
        throw new Error("Current player does not exist.");
    }

    // Keep the current player when the game has finished.
    // Mantiene al jugador actual cuando la partida ha terminado.
    if (input.gameFinished) {
        return {
            currentPlayerId: currentPlayer.id,
            nextPlayerType: currentPlayer.type,
            turnChanged: false,
            ballInHand: false,
            gameFinished: true,
        };
    }

    // Validate the turn continuation state.
    // Valida el estado de continuidad del turno.
    if (input.isFoul && input.turnContinues) {
        throw new Error("A player cannot continue their turn after a foul.");
    }

    // Change the turn after a foul or when the rules require it.
    // Cambia el turno después de una falta o cuando las reglas lo requieren.
    if (input.isFoul || !input.turnContinues) {
        const nextPlayer = getNextPlayer(
            input.players,
            input.currentPlayerId,
        );

        return {
            currentPlayerId: nextPlayer.id,
            nextPlayerType: nextPlayer.type,
            turnChanged: true,
            ballInHand: input.ballInHand,
            gameFinished: false,
        };
    }

    // Keep the current player when the rules allow another shot.
    // Mantiene al jugador actual cuando las reglas permiten otro tiro.
    return {
        currentPlayerId: currentPlayer.id,
        nextPlayerType: currentPlayer.type,
        turnChanged: false,
        ballInHand: false,
        gameFinished: false,
    };
}
