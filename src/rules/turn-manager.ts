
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
  ballPocketed: boolean;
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
 * Finds the next player in the turn order.
 * Busca al siguiente jugador según el orden de turnos.
 */
export function getNextPlayer( players: Player[], currentPlayerId: string ): Player {
  if (players.length < 2) {
    throw new Error("At least two players are required.");
  }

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
 * Determines the next turn based on the shot result.
 * Determina el siguiente turno según el resultado del tiro.
 */
export function manageTurn(
  input: TurnInput,
): TurnResult {
  const currentPlayer = input.players.find(
    (player) => player.id === input.currentPlayerId,
  );

  if (!currentPlayer) {
    throw new Error("Current player does not exist.");
  }

  // Keep the current player if the game has finished.
  // Mantiene al jugador actual si la partida ha terminado.
  if (input.gameFinished) {
    return {
      currentPlayerId: currentPlayer.id,
      nextPlayerType: currentPlayer.type,
      turnChanged: false,
      ballInHand: false,
      gameFinished: true,
    };
  }

  // Change the turn after a foul or a shot without pocketing a ball.
  // Cambia el turno después de una falta o un tiro sin introducir bolas.
  if (input.isFoul || !input.ballPocketed) {
    const nextPlayer = getNextPlayer(
      input.players,
      input.currentPlayerId,
    );

    return {
      currentPlayerId: nextPlayer.id,
      nextPlayerType: nextPlayer.type,
      turnChanged: true,
      ballInHand: input.isFoul,
      gameFinished: false,
    };
  }

  // Keep the current player if a ball was legally pocketed.
  // Mantiene el turno si se introdujo una bola legalmente.
  return {
    currentPlayerId: currentPlayer.id,
    nextPlayerType: currentPlayer.type,
    turnChanged: false,
    ballInHand: false,
    gameFinished: false,
  };
}
