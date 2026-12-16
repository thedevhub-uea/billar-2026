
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

    const processedIds = new Set<string>();

    for (const candidate of candidates) {
        if (
            !candidate ||
            typeof candidate.id !== "string" ||
            candidate.id.trim().length === 0
        ) {
            continue;
        }

        const candidateId = candidate.id.trim();

        if (processedIds.has(candidateId)) {
            continue;
        }

        processedIds.add(candidateId);

        if (!candidate.evaluation) {
            continue;
        }

        const evaluation = evaluateShot(candidate.evaluation);

        if (evaluation.isValid) {
            return {
                shot: candidate,
                evaluation,
            };
        }
    }

    return null;
}
