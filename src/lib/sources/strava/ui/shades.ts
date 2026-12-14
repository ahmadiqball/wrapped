/** Where a card is darkened, as [darkness, height in %]. Words always sit at the bottom. */
type Shade = [dark: number, at: number][];

/** Maps: open in the middle. */
export const MAP: Shade = [
	[0.45, 0],
	[0, 14],
	[0, 56],
	[0.82, 70],
	[0.94, 80],
	[0.75, 100]
];
/** Photos with nothing drawn over them. */
export const PHOTO: Shade = [
	[0.35, 0],
	[0, 16],
	[0, 46],
	[0.78, 66],
	[0.94, 80],
	[0.85, 100]
];
