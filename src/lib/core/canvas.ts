/** Instagram Story canvas, in CSS px. Layout never depends on the viewport. */
export const CARD_W = 1080;
export const CARD_H = 1920;

/** Instagram draws the profile row over the top and the reply bar over the bottom. */
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 340;

/** Horizontal breathing room for text. */
export const SAFE_X = 72;

/** Printed on every card, so anyone who sees a Story knows where to make their own. */
export const SITE_CREDIT = 'wrapped.ahmadiqball.com';

/** Largest scale at which the card fits in the given box. */
export function fitScale(width: number, height: number): number {
	if (width <= 0 || height <= 0) return 0;
	return Math.min(width / CARD_W, height / CARD_H);
}
