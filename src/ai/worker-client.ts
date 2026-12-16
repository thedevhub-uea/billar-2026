
import {
    ShotCandidate,
    ShotSelection,
} from "./choose-shot";

/**
 * Represents the response received from the simulation worker.
 * Representa la respuesta recibida del worker de simulación.
 */
interface SimulationResponse {
    results: ShotSelection[];
    error?: string;
}

/**
 * Creates a simulation worker.
 * Crea un worker de simulación.
 */
function createSimulationWorker(): Worker {
    return new Worker(
        new URL("./simulation-worker.ts", import.meta.url),
        { type: "module" },
    );
}

/**
 * Requests shot evaluations from the simulation worker.
 * Solicita evaluaciones de tiros al worker de simulación.
 */
export function requestShotSimulations(
    candidates: ShotCandidate[],
    timeoutMs = 2000,
): Promise<ShotSelection[]> {
    if (!Array.isArray(candidates)) {
        return Promise.reject(
            new Error("Candidates must be an array."),
        );
    }

    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
        return Promise.reject(
            new Error("Timeout must be a positive number."),
        );
    }

    return new Promise((resolve, reject) => {
        let worker: Worker;

        try {
            worker = createSimulationWorker();
        } catch (error) {
            reject(error);
            return;
        }

        const timeout = setTimeout(() => {
            worker.terminate();
            reject(new Error("Simulation worker timed out."));
        }, timeoutMs);

        const cleanup = (): void => {
            clearTimeout(timeout);
            worker.terminate();
        };

        worker.onmessage = (
            event: MessageEvent<SimulationResponse>,
        ) => {
            cleanup();

            if (event.data.error) {
                reject(new Error(event.data.error));
                return;
            }

            resolve(event.data.results);
        };

        worker.onerror = (event: ErrorEvent) => {
            cleanup();
            reject(
                new Error(event.message || "Simulation worker failed."),
            );
        };

        worker.postMessage({ candidates });
    });
}
