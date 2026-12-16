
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

        const normalizedId = candidate.id.trim();

        if (candidateIds.has(normalizedId)) {
            throw new Error("Shot candidate IDs must be unique.");
        }

        candidateIds.add(normalizedId);
    }
}

/**
 * Evaluates candidates and ignores those with invalid evaluation data.
 * Evalúa los candidatos e ignora aquellos con datos de evaluación inválidos.
 */
function evaluateCandidates(
    candidates: ShotCandidate[],
): ShotSelection[] {
    const evaluatedCandidates: ShotSelection[] = [];

    for (const shot of candidates) {
        try {
            const evaluation = evaluateShot(shot.evaluation);

            if (evaluation.isValid) {
                evaluatedCandidates.push({
                    shot,
                    evaluation,
                });
            }
        } catch {
            // Skip candidates with invalid evaluation data.
            // Omite los candidatos con datos de evaluación inválidos.
            continue;
        }
    }

    return evaluatedCandidates;
}

/**
 * Selects the best available shot based on its strategic score.
 * Selecciona el mejor tiro disponible según su puntuación estratégica.
 */
export function chooseShot(
    candidates: ShotCandidate[],
): ShotSelection {
    validateCandidates(candidates);

    const validCandidates = evaluateCandidates(candidates);

    if (validCandidates.length === 0) {
        throw new Error("No valid shot candidates are available.");
    }

    return validCandidates.reduce((best, current) =>
        current.evaluation.score > best.evaluation.score
            ? current
            : best,
    );
}
