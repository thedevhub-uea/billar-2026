
/**
 * Available CPU difficulty levels.
 * Niveles de dificultad disponibles para la CPU.
 */
export enum DifficultyLevel {
    Easy = "easy",
    Medium = "medium",
    Hard = "hard",
}

/**
 * Configuration used to control CPU behavior.
 * Configuración utilizada para controlar el comportamiento de la CPU.
 */
export interface DifficultyConfig {
    level: DifficultyLevel;
    errorRate: number;
    simulationCount: number;
    thinkingTimeMs: number;
}

/**
 * Stores the configuration for each CPU difficulty level.
 * Almacena la configuración de cada nivel de dificultad de la CPU.
 */
const DIFFICULTY_CONFIGURATIONS: Record<
    DifficultyLevel,
    Readonly<DifficultyConfig>
> = {
    [DifficultyLevel.Easy]: {
        level: DifficultyLevel.Easy,
        errorRate: 0.35,
        simulationCount: 10,
        thinkingTimeMs: 2000,
    },
    [DifficultyLevel.Medium]: {
        level: DifficultyLevel.Medium,
        errorRate: 0.15,
        simulationCount: 30,
        thinkingTimeMs: 2000,
    },
    [DifficultyLevel.Hard]: {
        level: DifficultyLevel.Hard,
        errorRate: 0.05,
        simulationCount: 60,
        thinkingTimeMs: 2000,
    },
};

/**
 * Returns the configuration for a CPU difficulty level.
 * Devuelve la configuración correspondiente a un nivel de dificultad de la CPU.
 */
export function getDifficultyConfig(
    level: DifficultyLevel,
): DifficultyConfig {
    const configuration = DIFFICULTY_CONFIGURATIONS[level];

    if (!configuration) {
        throw new Error("Invalid CPU difficulty level.");
    }

    return { ...configuration };
}
