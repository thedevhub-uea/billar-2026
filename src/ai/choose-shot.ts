
import {
    evaluateShot,
    ShotEvaluationInput,
    ShotEvaluation,
} from "./evaluate-shot";

/**
 * Represents a possible shot available to the CPU.
 * Representa un tiro posible disponible para la CPU.
 */
export interface ShotCandidate {
    id: string;
    evaluation: ShotEvaluationInput;
}

/**
 * Represents the selected shot and its evaluation.
 * Representa el tiro seleccionado y su evaluación.
 */
export interface ShotSelection {
    shot: ShotCandidate;
    evaluation: ShotEvaluation;
}

/**
 * Validates the available shot candidates.
 * Valida los tiros candidatos disponibles.
 */
function validateCandidates(candidates: ShotCandidate[]): void {
    if (!Array.isArray(candidates) || candidates.length === 0) {
        throw new Error("At least one shot candidate is required.");
    }

    const candidateIds = new Set<string>();

    for (const candidate of candidates) {
        if (
            !candidate ||
            typeof candidate.id !== "string" ||
            candidate.id.trim().length === 0
        ) {
            throw new Error("Every shot candidate must have a valid ID.");
        }

        if (candidateIds.has(candidate.id)) {
            throw new Error("Shot candidate IDs must be unique.");
        }

        candidateIds.add(candidate.id);
    }
}

/**
 * Selects the best available shot based on its strategic score.
 * Selecciona el mejor tiro disponible según su puntuación estratégica.
 */
export function chooseShot(
    candidates: ShotCandidate[],
): ShotSelection {
    validateCandidates(candidates);

    const evaluatedCandidates = candidates.map((shot) => ({
        shot,
        evaluation: evaluateShot(shot.evaluation),
    }));

    const validCandidates = evaluatedCandidates.filter(
        (candidate) => candidate.evaluation.isValid,
    );

    if (validCandidates.length === 0) {
        throw new Error("No valid shot candidates are available.");
    }

    return validCandidates.reduce((best, current) =>
        current.evaluation.score > best.evaluation.score
            ? current
            : best,
    );
}
