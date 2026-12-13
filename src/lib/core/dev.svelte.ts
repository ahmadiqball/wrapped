import { dev } from '$app/env';

/** Dev-only switches. In production `enabled` is false and nothing reads the flags. */
export const devTools = $state({
	enabled: dev,
	safeZones: false
});
