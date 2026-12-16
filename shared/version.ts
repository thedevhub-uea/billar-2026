/** Version of the shared contracts. Bump the major number on breaking changes. */
export const CONTRACTS_VERSION = '0.1.0';

/**
 * Version of the game engine/physics (IGNITE, see src/ignite/version.ts). Saved inside every SaveEnvelope so that
 * a replay or save created with another engine can be detected (RNF-07).
 */
export const ENGINE_VERSION = '0.2.0';
