
/**
 * Represents a position on the billiard table.
 * Representa una posición sobre la mesa de billar.
 */
export interface TablePosition {
    x: number;
    y: number;
}

/**
 * Represents the table boundaries.
 * Representa los límites de la mesa.
 */
export interface TableBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
}

/**
 * Validates a position on the table.
 * Valida una posición sobre la mesa.
 */
function validatePosition(position: TablePosition): void {
    if (
        !position ||
        !Number.isFinite(position.x) ||
        !Number.isFinite(position.y)
    ) {
        throw new Error("Table position must contain valid coordinates.");
    }
}

/**
 * Validates the table boundaries.
 * Valida los límites de la mesa.
 */
function validateBounds(bounds: TableBounds): void {
    if (
        !bounds ||
        !Number.isFinite(bounds.minX) ||
        !Number.isFinite(bounds.maxX) ||
        !Number.isFinite(bounds.minY) ||
        !Number.isFinite(bounds.maxY) ||
        bounds.minX >= bounds.maxX ||
        bounds.minY >= bounds.maxY
    ) {
        throw new Error("Table boundaries are invalid.");
    }
}

/**
 * Validates the safety margin against the table dimensions.
 * Valida el margen de seguridad según las dimensiones de la mesa.
 */
function validateMargin(margin: number, bounds: TableBounds): void {
    if (
        !Number.isFinite(margin) ||
        margin < 0 ||
        margin * 2 >= bounds.maxX - bounds.minX ||
        margin * 2 >= bounds.maxY - bounds.minY
    ) {
        throw new Error("Placement margin is invalid.");
    }
}

/**
 * Restricts a position to the playable table boundaries.
 * Limita una posición a los límites jugables de la mesa.
 */
export function clampPosition(
    position: TablePosition,
    bounds: TableBounds,
    margin = 0,
): TablePosition {
    validatePosition(position);
    validateBounds(bounds);
    validateMargin(margin, bounds);

    return {
        x: Math.max(
            bounds.minX + margin,
            Math.min(position.x, bounds.maxX - margin),
        ),
        y: Math.max(
            bounds.minY + margin,
            Math.min(position.y, bounds.maxY - margin),
        ),
    };
}

/**
 * Calculates the distance between two table positions.
 * Calcula la distancia entre dos posiciones de la mesa.
 */
export function calculateDistance(
    first: TablePosition,
    second: TablePosition,
): number {
    validatePosition(first);
    validatePosition(second);

    return Math.hypot(
        second.x - first.x,
        second.y - first.y,
    );
}

/**
 * Checks whether a position is inside the playable table boundaries.
 * Comprueba si una posición está dentro de los límites jugables de la mesa.
 */
export function isInsideTable(
    position: TablePosition,
    bounds: TableBounds,
    margin = 0,
): boolean {
    validatePosition(position);
    validateBounds(bounds);
    validateMargin(margin, bounds);

    return (
        position.x >= bounds.minX + margin &&
        position.x <= bounds.maxX - margin &&
        position.y >= bounds.minY + margin &&
        position.y <= bounds.maxY - margin
    );
}
