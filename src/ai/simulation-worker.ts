
import {
    ShotCandidate,
    ShotSelection,
} from "./choose-shot";

import { evaluateShot } from "./evaluate-shot";

/**
 * Represents a simulation request sent to the worker.
 * Representa una solicitud de simulación enviada al worker.
 */
interface SimulationRequest {
    candidates: ShotCandidate[];
}

/**
 * Represents the response returned by the worker.
 * Representa la respuesta devuelta por el worker.
 */
interface SimulationResponse {
    results: ShotSelection[];
    error?: string;
}

/**
 * Handles shot simulation requests in a separate worker thread.
 * Gestiona solicitudes de simulación en un hilo de ejecución independiente.
 */
self.onmessage = (event: MessageEvent<SimulationRequest>) => {
    try {
        const { candidates } = event.data;

        if (!Array.isArray(candidates)) {
            throw new Error("Candidates must be an array.");
        }

        const results: ShotSelection[] = candidates
            .map((shot) => ({
                shot,
                evaluation: evaluateShot(shot.evaluation),
            }))
            .filter((result) => result.evaluation.isValid);

        const response: SimulationResponse = {
            results,
        };

        self.postMessage(response);
    } catch (error) {
        const response: SimulationResponse = {
            results: [],
            error:
                error instanceof Error
                    ? error.message
                    : "Unknown simulation error.",
        };

        self.postMessage(response);
    }
};
