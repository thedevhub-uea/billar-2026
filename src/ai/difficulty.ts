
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
 * Returns the configuration for a CPU difficulty level.
 * Devuelve la configuración correspondiente a un nivel de dificultad de la CPU.
 */
export function getDifficultyConfig(
    level: DifficultyLevel,
): DifficultyConfig {
    const configurations: Record<DifficultyLevel, DifficultyConfig> = {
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

    return configurations[level];
}
