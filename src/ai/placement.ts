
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
 * Restricts a position to the table boundaries.
 * Limita una posición a los límites de la mesa.
 */
export function clampPosition(
    position: TablePosition,
    bounds: TableBounds,
): TablePosition {
    validatePosition(position);
    validateBounds(bounds);

    return {
        x: Math.max(bounds.minX, Math.min(position.x, bounds.maxX)),
        y: Math.max(bounds.minY, Math.min(position.y, bounds.maxY)),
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

    const deltaX = second.x - first.x;
    const deltaY = second.y - first.y;

    return Math.sqrt(deltaX ** 2 + deltaY ** 2);
}

/**
 * Checks whether a position is inside the table boundaries.
 * Comprueba si una posición está dentro de los límites de la mesa.
 */
export function isInsideTable(
    position: TablePosition,
    bounds: TableBounds,
): boolean {
    validatePosition(position);
    validateBounds(bounds);

    return (
        position.x >= bounds.minX &&
        position.x <= bounds.maxX &&
        position.y >= bounds.minY &&
        position.y <= bounds.maxY
    );
}
