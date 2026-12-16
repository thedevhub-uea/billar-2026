
import {
    ShotCandidate,
    ShotSelection,
} from "./choose-shot";

import { evaluateShot } from "./evaluate-shot";

/**
 * Finds a valid fallback shot from the available candidates.
 * Busca un tiro alternativo válido entre los candidatos disponibles.
 */
export function getFallbackShot(
    candidates: ShotCandidate[],
): ShotSelection | null {
    if (!Array.isArray(candidates)) {
        throw new Error("Shot candidates must be an array.");
    }

    for (const candidate of candidates) {
        if (!candidate || typeof candidate.id !== "string") {
            continue;
        }

        try {
            const evaluation = evaluateShot(candidate.evaluation);

            if (evaluation.isValid) {
                return {
                    shot: candidate,
                    evaluation,
                };
            }
        } catch {
            // Skip invalid candidates.
            // Omite los candidatos inválidos.
            continue;
        }
    }

    return null;
}
