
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
 * Validates the simulation response.
 * Valida la respuesta de simulación.
 */
function validateSimulationResponse(
    response: SimulationResponse,
): void {
    if (
        !response ||
        typeof response !== "object" ||
        !Array.isArray(response.results)
    ) {
        throw new Error("Invalid simulation worker response.");
    }

    if (
        response.error !== undefined &&
        typeof response.error !== "string"
    ) {
        throw new Error("Invalid simulation worker error response.");
    }
}

/**
 * Requests shot evaluations from the simulation worker.
 * Solicita evaluaciones de tiros al worker de simulación.
 */
export function requestShotSimulations(
    candidates: ShotCandidate[],
    timeoutMs = 2000,
): Promise<ShotSelection[]> {
    if (!Array.isArray(candidates) || candidates.length === 0) {
        return Promise.reject(
            new Error("Candidates must be a non-empty array."),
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
            reject(
                error instanceof Error
                    ? error
                    : new Error("Failed to create simulation worker."),
            );
            return;
        }

        let settled = false;

        const cleanup = (): void => {
            clearTimeout(timeout);
            worker.terminate();
        };

        const finish = (
            callback: () => void,
        ): void => {
            if (settled) {
                return;
            }

            settled = true;
            cleanup();
            callback();
        };

        const timeout = setTimeout(() => {
            finish(() => {
                reject(new Error("Simulation worker timed out."));
            });
        }, timeoutMs);

        worker.onmessage = (
            event: MessageEvent<SimulationResponse>,
        ) => {
            finish(() => {
                try {
                    validateSimulationResponse(event.data);

                    if (event.data.error) {
                        reject(new Error(event.data.error));
                        return;
                    }

                    resolve(event.data.results);
                } catch (error) {
                    reject(
                        error instanceof Error
                            ? error
                            : new Error("Invalid simulation response."),
                    );
                }
            });
        };

        worker.onerror = (event: ErrorEvent) => {
            finish(() => {
                reject(
                    new Error(
                        event.message || "Simulation worker failed.",
                    ),
                );
            });
        };

        worker.onmessageerror = () => {
            finish(() => {
                reject(
                    new Error("Failed to deserialize worker message."),
                );
            });
        };

        try {
            worker.postMessage({ candidates });
        } catch (error) {
            finish(() => {
                reject(
                    error instanceof Error
                        ? error
                        : new Error("Failed to send simulation request."),
                );
            });
        }
    });
}
