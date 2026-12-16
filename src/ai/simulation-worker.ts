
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
        const request = event.data;

        if (
            !request ||
            typeof request !== "object" ||
            !Array.isArray(request.candidates)
        ) {
            throw new Error("Invalid simulation request.");
        }

        const results: ShotSelection[] = [];
        const processedIds = new Set<string>();

        for (const candidate of request.candidates) {
            if (
                !candidate ||
                typeof candidate.id !== "string" ||
                candidate.id.trim().length === 0 ||
                !candidate.evaluation
            ) {
                continue;
            }

            const candidateId = candidate.id.trim();

            if (processedIds.has(candidateId)) {
                continue;
            }

            processedIds.add(candidateId);

            const evaluation = evaluateShot(candidate.evaluation);

            if (evaluation.isValid) {
                results.push({
                    shot: candidate,
                    evaluation,
                });
            }
        }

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
