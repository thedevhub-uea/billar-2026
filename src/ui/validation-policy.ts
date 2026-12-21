import { config } from 'zod';

// Run before the first browser schema. Avoid probing dynamic code under strict script-src.
config({ jitless: true });
